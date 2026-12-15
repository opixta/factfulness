import type {
  AppData,
  Claim,
  ClaimConsensus,
  Comment,
  ConsensusRevision,
  Evidence,
  Topic,
  VerdictHistoryEntry,
} from "@/data/types";
import type { NotificationPrefs } from "@/config/notifications";
import { DEFAULT_NOTIFICATION_PREFS } from "@/config/notifications";
import { FactfulnessApiClient, buildAuthFromGetter } from "@/api/client";
import { getDevProfileHeaders } from "@/auth/devProfileBridge";
import {
  applyScoresToClaim,
  bootstrapToAppData,
  emptyAppDataShell,
  mapClaim,
  mapComment,
  mapEvidence,
  mapTopic,
  type ApiBootstrap,
  type ApiClaimScores,
  type ApiClaimSummary,
} from "@/api/mappers";
import { ApiRequestError, isNetworkError } from "@/api/errors";
import {
  assertAllowedMime,
  completeFileUpload,
  pollScanStatus,
  putFileToPresignedUrl,
  requestFileUploadSlot,
} from "@/api/fileEvidence";
import { MAX_EVIDENCE_FILE_BYTES } from "@/data/types";
import type { FactfulnessRepository } from "@/repository/types";
import type { ReportTargetType } from "@/moderation/reportKeys";
import type { FullSearchHit } from "@/search/fullSearch";

export type ApiRepositoryError = {
  message: string;
  retryable: boolean;
};

export class ApiFactfulnessRepository implements FactfulnessRepository {
  private data: AppData;
  private listeners = new Set<() => void>();
  private client: FactfulnessApiClient;
  private getBearer: () => string | null;
  private onError: ((err: ApiRepositoryError) => void) | null = null;

  private constructor(
    baseUrl: string,
    data: AppData,
    getBearer: () => string | null,
  ) {
    this.data = data;
    this.getBearer = getBearer;
    this.client = new FactfulnessApiClient(
      baseUrl,
      buildAuthFromGetter(getBearer, getDevProfileHeaders),
    );
  }

  static async create(
    baseUrl: string,
    getBearer: () => string | null = () => null,
  ): Promise<ApiFactfulnessRepository> {
    const repo = new ApiFactfulnessRepository(baseUrl, emptyAppDataShell("api-user"), getBearer);
    await repo.reload();
    return repo;
  }

  setErrorHandler(handler: ((err: ApiRepositoryError) => void) | null): void {
    this.onError = handler;
  }

  async reload(): Promise<void> {
    try {
      const payload = await this.client.request<ApiBootstrap>("/v1/bootstrap");
      const uid = this.getBearer() ? this.data.localUserId : getDevProfileHeaders()?.externalId ?? this.data.localUserId;
      this.data = bootstrapToAppData(payload, uid);
      this.notify();
    } catch (err) {
      this.emitError(err);
      throw err;
    }
  }

