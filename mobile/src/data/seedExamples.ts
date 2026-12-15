/**
 * Dec 2026 example topics (entertainment + AI). Merged into seed.ts; golden c1–c3 unchanged.
 */
import type {
  AppData,
  Claim,
  ClaimConsensus,
  Comment,
  ConsensusRevision,
  Evidence,
  Topic,
  VerdictHistoryEntry,
} from "./types";
import { RULE_VERSION } from "@/scoring/config";
import { simulateLinkPreview } from "@/linkPreview/simulatePreview";

function isoHoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

function isoDaysAgo(d: number): string {
  return new Date(Date.now() - d * 24 * 3600 * 1000).toISOString();
}

function withUrlPreview(item: Omit<Evidence, never> & Evidence): Evidence {
  if (!item.url?.trim()) return item;
  return { ...item, ...simulateLinkPreview(item.url, item.title) };
}

function seedParticipantIds(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => `${prefix}_p${i}`);
}

function vh(
  claimId: string,
  suffix: string,
  row: Omit<VerdictHistoryEntry, "id" | "ruleVersion">,
): VerdictHistoryEntry {
  return { id: `vh_${claimId}_${suffix}`, ruleVersion: RULE_VERSION, ...row };
}

const exampleTopics: Topic[] = [
  {
    id: "t3",
    title: "지창욱·김지원 AI 이미지발 열애설",
    summary:
      "SNS에 확산된 합성 이미지와 소속사·언론 입장을 근거로 열애설·AI 생성 여부·법적 조치 보도를 검증합니다.",
    tags: ["엔터", "AI"],
    participants: 42,
    createdAt: isoHoursAgo(3),
    updatedAt: isoHoursAgo(1),
  },
  {
    id: "t4",
    title: "뉴진스, 해린·혜인 2인 체제 컴백 발표",
    summary:
      "2026년 12월 어도어 위버스 공지와 언론 보도를 바탕으로 멤버 구성·완전체·앨범 형식 주장을 나눕니다.",
    tags: ["엔터", "K팝"],
    participants: 55,
    createdAt: isoHoursAgo(4),
    updatedAt: isoHoursAgo(2),
  },
  {
    id: "t5",
    title: "디즈니+ '재혼 황후' 시즌2 제작 여부",
    summary:
      "시청 기록 보도와 시즌2 제작·확정 관련 인용을 구분해 검증합니다.",
    tags: ["엔터", "OTT"],
    participants: 38,
    createdAt: isoHoursAgo(5),
    updatedAt: isoHoursAgo(2),
  },
  {
    id: "t6",
    title: "OpenAI GPT-6.3 Astra 출시",
    summary: "2026년 12월 11일 OpenAI 공식 발표와 벤치마크·기능 주장을 검증합니다.",
    tags: ["AI", "테크"],
    participants: 61,
    createdAt: isoHoursAgo(6),
    updatedAt: isoHoursAgo(3),
  },
  {
    id: "t7",
    title: "엔비디아, 중국향 AI 칩 출하 중단 보도",
    summary:
      "2026년 12월 15일 전후 로이터 등 보도를 바탕으로 출하 중단·공식 확인·기간 주장을 검증합니다.",
    tags: ["AI", "반도체"],
    participants: 47,
    createdAt: isoHoursAgo(7),
    updatedAt: isoHoursAgo(3),
  },
  {
    id: "t8",
    title: "EU AI법, 동의 없는 성적 합성물 생성 AI 금지 시행",
    summary:
      "2026년 12월 2일 시행된 EU AI법 금지·표시 의무 조항 관련 주장을 검증합니다.",
    tags: ["AI", "정책"],
    participants: 33,
    createdAt: isoHoursAgo(8),
    updatedAt: isoHoursAgo(4),
  },
];

