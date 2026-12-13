import { ALLOWED_EVIDENCE_MIMES, MAX_EVIDENCE_FILE_BYTES } from "@/data/types";
import type { PickEvidenceFileResult } from "@/evidence/pickEvidenceFile.types";

export async function pickEvidenceFile(): Promise<PickEvidenceFileResult> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ALLOWED_EVIDENCE_MIMES.join(",");
    input.style.display = "none";
    document.body.appendChild(input);
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) {
        resolve("canceled");
        return;
      }
      if (file.size > MAX_EVIDENCE_FILE_BYTES) {
        reject(new Error("FILE_TOO_LARGE"));
        return;
      }
      if (
        file.type &&
        !ALLOWED_EVIDENCE_MIMES.includes(file.type as (typeof ALLOWED_EVIDENCE_MIMES)[number])
      ) {
        reject(new Error("INVALID_FILE_TYPE"));
        return;
      }
      resolve({
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        uri: URL.createObjectURL(file),
        size: file.size,
      });
    });
    input.click();
  });
}