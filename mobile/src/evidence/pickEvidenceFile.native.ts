import * as DocumentPicker from "expo-document-picker";

import { ALLOWED_EVIDENCE_MIMES, MAX_EVIDENCE_FILE_BYTES } from "@/data/types";
import type { PickEvidenceFileResult } from "@/evidence/pickEvidenceFile.types";

export async function pickEvidenceFile(): Promise<PickEvidenceFileResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [...ALLOWED_EVIDENCE_MIMES],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return "canceled";
  const file = result.assets[0];
  if (!file) return "canceled";
  if (file.size != null && file.size > MAX_EVIDENCE_FILE_BYTES) {
    throw new Error("FILE_TOO_LARGE");
  }
  if (
    file.mimeType &&
    !ALLOWED_EVIDENCE_MIMES.includes(file.mimeType as (typeof ALLOWED_EVIDENCE_MIMES)[number])
  ) {
    throw new Error("INVALID_FILE_TYPE");
  }
  return {
    name: file.name,
    mimeType: file.mimeType ?? "application/octet-stream",
    uri: file.uri,
    size: file.size,
  };
}