const exampleClaims: Record<string, Claim[]> = {
  t3: [
    {
      id: "c5",
      text: "지창욱과 김지원이 열애 중이다.",
      votesTrue: 18,
      votesFalse: 52,
    },
    {
      id: "c6",
      text: "온라인에 퍼진 두 사람의 '데이트 목격담' 사진은 AI로 생성된 이미지다.",
      votesTrue: 44,
      votesFalse: 21,
    },
    {
      id: "c7",
      text: "열애설을 처음 올린 해외 누리꾼에게 법적 대응이 이뤄졌다.",
      votesTrue: 9,
      votesFalse: 31,
    },
  ],
  t4: [
    {
      id: "c8",
      text: "뉴진스는 2027년 상반기에 해린·혜인 2인 체제로 새 앨범을 낸다.",
      votesTrue: 58,
      votesFalse: 14,
    },
    {
      id: "c9",
      text: "뉴진스 4인 완전체 컴백이 확정됐다.",
      votesTrue: 22,
      votesFalse: 49,
    },
    {
      id: "c10",
      text: "내년 뉴진스 새 앨범은 EP(미니앨범) 형태로 나온다.",
      votesTrue: 35,
      votesFalse: 28,
    },
  ],
  t5: [
    {
      id: "c11",
      text: "'재혼 황후'는 공개 첫 3일 시청 수로 디즈니+·훌루 역대 로컬 오리지널 중 글로벌 최다 시청 기록을 세웠다.",
      votesTrue: 41,
      votesFalse: 12,
    },
    {
      id: "c12",
      text: "'재혼 황후' 시즌2 제작이 공식 확정됐다.",
      votesTrue: 19,
      votesFalse: 46,
    },
    {
      id: "c13",
      text: "'재혼 황후' 시즌2가 실제로 제작된다.",
      votesTrue: 33,
      votesFalse: 30,
    },
  ],
  t6: [
    {
      id: "c14",
      text: "OpenAI가 2026년 12월 11일 GPT-6.3 Astra를 발표했다.",
      votesTrue: 62,
      votesFalse: 8,
    },
    {
      id: "c15",
      text: "GPT-6.3 Astra는 소리와 움직임을 직접 인식할 수 있다.",
      votesTrue: 55,
      votesFalse: 11,
    },
    {
      id: "c16",
      text: "GPT-6.3 Astra가 모든 주요 벤치마크에서 경쟁 모델을 앞선다.",
      votesTrue: 24,
      votesFalse: 26,
    },
  ],
  t7: [
    {
      id: "c17",
      text: "엔비디아가 미국 수출 규제를 준수하는 일부 AI 칩의 중국 출하를 중단했다고 알려졌다.",
      votesTrue: 48,
      votesFalse: 15,
    },
    {
      id: "c18",
      text: "엔비디아가 중국 출하 중단 사실을 공식 확인했다.",
      votesTrue: 14,
      votesFalse: 51,
    },
    {
      id: "c19",
      text: "중국 출하 중단은 오래 이어질 것이다.",
      votesTrue: 20,
      votesFalse: 27,
    },
  ],
  t8: [
    {
      id: "c20",
      text: "2026년 12월 2일부터 EU에서 동의 없는 성적 딥페이크('누디피케이션') 생성 AI가 금지됐다.",
      votesTrue: 57,
      votesFalse: 9,
    },
    {
      id: "c21",
      text: "이번 조치로 성적 콘텐츠를 만들 수 있는 모든 범용 생성형 AI가 일률적으로 금지된다.",
      votesTrue: 16,
      votesFalse: 44,
    },
    {
      id: "c22",
      text: "12월 2일부터 기존 AI 생성 콘텐츠에도 기계 판독 가능한 표시(워터마크 등) 의무가 적용된다.",
      votesTrue: 50,
      votesFalse: 13,
    },
  ],
};

