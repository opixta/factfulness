import { describe, expect, it } from "vitest";

import { EXAMPLE_CLAIM_VERDICTS } from "@/data/seedExamples";
import { seedData } from "@/data/seed";
import { factScore } from "@/scoring";

function evidenceForClaim(claimId: string) {
  return (seedData.evidence[claimId] ?? []).map((e) => ({
    id: e.id,
    url: e.url,
    stance: e.stance,
    trust: e.trust,
  }));
}

describe("example topic seed verdicts", () => {
  for (const [claimId, expected] of Object.entries(EXAMPLE_CLAIM_VERDICTS)) {
    it(`${claimId} → ${expected}`, () => {
      const result = factScore(evidenceForClaim(claimId));
      expect(result.status).toBe(expected);
    });
  }
});

describe("golden energy claims unchanged", () => {
  it("c1–c3 verdicts", () => {
    expect(factScore(evidenceForClaim("c1")).status).toBe("lie");
    expect(factScore(evidenceForClaim("c2")).status).toBe("fact");
    expect(factScore(evidenceForClaim("c3")).status).toBe("pending");
  });
});