  private emitError(err: unknown): void {
    if (!this.onError) return;
    const retryable = isNetworkError(err) || (err instanceof ApiRequestError && err.status >= 500);
    const message =
      err instanceof ApiRequestError
        ? err.detail ?? err.message
        : err instanceof Error
          ? err.message
          : "Unknown error";
    this.onError({ message, retryable });
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setLocalUser(userId: string, nickname: string): void {
    this.data.localUserId = userId;
    void this.client
      .request("/v1/users/me", {
        method: "PATCH",
        body: JSON.stringify({ displayName: nickname }),
      })
      .then(() => this.reload())
      .catch((err) => this.emitError(err));
    this.notify();
  }

  async fetchMe(): Promise<{
    externalId: string;
    displayName: string;
    nicknameConfirmed: boolean;
  }> {
    return this.client.request("/v1/users/me");
  }

  async searchTitles(
    query: string,
    opts?: {
      cursor?: string | null;
      signal?: AbortSignal;
      verdict?: string;
      types?: string;
    },
  ): Promise<{ hits: FullSearchHit[]; nextCursor: string | null }> {
    const params = new URLSearchParams({ q: query });
    if (opts?.cursor) params.set("cursor", opts.cursor);
    if (opts?.verdict) params.set("verdict", opts.verdict);
    if (opts?.types) params.set("types", opts.types);
    const body = await this.client.request<{
      hits: {
        type: string;
        topicId: string;
        claimId?: string | null;
        evidenceId?: string | null;
        commentId?: string | null;
        title: string;
        snippet?: string | null;
        verdict?: string | null;
        occurredAt?: string | null;
      }[];
      nextCursor: string | null;
    }>(`/v1/search?${params.toString()}`, { signal: opts?.signal });

    const hits: FullSearchHit[] = [];
    for (const row of body.hits) {
      const topic = this.getTopic(row.topicId);
      if (!topic) continue;
      const found = row.claimId ? this.findClaim(row.claimId) : null;
      const claim = found?.claim;
      const evidence =
        row.evidenceId && claim
          ? (this.data.evidence[claim.id] ?? []).find((e) => e.id === row.evidenceId)
          : undefined;
      const comment =
        row.commentId && claim
          ? (this.data.comments[claim.id] ?? []).find((c) => c.id === row.commentId)
          : undefined;
      hits.push({
        type: row.type as FullSearchHit["type"],
        topic,
        claim,
        evidence,
        comment,
        title: row.title,
        snippet: row.snippet ?? undefined,
        verdict: row.verdict ?? undefined,
        occurredAt: row.occurredAt ?? undefined,
      });
    }
    return { hits, nextCursor: body.nextCursor };
  }

  getVerdictHistory(claimId: string): VerdictHistoryEntry[] {
    return this.data.claimVerdictHistory?.[claimId] ?? [];
  }

  getConsensus(claimId: string): ClaimConsensus | undefined {
    const row = this.data.claimConsensus?.[claimId];
    if (row?.hiddenAt) return undefined;
    return row;
  }

  getConsensusRevisions(claimId: string): ConsensusRevision[] {
    return this.data.claimConsensusRevisions?.[claimId] ?? [];
  }

  async loadClaimWiki(claimId: string): Promise<void> {
    try {
      const [historyRes, consensusRes, revisionsRes] = await Promise.all([
        this.client.request<{ history: VerdictHistoryEntry[] }>(
          `/v1/claims/${claimId}/verdict-history`,
        ),
        this.client.request<{ consensus: ClaimConsensus | null }>(
          `/v1/claims/${claimId}/consensus`,
        ),
        this.client.request<{ revisions: ConsensusRevision[] }>(
          `/v1/claims/${claimId}/consensus/revisions`,
        ),
      ]);
      if (!this.data.claimVerdictHistory) this.data.claimVerdictHistory = {};
      if (!this.data.claimConsensus) this.data.claimConsensus = {};
      if (!this.data.claimConsensusRevisions) this.data.claimConsensusRevisions = {};
      this.data.claimVerdictHistory[claimId] = historyRes.history;
      this.data.claimConsensus[claimId] = consensusRes.consensus ?? undefined;
      this.data.claimConsensusRevisions[claimId] = revisionsRes.revisions;
      this.notify();
    } catch (err) {
      this.emitError(err);
      throw err;
    }
  }

  updateConsensus(
    claimId: string,
    body: string,
    baseRevision: number,
  ): Promise<ClaimConsensus> {
    return this.client
      .request<{
        claimId: string;
        body: string;
        revision: number;
        authorDisplayName: string;
        updatedAt: string;
      }>(`/v1/claims/${claimId}/consensus`, {
        method: "PATCH",
        body: JSON.stringify({ body, baseRevision }),
      })
      .then(async (row) => {
        if (!this.data.claimConsensus) this.data.claimConsensus = {};
        this.data.claimConsensus[claimId] = {
          body: row.body,
          revision: row.revision,
          authorDisplayName: row.authorDisplayName,
          updatedAt: row.updatedAt,
        };
        await this.loadClaimWiki(claimId);
        return this.data.claimConsensus[claimId]!;
      })
      .catch((err) => {
        if (err instanceof ApiRequestError) {
          if (err.status === 409) throw new Error("CONSENSUS_REVISION_STALE");
          if (err.detail === "NICKNAME_REQUIRED") throw new Error("NICKNAME_REQUIRED");
        }
        this.emitError(err);
        throw err;
      });
  }

  getData(): AppData {
    return this.data;
  }

  getTopics(): Topic[] {
    return this.data.topics.filter((t) => !t.hiddenAt);
  }

  getTopic(id: string): Topic | undefined {
    const topic = this.data.topics.find((t) => t.id === id);
    if (topic?.hiddenAt) return undefined;
    return topic;
  }

  getClaims(topicId: string): Claim[] {
    return (this.data.claims[topicId] ?? []).filter((c) => !c.hiddenAt);
  }

  findClaim(claimId: string): { topicId: string; claim: Claim } | null {
    for (const [topicId, list] of Object.entries(this.data.claims)) {
      const claim = list.find((c) => c.id === claimId);
      if (claim && !claim.hiddenAt) return { topicId, claim };
    }
    return null;
  }

  getEvidence(claimId: string): Evidence[] {
    return this.data.evidence[claimId] ?? [];
  }

  getComments(claimId: string): Comment[] {
    return (this.data.comments[claimId] ?? []).filter((c) => !c.hiddenAt);
  }

  proposeTopic(input: {
    title: string;
    summary: string;
    firstClaimText: string;
  }): Promise<Topic> {
    return this.client
      .request<{ topic: Parameters<typeof mapTopic>[0]; firstClaim: ApiClaimSummary }>(
        "/v1/topics",
        {
          method: "POST",
          body: JSON.stringify(input),
        },
      )
      .then((res) => {
        const topic = mapTopic(res.topic);
        const claim = mapClaim(res.firstClaim);
        this.data.topics.unshift(topic);
        this.data.claims[topic.id] = [claim];
        this.data.evidence[claim.id] = [];
        this.data.comments[claim.id] = [];
        this.notify();
        return topic;
      })
      .catch((err) => {
        this.emitError(err);
        throw err;
      });
  }

  proposeClaim(
    topicId: string,
    input: { text: string; reason?: string },
  ): Promise<Claim | null> {
    const text = input.text.trim();
    if (!text) return Promise.resolve(null);
    return this.client
      .request<{ claim: ApiClaimSummary }>(`/v1/topics/${topicId}/claims`, {
        method: "POST",
        body: JSON.stringify({ text, reason: input.reason }),
      })
      .then((res) => {
        const claim = mapClaim(res.claim);
        if (!this.data.claims[topicId]) this.data.claims[topicId] = [];
        this.data.claims[topicId].push(claim);
        this.data.evidence[claim.id] = [];
        this.data.comments[claim.id] = [];
        this.notify();
        return claim;
      })
      .catch((err) => {
        this.emitError(err);
        throw err;
      });
  }

  castVote(claimId: string, value: "true" | "false"): void {
    void this.client
      .request<{ scores: ApiClaimScores }>(`/v1/claims/${claimId}/vote`, {
        method: "PUT",
        body: JSON.stringify({ value }),
      })
      .then((res) => this.applyScores(claimId, res.scores))
      .catch((err) => this.emitError(err));
  }

  addTrust(claimId: string, evidenceId: string): void {
    void this.client
      .request<{ evidence: Parameters<typeof mapEvidence>[0]; scores: ApiClaimScores }>(
        `/v1/evidence/${evidenceId}/trust`,
        { method: "POST", body: "{}" },
      )
      .then((res) => {
        const list = this.data.evidence[claimId] ?? [];
        const idx = list.findIndex((e) => e.id === evidenceId);
        if (idx >= 0) {
          list[idx] = mapEvidence(res.evidence);
        }
        this.applyScores(claimId, res.scores);
      })
      .catch((err) => this.emitError(err));
  }

  addEvidence(
    claimId: string,
    input: Omit<Evidence, "id" | "trust">,
  ): Promise<Evidence> {
    const hasFile = Boolean(input.localFileUri && input.fileName);
    if (hasFile) {
      const mime = input.fileMime ?? "application/octet-stream";
      assertAllowedMime(mime);
      return this.uploadFileEvidence(claimId, {
        title: input.title,
        summary: input.summary,
        stance: input.stance,
        fileName: input.fileName!,
        fileMime: mime,
        localFileUri: input.localFileUri!,
      });
    }
    return this.client
      .request<{ evidence: Parameters<typeof mapEvidence>[0]; scores: ApiClaimScores }>(
        `/v1/claims/${claimId}/evidence`,
        {
          method: "POST",
          body: JSON.stringify({
            title: input.title,
            url: input.url,
            stance: input.stance,
            summary: input.summary,
          }),
        },
      )
      .then((res) => {
        const item = mapEvidence(res.evidence);
        if (!this.data.evidence[claimId]) this.data.evidence[claimId] = [];
        this.data.evidence[claimId].unshift(item);
        this.applyScores(claimId, res.scores);
        return item;
      })
      .catch((err) => {
        this.emitError(err);
        throw err;
      });
  }

  addComment(
    claimId: string,
    input: { body: string; vote?: "" | "true" | "false" },
  ): Promise<Comment> {
    return this.client
      .request<{ comment: Parameters<typeof mapComment>[0]; scores: ApiClaimScores }>(
        `/v1/claims/${claimId}/comments`,
        {
          method: "POST",
          body: JSON.stringify({ body: input.body, vote: input.vote ?? "" }),
        },
      )
      .then((res) => {
        const item = mapComment(res.comment);
        if (!this.data.comments[claimId]) this.data.comments[claimId] = [];
        this.data.comments[claimId].unshift(item);
        this.applyScores(claimId, res.scores);
        return item;
      })
      .catch((err) => {
        if (err instanceof ApiRequestError && err.detail === "COMMENT_BANNED") {
          throw new Error("COMMENT_BANNED");
        }
        this.emitError(err);
        throw err;
      });
  }

  reportContent(input: {
    targetType: ReportTargetType;
    targetId: string;
    claimId?: string;
    reason?: string;
  }): Promise<{ distinctReports: number; autoHidden: boolean }> {
    return this.client
      .request<{ distinctReports: number; hidden: boolean }>("/v1/content/report", {
        method: "POST",
        body: JSON.stringify({
          targetType: input.targetType,
          targetId: input.targetId,
          reason: input.reason,
        }),
      })
      .then((res) => {
        if (res.hidden) {
          void this.reload();
        }
        return { distinctReports: res.distinctReports, autoHidden: res.hidden };
      })
      .catch((err) => {
        this.emitError(err);
        throw err;
      });
  }

  setPushTokenDev(token: string | null): void {
    this.data.pushTokenDev = token ?? undefined;
    if (!token) {
      void this.client.request("/v1/users/me/push-token", { method: "DELETE" }).catch((err) => {
        this.emitError(err);
      });
      this.notify();
      return;
    }
    void this.client
      .request("/v1/users/me/push-token", {
        method: "POST",
        body: JSON.stringify({ expoToken: token, platform: "unknown" }),
      })
      .catch((err) => this.emitError(err));
    this.notify();
  }

  getNotificationPrefs(): NotificationPrefs {
    return { ...this.data.notificationPrefs };
  }

  setNotificationPrefs(prefs: NotificationPrefs): Promise<void> {
    return this.client
      .request("/v1/users/me/notification-prefs", {
        method: "PUT",
        body: JSON.stringify(prefs),
      })
      .then(() => {
        this.data.notificationPrefs = { ...prefs };
        this.notify();
      })
      .catch((err) => {
        this.emitError(err);
        throw err;
      });
  }

  private applyScores(claimId: string, scores: ApiClaimScores): void {
    const found = this.findClaim(claimId);
    if (found) {
      applyScoresToClaim(found.claim, scores);
    }
    this.notify();
  }

  private async uploadFileEvidence(
    claimId: string,
    input: {
      title: string;
      summary: string;
      stance: string;
      fileName: string;
      fileMime: string;
      localFileUri: string;
    },
  ): Promise<Evidence> {
    try {
      const blobResp = await fetch(input.localFileUri);
      const blob = await blobResp.blob();
      if (blob.size > MAX_EVIDENCE_FILE_BYTES) {
        throw new Error("FILE_TOO_LARGE");
      }
      const slot = await requestFileUploadSlot(
        (path, init) => this.client.request(path, init),
        claimId,
        {
          title: input.title,
          summary: input.summary,
          stance: input.stance,
          fileName: input.fileName,
          fileMime: input.fileMime,
          fileSize: blob.size,
        },
      );
      await putFileToPresignedUrl(input.localFileUri, slot.uploadUrl, slot.uploadHeaders);
      await completeFileUpload(
        (path, init) => this.client.request(path, init),
        claimId,
        slot.evidenceId,
      );
      const polled = await pollScanStatus(
        (path, init) => this.client.request(path, init),
        slot.evidenceId,
        30,
        300,
      );
      const item = mapEvidence(polled.evidence as Parameters<typeof mapEvidence>[0]);
      if (!this.data.evidence[claimId]) this.data.evidence[claimId] = [];
      this.data.evidence[claimId] = [
        item,
        ...this.data.evidence[claimId].filter((e) => e.id !== item.id),
      ];
      await this.reload();
      return item;
    } catch (err) {
      this.emitError(err);
      throw err;
    }
  }
}

export function isApiRepository(repo: FactfulnessRepository): repo is ApiFactfulnessRepository {
  return repo instanceof ApiFactfulnessRepository;
}