const exampleEvidence: Record<string, Evidence[]> = {
  c5: [
    withUrlPreview({
      id: "e10",
      title: "뉴스1 · 2026-12-01",
      url: "https://www.news1.kr/entertain/celebrity-topic/6372397",
      stance: "false",
      summary:
        "김지원 소속사 하이지음스튜디오는 '사진도 내용도 사실무근, 사진 속 인물은 김지원 씨가 아니다'라고 밝혔고, 지창욱 소속사도 사실상 부인했다.",
      trust: 9,
    }),
    withUrlPreview({
      id: "e11",
      title: "OSEN · 2026-12-01",
      url: "https://www.osen.co.kr/article/G1112917284",
      stance: "false",
      summary: "하이지음스튜디오가 '지창욱 씨와의 열애설은 사실 무근'이라고 밝혔다.",
      trust: 8,
    }),
  ],
  c6: [
    withUrlPreview({
      id: "e12",
      title: "뉴스1 · 2026-12-01",
      url: "https://www.news1.kr/entertain/celebrity-topic/6372397",
      stance: "true",
      summary:
        "스프링 컴퍼니가 '내부적으로 확인한 결과 AI로 생성된 이미지'라고 전했다.",
      trust: 9,
    }),
    withUrlPreview({
      id: "e13",
      title: "OSEN · 2026-12-01",
      url: "https://www.osen.co.kr/article/G1112917284",
      stance: "true",
      summary:
        "사진 속 인물이 당사자와 닮지 않아 AI 합성으로 드러났다고 보도했다(기자 판단).",
      trust: 8,
    }),
  ],
  c7: [
    withUrlPreview({
      id: "e14",
      title: "뉴스1 · 2026-12-01",
      url: "https://www.news1.kr/entertain/celebrity-topic/6372397",
      stance: "false",
      summary:
        "지창욱 측은 별도의 공식 입장이 없을 예정이라고 했고, 법적 대응은 언급되지 않았다.",
      trust: 6,
    }),
    withUrlPreview({
      id: "e15",
      title: "뉴스1 · 2026-12-01 (후속 정리)",
      url: "https://www.news1.kr/entertain/celebrity-topic/6372397",
      stance: "false",
      summary: "동일 보도에 법적 조치 여부 확인 보도는 없다.",
      trust: 5,
    }),
  ],
  c8: [
    withUrlPreview({
      id: "e16",
      title: "어도어(위버스 공지) · 2026-12-08",
      url: "https://weverse.io/newjeansofficial/notice/41702?hl=ko",
      stance: "true",
      summary: "'해린과 혜인은 내년 상반기 뉴진스 새 앨범으로 돌아올 예정'이라고 밝혔다.",
      trust: 10,
    }),
    withUrlPreview({
      id: "e17",
      title: "연합뉴스 · 2026-12-08",
      url: "https://www.yna.co.kr/view/AKR20261208113552005",
      stance: "true",
      summary:
        "어도어 발표를 인용해 내년 상반기 해린·혜인 2인 컴백을 보도했다.",
      trust: 9,
    }),
  ],
  c9: [
    withUrlPreview({
      id: "e18",
      title: "어도어(위버스 공지) · 2026-12-08",
      url: "https://weverse.io/newjeansofficial/notice/41702?hl=ko",
      stance: "false",
      summary:
        "네 멤버가 향후 함께할 수 있는 활동의 '가능성을 열어두고 있다'고 밝혔다.",
      trust: 10,
    }),
    withUrlPreview({
      id: "e19",
      title: "스포츠서울 · 2026-12-08",
      url: "https://www.sportsseoul.com/news/read/1655201",
      stance: "false",
      summary: "완전체 컴백은 아니며 어도어가 '가능성'만 남겼다고 보도했다.",
      trust: 8,
    }),
  ],
  c10: [
    withUrlPreview({
      id: "e20",
      title: "OSEN(조선일보 게재) · 2026-12-10",
      url: "https://www.chosun.com/entertainments/music/2026/12/10/MRRWGMBSGIYGKNDGGE3DCNTDGY/",
      stance: "true",
      summary:
        "OSEN 취재에 따르면 신보는 EP 형태로 제작된다. 어도어 공식 입장은 내년 상반기 발매 목표까지만 나와 있다.",
      trust: 7,
    }),
  ],
  c11: [
    withUrlPreview({
      id: "e21",
      title: "MyDramaList News · 2026-11-27",
      url: "https://news.mydramalist.com/article/28712-remarried-empress-season-2-3-possible-studio-n-time-views",
      stance: "true",
      summary:
        "11월 3일 공개 후 첫 3일 동안 디즈니+·훌루 역대 로컬 오리지널 중 글로벌 최다 시청 기록, 2주 차 시청 수 약 40% 증가.",
      trust: 8,
    }),
    withUrlPreview({
      id: "e22",
      title: "스포츠경향(네이트 게재) · 2026-11-27",
      url: "https://news.nate.com/view/20261127n13499",
      stance: "true",
      summary: "첫 3일 시청 수 기준 글로벌 최다 시청 신기록이라고 보도했다.",
      trust: 8,
    }),
  ],
  c12: [
    withUrlPreview({
      id: "e23",
      title: "TIME Korea · 2026-12-02",
      url: "https://korea.time.com/article/2026/12/02/the-remarried-empress-review-michelle-kwon-interview",
      stance: "false",
      summary: "'시즌 2 제작은 아직 공식 발표되지 않았다'고 썼다.",
      trust: 9,
    }),
    withUrlPreview({
      id: "e24",
      title: "위키트리 · 2026-11-26",
      url: "https://www.wikitree.co.kr/articles/1177936",
      stance: "false",
      summary:
        "시즌2 제작은 공식적으로 정해진 바 없고 공식 일정은 총 10부작이었다.",
      trust: 7,
    }),
    withUrlPreview({
      id: "e25",
      title: "OSEN(조선일보 게재) · 2026-11-26",
      url: "https://www.chosun.com/entertainments/broadcast/2026/11/26/GVSTEMRZGZSDGNZUGMZGGYJXG4/",
      stance: "false",
      summary: "이세영이 '시즌2와 관련해 아직 얘기 나온 건 없다'고 말했다.",
      trust: 8,
    }),
  ],
  c13: [
    withUrlPreview({
      id: "e26",
      title: "MyDramaList News · 2026-11-27",
      url: "https://news.mydramalist.com/article/28712-remarried-empress-season-2-3-possible-studio-n-time-views",
      stance: "true",
      summary:
        "권미경 대표가 '잘되면 시즌2, 시즌3까지 이어질 수 있다'고 말했다.",
      trust: 6,
    }),
    withUrlPreview({
      id: "e27",
      title: "TIME Korea · 2026-12-02",
      url: "https://korea.time.com/article/2026/12/02/the-remarried-empress-review-michelle-kwon-interview",
      stance: "false",
      summary: "시즌2 제작은 아직 공식 발표되지 않았다.",
      trust: 6,
    }),
  ],
  c14: [
    withUrlPreview({
      id: "e28",
      title: "OpenAI(ChatGPT Learn) · 2026-12-11",
      url: "https://learn.chatgpt.com/docs/whats-new/gpt-63-astra",
      stance: "true",
      summary: "ChatGPT, Codex, API에 순차 배포된다고 안내했다.",
      trust: 10,
    }),
    withUrlPreview({
      id: "e29",
      title: "CNBC · 2026-12-11",
      url: "https://www.cnbc.com/2026/12/11/openai-announces-gpt-6point3-astra-its-latest-ai-model.html",
      stance: "true",
      summary: "OpenAI가 12월 11일 GPT-6.3 Astra를 발표했다고 보도했다.",
      trust: 9,
    }),
  ],
  c15: [
    withUrlPreview({
      id: "e30",
      title: "OpenAI · 2026-12-11",
      url: "https://openai.com/index/introducing-gpt-6-3-astra",
      stance: "true",
      summary: "'처음으로 Astra가 움직임과 소리를 직접 인식할 수 있다'고 밝혔다.",
      trust: 10,
    }),
    withUrlPreview({
      id: "e31",
      title: "OpenAI(ChatGPT Learn) · 2026-12-11",
      url: "https://learn.chatgpt.com/docs/whats-new/gpt-63-astra",
      stance: "true",
      summary:
        "말, 음악, 배경음을 분석하고 영상 속 움직임을 따라간다고 설명했다.",
      trust: 9,
    }),
  ],
  c16: [
    withUrlPreview({
      id: "e32",
      title: "OpenAI · 2026-12-11",
      url: "https://openai.com/index/introducing-gpt-6-3-astra",
      stance: "true",
      summary:
        "AA Intelligence Index v5.0.2에서 GPT-6.3 Astra 64.0, Claude Fable 5.2 64.8. Terminal-Bench 4.1에서는 67.3%로 가장 높다.",
      trust: 5,
    }),
    withUrlPreview({
      id: "e33",
      title: "CNBC · 2026-12-11",
      url: "https://www.cnbc.com/2026/12/11/openai-announces-gpt-6point3-astra-its-latest-ai-model.html",
      stance: "false",
      summary: "직전 모델 GPT-6.2 Astra가 미온적인 반응을 받았다고 보도했다.",
      trust: 5,
    }),
  ],
  c17: [
    withUrlPreview({
      id: "e34",
      title: "Reuters(Yahoo Finance 게재) · 2026-12-15",
      url: "https://finance.yahoo.com/technology/ai/articles/exclusive-nvidia-halts-china-shipments-050918960.html",
      stance: "true",
      summary:
        "소식통 2명에 따르면 엔비디아가 중국 고객에게 여러 AI 칩 출하 중단을 알렸다.",
      trust: 9,
    }),
    withUrlPreview({
      id: "e35",
      title: "CNBC(Reuters 인용) · 2026-12-15",
      url: "https://www.cnbc.com/2026/12/15/nvidia-halts-china-shipments-of-ai-chips-that-comply-with-us-export-rules-sources-say.html",
      stance: "true",
      summary:
        "중단 대상에 L20, RTX Pro 5000, RTX Pro 6000D가 포함된다고 했다.",
      trust: 9,
    }),
  ],
  c18: [
    withUrlPreview({
      id: "e36",
      title: "Reuters(Yahoo Finance 게재) · 2026-12-15",
      url: "https://finance.yahoo.com/technology/ai/articles/exclusive-nvidia-halts-china-shipments-050918960.html",
      stance: "false",
      summary: "'Nvidia did not respond immediately to a request for comment'라고 썼다.",
      trust: 9,
    }),
    withUrlPreview({
      id: "e37",
      title: "South China Morning Post · 2026-12-15",
      url: "https://www.scmp.com/tech/tech-war/article/3378176/nvidia-halts-shipments-four-ai-chip-models-china-amid-us-export-scrutiny-sources",
      stance: "false",
      summary: "엔비디아가 논평 요청에 즉시 응답하지 않았다고 보도했다.",
      trust: 8,
    }),
  ],
  c19: [
    withUrlPreview({
      id: "e38",
      title: "Reuters(Yahoo Finance 게재) · 2026-12-15",
      url: "https://finance.yahoo.com/technology/ai/articles/exclusive-nvidia-halts-china-shipments-050918960.html",
      stance: "false",
      summary: "소식통은 중단 이유와 기간을 밝히지 않았다.",
      trust: 6,
    }),
    withUrlPreview({
      id: "e39",
      title: "Reuters(Yahoo Finance 게재) · 2026-12-15 (정리)",
      url: "https://finance.yahoo.com/technology/ai/articles/exclusive-nvidia-halts-china-shipments-050918960.html",
      stance: "false",
      summary: "중단 기간에 대한 공식·단독 확인은 없다.",
      trust: 5,
    }),
  ],
  c20: [
    withUrlPreview({
      id: "e40",
      title: "European Commission · 2026-12-02",
      url: "https://digital-strategy.ec.europa.eu/en/news/eu-ban-ai-nudification-apps-starts-apply",
      stance: "true",
      summary:
        "12월 2일부터 동의 없는 성적 콘텐츠와 아동 성착취물을 생성하는 AI 시스템에 AI법 금지가 적용된다고 발표했다.",
      trust: 10,
    }),
    withUrlPreview({
      id: "e41",
      title: "토큰포스트 · 2026-12-02",
      url: "https://www.tokenpost.kr/news/policy/447908",
      stance: "true",
      summary:
        "EU가 2일부터 동의 없이 식별 가능한 사람의 성적 자료를 생성하는 AI를 금지했다고 보도했다.",
      trust: 8,
    }),
  ],
  c21: [
    withUrlPreview({
      id: "e42",
      title: "토큰포스트 · 2026-12-02",
      url: "https://www.tokenpost.kr/news/policy/447908",
      stance: "false",
      summary: "'모든 범용 시스템이 일률적으로 금지되는 것은 아니다'라고 설명했다.",
      trust: 9,
    }),
    withUrlPreview({
      id: "e43",
      title: "그리스 AI·데이터거버넌스 특별사무국 · 2026-12-02",
      url: "https://ai.gov.gr/en/announcements/eu-ai-act-new-prohibitions-and-mandatory-marking-of-ai-generated-content-for-all-systems-apply-from-2-december/",
      stance: "false",
      summary:
        "금지 대상은 이런 용도로 설계됐거나 안전장치 없이 이런 생성이 예견되는 시스템이다.",
      trust: 8,
    }),
  ],
  c22: [
    withUrlPreview({
      id: "e44",
      title: "그리스 AI·데이터거버넌스 특별사무국 · 2026-12-02",
      url: "https://ai.gov.gr/en/announcements/eu-ai-act-new-prohibitions-and-mandatory-marking-of-ai-generated-content-for-all-systems-apply-from-2-december/",
      stance: "true",
      summary:
        "8월 2일 이전 출시 시스템의 표시 유예가 12월 2일에 끝나 기계 판독 가능한 표시가 의무가 된다고 설명했다.",
      trust: 9,
    }),
    withUrlPreview({
      id: "e45",
      title: "European Commission · FAQ",
      url: "https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act",
      stance: "true",
      summary:
        "AI법 50조(2)에 따라 생성형 AI 결과물에 기계 판독 가능한 표시를 해야 한다고 설명했다.",
      trust: 9,
    }),
  ],
};

