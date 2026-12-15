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

export interface FactfulnessRepository {
  getData(): AppData;
  getTopic(id: string): Topic | undefined;
  getTopics(): Topic[];
  getClaims(topicId: string): Claim[];
  findClaim(claimId: string): { topicId: string; claim: Claim } | null;
  getEvidence(claimId: string): Evidence[];
  getComments(claimId: string): Comment[];
  getVerdictHistory(claimId: string): VerdictHistoryEntry[];
  getConsensus(claimId: string): ClaimConsensus | undefined;
  getConsensusRevisions(claimId: string): ConsensusRevision[];
  updateConsensus(
    claimId: string,
    body: string,
    baseRevision: number,
  ): ClaimConsensus | Promise<ClaimConsensus>;
  loadClaimWiki(claimId: string): void | Promise<void>;

  proposeTopic(input: {
    title: string;
    summary: string;
    firstClaimText: string;
  }): Topic | Promise<Topic>;

  proposeClaim(
    topicId: string,
    input: { text: string; reason?: string },
  ): Claim | null | Promise<Claim | null>;

  castVote(claimId: string, value: "true" | "false"): void;
  addTrust(claimId: string, evidenceId: string): void;
  addEvidence(
    claimId: string,
    input: Omit<Evidence, "id" | "trust">,
  ): Evidence | Promise<Evidence>;
  addComment(
    claimId: string,
    input: { body: string; vote?: "" | "true" | "false" },
  ): Comment | Promise<Comment>;

  reportContent(input: {
    targetType: "topic" | "claim" | "comment" | "consensus";
    targetId: string;
    claimId?: string;
    reason?: string;
  }):
    | { distinctReports: number; autoHidden: boolean }
    | Promise<{ distinctReports: number; autoHidden: boolean }>;

  /** Local dev: store Expo push token from registration stub */
  setPushTokenDev(token: string | null): void;

  getNotificationPrefs(): NotificationPrefs;
  setNotificationPrefs(prefs: NotificationPrefs): void | Promise<void>;

  /** Local / dev: bind actor for participants + comment author */
  setLocalUser(userId: string, nickname: string): void;

  subscribe(listener: () => void): () => void;
}

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}
