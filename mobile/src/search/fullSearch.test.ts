import { describe, expect, it } from "vitest";

import { cloneSeedData } from "@/data/seed";
import { fullTextSearch } from "@/search/fullSearch";

describe("fullTextSearch", () => {
  it("finds consensus and comments in seed data", () => {
    const data = cloneSeedData();
    const hits = fullTextSearch(data, "발전량 기준");
    expect(hits.some((h) => h.type === "consensus")).toBe(true);
    const commentHits = fullTextSearch(data, "SNS 그래프");
    expect(commentHits.some((h) => h.type === "comment")).toBe(true);
  });

  it("filters by verdict", () => {
    const data = cloneSeedData();
    const factOnly = fullTextSearch(data, "OECD", { verdict: "fact" });
    expect(factOnly.every((h) => !h.verdict || h.verdict === "fact")).toBe(true);
  });
});