const exampleComments: Record<string, Comment[]> = {
  c5: [
    {
      id: "cm5",
      author: "hye",
      body: "소속사 입장이 같이 보도된 걸 기준으로 보면 명확해 보입니다.",
      vote: "false",
      at: "30분 전",
    },
  ],
  c6: [
    {
      id: "cm6",
      author: "min",
      body: "AI 생성 여부는 소속사 확인 보도에 근거가 있네요.",
      vote: "true",
      at: "1시간 전",
    },
  ],
  c8: [
    {
      id: "cm7",
      author: "ara",
      body: "위버스 공지 링크를 먼저 확인하는 게 좋겠어요.",
      vote: "true",
      at: "2시간 전",
    },
  ],
  c11: [
    {
      id: "cm8",
      author: "dino",
      body: "시청 기록 보도와 시즌2 확정은 다른 층위의 주장입니다.",
      vote: "",
      at: "3시간 전",
    },
  ],
  c14: [
    {
      id: "cm9",
      author: "kai",
      body: "OpenAI Learn 문서 날짜가 CNBC와 맞는지 대조했습니다.",
      vote: "true",
      at: "4시간 전",
    },
  ],
  c17: [
    {
      id: "cm10",
      author: "nuri",
      body: "로이터 단독이라도 소식통 기준이라는 점은 적어두는 게 좋겠어요.",
      vote: "",
      at: "5시간 전",
    },
  ],
  c20: [
    {
      id: "cm11",
      author: "lina",
      body: "EU 집행위 공식 보도문이 12월 2일 시행 근거로 보입니다.",
      vote: "true",
      at: "6시간 전",
    },
  ],
};

