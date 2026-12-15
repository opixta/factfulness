import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Card } from "@/components/layout";
import { GhostButton, PrimaryButton } from "@/components/ui";
import { useRequireAuthForWrite } from "@/auth/useRequireAuthForWrite";
import type { ClaimConsensus, ConsensusRevision, VerdictHistoryEntry } from "@/data/types";
import {
  findBannedWord,
  isCommentAllowed,
} from "@/moderation/bannedWords";
import { Colors, Fonts, Radius, Spacing } from "@/theme/brand";

type Props = {
  claimId: string;
  consensus?: ClaimConsensus;
  revisions: ConsensusRevision[];
  verdictHistory: VerdictHistoryEntry[];
  onSaveConsensus: (body: string, baseRevision: number) => Promise<void> | void;
  onReportConsensus?: () => void;
  nicknameReady: boolean;
};

export function ClaimWikiSections({
  consensus,
  revisions,
  verdictHistory,
  onSaveConsensus,
  onReportConsensus,
  nicknameReady,
}: Props) {
  const requireAuth = useRequireAuthForWrite();
  const [editBody, setEditBody] = useState(consensus?.body ?? "");
  useEffect(() => {
    setEditBody(consensus?.body ?? "");
  }, [consensus?.body, consensus?.revision]);
  const [showRevisions, setShowRevisions] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const baseRevision = consensus?.revision ?? 0;
  const banned = findBannedWord(editBody);

  return (
    <>
      <Text style={styles.sectionTitle}>합의 요약문</Text>
      <Text style={styles.sectionSub}>
        판정 이유를 짧게 정리합니다. 로그인·닉네임 확인 후 수정할 수 있습니다.
      </Text>
      <Card>
        <TextInput
          value={editBody}
          onChangeText={setEditBody}
          placeholder="합의 요약을 입력하세요 (최대 1000자)"
          multiline
          style={styles.consensusInput}
          editable={nicknameReady}
        />
        {consensus ? (
          <Text style={styles.meta}>
            rev {consensus.revision} · {consensus.authorDisplayName} ·{" "}
            {new Date(consensus.updatedAt).toLocaleString()}
          </Text>
        ) : null}
        {banned ? (
          <Text style={styles.error}>금지된 표현이 포함되어 있습니다.</Text>
        ) : null}
        {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
        <View style={styles.row}>
          <PrimaryButton
            label="합의 요약 저장"
            disabled={!nicknameReady || !isCommentAllowed(editBody) || !editBody.trim()}
            onPress={() =>
              requireAuth(() => {
                setSaveError(null);
                void Promise.resolve(onSaveConsensus(editBody.trim(), baseRevision)).catch(
                  (err: unknown) => {
                    if (err instanceof Error) {
                      if (err.message === "CONSENSUS_REVISION_STALE") {
                        setSaveError("다른 사용자가 먼저 수정했습니다. 새로고침 후 다시 시도하세요.");
                      } else if (err.message === "NICKNAME_REQUIRED") {
                        setSaveError("닉네임 확인이 필요합니다.");
                      } else {
                        setSaveError(err.message);
                      }
                    }
                  },
                );
              })
            }
          />
          {onReportConsensus ? (
            <GhostButton label="신고" onPress={() => requireAuth(onReportConsensus)} />
          ) : null}
          <GhostButton
            label={showRevisions ? "이력 닫기" : "수정 이력"}
            onPress={() => setShowRevisions((v) => !v)}
          />
        </View>
        {showRevisions
          ? revisions.map((r) => (
              <View key={r.revision} style={styles.revisionRow}>
                <Text style={styles.meta}>
                  #{r.revision} · {r.authorDisplayName} · base {r.baseRevision}
                </Text>
                <Text style={styles.body}>{r.body}</Text>
              </View>
            ))
          : null}
      </Card>

      <Text style={styles.sectionTitle}>판정 이력</Text>
      <Text style={styles.sectionSub}>Fact/Lie 판정이 바뀔 때마다 기록됩니다.</Text>
      {verdictHistory.length === 0 ? (
        <Text style={styles.meta}>아직 기록된 판정 변경이 없습니다.</Text>
      ) : (
        verdictHistory.map((row) => (
          <Card key={row.id}>
            <Text style={styles.verdictLine}>
              {row.previousVerdict ?? "—"} → {row.newVerdict}
            </Text>
            <Text style={styles.meta}>
              {row.triggerEvent}
              {row.triggerEvidenceId ? ` · evidence ${row.triggerEvidenceId}` : ""}
            </Text>
            <Text style={styles.meta}>
              여론 {row.opinionPct}% · 가중치 T{row.wTrue}/F{row.wFalse} ·{" "}
              {new Date(row.computedAt).toLocaleString()}
            </Text>
          </Card>
        ))
      )}
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontFamily: Fonts.uiBold,
    fontSize: 20,
    color: Colors.ink,
    marginTop: Spacing.lg,
  },
  sectionSub: {
    fontFamily: Fonts.ui,
    fontSize: 14,
    color: Colors.inkSoft,
    marginTop: 4,
    marginBottom: Spacing.sm,
  },
  consensusInput: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    padding: Spacing.md,
    fontFamily: Fonts.ui,
    fontSize: 15,
    marginBottom: Spacing.sm,
    ...(Platform.OS === "web" ? { outlineStyle: "none" as const } : {}),
  },
  meta: {
    fontFamily: Fonts.ui,
    fontSize: 12,
    color: Colors.inkSoft,
    marginBottom: 4,
  },
  body: {
    fontFamily: Fonts.ui,
    fontSize: 14,
    color: Colors.ink,
  },
  error: { fontFamily: Fonts.ui, fontSize: 13, color: Colors.coral, marginBottom: Spacing.sm },
  row: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, marginTop: Spacing.sm },
  revisionRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.line,
    paddingTop: Spacing.sm,
    marginTop: Spacing.sm,
  },
  verdictLine: {
    fontFamily: Fonts.uiSemiBold,
    fontSize: 16,
    color: Colors.ink,
    marginBottom: 4,
  },
});