function consensus(body: string, author: string, hoursAgo: number, revision = 1): ClaimConsensus {
  return {
    body,
    revision,
    authorDisplayName: author,
    updatedAt: isoHoursAgo(hoursAgo),
  };
}

const exampleConsensus: Record<string, ClaimConsensus> = {
  c5: consensus(
    "두 소속사가 모두 사실무근이라고 부인했고, 사진 속 인물은 두 사람이 아닌 것으로 보도됐다.",
    "hye",
    2,
  ),
  c6: consensus(
    "지창욱 소속사가 내부 확인 결과 AI 생성 이미지라고 밝혔고, OSEN도 AI 합성으로 보도했다.",
    "min",
    2,
  ),
  c7: consensus(
    "지창욱 측은 별도 공식 입장이 없을 예정이라고만 했고, 법적 조치 여부는 확인된 보도가 없다.",
    "hye",
    3,
  ),
  c8: consensus("어도어가 12월 8일 위버스 공지로 공식 발표했다.", "ara", 2),
  c9: consensus(
    "어도어는 4인 활동의 '가능성을 열어두고 있다'고만 했고, 새 앨범에는 해린·혜인만 참여한다.",
    "ara",
    2,
  ),
  c10: consensus(
    "OSEN 취재로는 EP이지만 어도어가 공식 확인한 내용은 아니다.",
    "ara",
    3,
  ),
  c11: consensus("디즈니+ 발표를 인용한 보도 여러 건이 일치한다.", "dino", 2),
  c12: consensus(
    "제작사는 가능성만 언급했고 시즌2 제작은 공식 발표되지 않았다.",
    "dino",
    2,
  ),
  c13: consensus(
    "제작사가 가능성을 열어뒀고 배우도 출연 의사를 밝혔지만 제작 여부는 아직 결정되지 않았다.",
    "dino",
    3,
  ),
  c14: consensus(
    "OpenAI 공식 문서와 CNBC 보도가 날짜까지 일치한다.",
    "kai",
    2,
  ),
  c15: consensus("OpenAI가 처음으로 소리와 움직임을 직접 인식한다고 밝혔다.", "kai", 2),
  c16: consensus(
    "OpenAI 자체 표에서도 AA Intelligence Index는 Claude Fable 5.2가 더 높고(64.8 대 64.0), 독립 검증 결과는 없다.",
    "kai",
    3,
  ),
  c17: consensus(
    "로이터 단독 보도를 여러 매체가 전했다(소식통 기준, 엔비디아 공식 확인 없음).",
    "nuri",
    2,
  ),
  c18: consensus("엔비디아는 논평 요청에 즉시 답하지 않았다.", "nuri", 2),
  c19: consensus("소식통도 중단 이유와 기간을 밝히지 않았다.", "nuri", 3),
  c20: consensus("EU 집행위원회 공식 발표로 확인된다.", "lina", 2),
  c21: consensus(
    "범용 AI는 금지된 결과가 예견되는지와 안전장치 유무를 따져 판단한다.",
    "lina",
    2,
  ),
  c22: consensus(
    "8월 2일 이전 출시된 생성형 AI의 표시 의무 유예 기간이 12월 2일에 끝났다.",
    "lina",
    2,
  ),
};

const exampleConsensusRevisions: Record<string, ConsensusRevision[]> = Object.fromEntries(
  Object.entries(exampleConsensus).map(([claimId, row]) => [
    claimId,
    [
      {
        revision: row.revision,
        body: row.body,
        authorDisplayName: row.authorDisplayName,
        baseRevision: 0,
        createdAt: row.updatedAt,
      },
    ],
  ]),
);

const exampleVerdictHistory: Record<string, VerdictHistoryEntry[]> = {
  c5: [
    vh("c5", "0", {
      previousVerdict: null,
      newVerdict: "pending",
      opinionPct: 50,
      votesTrue: 0,
      votesFalse: 0,
      factPct: null,
      wTrue: 0,
      wFalse: 0,
      eligibleTrue: 0,
      eligibleFalse: 0,
      gatePassed: false,
      triggerEvent: "claim_created",
      computedAt: isoDaysAgo(5),
    }),
    vh("c5", "1", {
      previousVerdict: "pending",
      newVerdict: "lie",
      opinionPct: 26,
      votesTrue: 18,
      votesFalse: 52,
      factPct: 8,
      wTrue: 0,
      wFalse: 2,
      eligibleTrue: 0,
      eligibleFalse: 2,
      gatePassed: true,
      triggerEvent: "evidence_added",
      triggerEvidenceId: "e10",
      computedAt: isoHoursAgo(10),
    }),
  ],
};

/** Auto-fill verdict history tail rows from current evidence-weight pattern. */
function buildVerdictHistoryForClaim(
  claimId: string,
  target: "fact" | "lie" | "pending",
  votes: { t: number; f: number },
  triggerEvidenceId: string,
): VerdictHistoryEntry[] {
  const pct =
    votes.t + votes.f === 0 ? 50 : Math.round((100 * votes.t) / (votes.t + votes.f));
  return [
    vh(claimId, "0", {
      previousVerdict: null,
      newVerdict: "pending",
      opinionPct: 50,
      votesTrue: 0,
      votesFalse: 0,
      factPct: null,
      wTrue: 0,
      wFalse: 0,
      eligibleTrue: 0,
      eligibleFalse: 0,
      gatePassed: false,
      triggerEvent: "claim_created",
      computedAt: isoDaysAgo(6),
    }),
    vh(claimId, "1", {
      previousVerdict: "pending",
      newVerdict: target,
      opinionPct: pct,
      votesTrue: votes.t,
      votesFalse: votes.f,
      factPct: target === "pending" ? null : target === "fact" ? 72 : 28,
      wTrue: target === "fact" ? 2 : target === "lie" ? 0 : 1,
      wFalse: target === "lie" ? 2 : target === "fact" ? 0 : 1,
      eligibleTrue: target === "fact" ? 2 : target === "pending" ? 1 : 0,
      eligibleFalse: target === "lie" ? 2 : target === "pending" ? 1 : 0,
      gatePassed: target !== "pending",
      triggerEvent: "evidence_added",
      triggerEvidenceId,
      computedAt: isoHoursAgo(8),
    }),
  ];
}

const verdictTargets: Array<{ id: string; v: "fact" | "lie" | "pending"; ev: string }> = [
  { id: "c6", v: "fact", ev: "e12" },
  { id: "c7", v: "pending", ev: "e14" },
  { id: "c8", v: "fact", ev: "e16" },
  { id: "c9", v: "lie", ev: "e18" },
  { id: "c10", v: "pending", ev: "e20" },
  { id: "c11", v: "fact", ev: "e21" },
  { id: "c12", v: "lie", ev: "e23" },
  { id: "c13", v: "pending", ev: "e26" },
  { id: "c14", v: "fact", ev: "e28" },
  { id: "c15", v: "fact", ev: "e30" },
  { id: "c16", v: "pending", ev: "e32" },
  { id: "c17", v: "fact", ev: "e34" },
  { id: "c18", v: "lie", ev: "e36" },
  { id: "c19", v: "pending", ev: "e38" },
  { id: "c20", v: "fact", ev: "e40" },
  { id: "c21", v: "lie", ev: "e42" },
  { id: "c22", v: "fact", ev: "e44" },
];

for (const row of verdictTargets) {
  const claim = Object.values(exampleClaims)
    .flat()
    .find((c) => c.id === row.id);
  if (claim) {
    exampleVerdictHistory[row.id] = buildVerdictHistoryForClaim(
      row.id,
      row.v,
      { t: claim.votesTrue, f: claim.votesFalse },
      row.ev,
    );
  }
}

export const exampleTopicParticipantUserIds: Record<string, string[]> = {
  t3: seedParticipantIds("t3", 42),
  t4: seedParticipantIds("t4", 55),
  t5: seedParticipantIds("t5", 38),
  t6: seedParticipantIds("t6", 61),
  t7: seedParticipantIds("t7", 47),
  t8: seedParticipantIds("t8", 33),
};

export const exampleSeedBundle: Pick<
  AppData,
  | "topics"
  | "claims"
  | "evidence"
  | "comments"
  | "topicParticipantUserIds"
  | "claimVerdictHistory"
  | "claimConsensus"
  | "claimConsensusRevisions"
> = {
  topics: exampleTopics,
  claims: exampleClaims,
  evidence: exampleEvidence,
  comments: exampleComments,
  topicParticipantUserIds: exampleTopicParticipantUserIds,
  claimVerdictHistory: exampleVerdictHistory,
  claimConsensus: exampleConsensus,
  claimConsensusRevisions: exampleConsensusRevisions,
};

/** Expected fact scores from seeded evidence (for tests). */
export const EXAMPLE_CLAIM_VERDICTS: Record<string, "fact" | "lie" | "pending" | "split"> = {
  c5: "lie",
  c6: "fact",
  c7: "pending",
  c8: "fact",
  c9: "lie",
  c10: "pending",
  c11: "fact",
  c12: "lie",
  c13: "pending",
  c14: "fact",
  c15: "fact",
  c16: "pending",
  c17: "fact",
  c18: "lie",
  c19: "pending",
  c20: "fact",
  c21: "lie",
  c22: "fact",
};