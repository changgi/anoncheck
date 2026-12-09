import { describe, it, expect } from "vitest";
import {
  parseTable, splitLine, detectDelimiter, classifyColumn, autoQi, columnsOf,
  groupBy, measure, kOf, suggestDrop, analyze, scanValues, toCsv, kindLabel, VERSION, RULE_DATE,
} from "../assets/anoncheck.js";
import { SAMPLE_BUSY_KO, SAMPLE_CLEAN_KO, SAMPLE_BUSY_EN, SAMPLE_CLEAN_EN, sample } from "../data/samples.js";

const q = (text) => analyze(parseTable(text), { kTarget: 5 });
const codes = (r) => r.findings.map((f) => f.code);

describe("표 읽기", () => {
  it("쉼표와 탭을 읽는다", () => {
    const p = parseTable("성별,연령\n남,30\n여,40");
    expect(p.ok).toBe(true);
    expect(p.header).toEqual(["성별", "연령"]);
    expect(p.rows).toHaveLength(2);
    expect(parseTable("성별\t연령\n남\t30").delim).toBe("\t");
  });

  it("따옴표 안의 쉼표를 지킨다", () => {
    expect(splitLine('"가, 나",다', ",")).toEqual(["가, 나", "다"]);
    expect(detectDelimiter("a\tb\tc")).toBe("\t");
  });

  it("빈 표는 오류", () => {
    expect(parseTable("").error).toBe("empty");
    expect(parseTable("성별,연령").error).toBe("norows");
  });
});

describe("열의 성격", () => {
  it("이름·연락처는 직접식별자", () => {
    expect(classifyColumn("성명", ["김", "이"])).toBe("person");
    expect(classifyColumn("전화번호", ["010", "011"])).toBe("person");
    expect(classifyColumn("Name", ["Kim", "Lee"])).toBe("person");
  });

  it("사례번호는 행 식별번호", () => {
    expect(classifyColumn("사례번호", ["A1", "A2"])).toBe("key");
    expect(classifyColumn("Case", ["A1", "A2"])).toBe("key");
  });

  it("성별·연령은 준식별자", () => {
    expect(classifyColumn("성별", ["남", "여"])).toBe("qi");
    expect(classifyColumn("연령대", ["20대", "30대"])).toBe("qi");
    expect(classifyColumn("Sex", ["M", "F"])).toBe("qi");
  });
});

describe("묶음 세기", () => {
  const rows = [
    { line: 2, cells: ["남", "30"] },
    { line: 3, cells: ["남", "30"] },
    { line: 4, cells: ["여", "40"] },
  ];
  it("같은 조합을 한 묶음으로 센다", () => {
    const g = groupBy(rows, [0, 1]);
    expect(g).toHaveLength(2);
    expect(kOf(g)).toBe(1);
  });

  it("k와 유일 조합을 잰다", () => {
    const m = measure(groupBy(rows, [0, 1]), 3, 5);
    expect(m.k).toBe(1);
    expect(m.uniqueGroups).toBe(1);
    expect(m.uniqueRows).toBe(1);
    expect(m.recordsInSmall).toBe(3);
  });
});

describe("샘플 판정", () => {
  it("그대로 두면 드러나는 표 — 33.0 F", () => {
    const r = q(SAMPLE_BUSY_KO);
    expect(r.score).toBe(33);
    expect(r.grade).toBe("F");
    expect(r.axes).toEqual({ direct: 18, k: 0, rarity: 0, quality: 15 });
    expect(r.stats.k).toBe(1);
    expect(r.stats.uniqueGroups).toBe(48);
    expect(codes(r)).toEqual(["direct_column", "key_column", "k_below", "unique_rows", "high_cardinality"]);
  });

  it("충분히 묶은 표 — 99.9 A+", () => {
    const r = q(SAMPLE_CLEAN_KO);
    expect(r.score).toBe(99.9);
    expect(r.grade).toBe("A+");
    expect(r.stats.k).toBe(6);
    expect(r.stats.groups).toBe(24);
    expect(r.stats.duplicates).toBe(1);
    expect(codes(r)).toEqual(["key_column", "duplicate_rows"]);
  });

  it("영문 표본도 같은 점수", () => {
    expect(q(SAMPLE_BUSY_EN).score).toBe(33);
    expect(q(SAMPLE_CLEAN_EN).score).toBe(99.9);
    expect(sample("clean", "en")).toBe(SAMPLE_CLEAN_EN);
  });

  it("k 기준을 올리면 점수가 내려간다", () => {
    const p = parseTable(SAMPLE_CLEAN_KO);
    const r = analyze(p, { kTarget: 10 });
    expect(r.score).toBeCloseTo(76.6, 1);
    expect(r.grade).toBe("C");
  });

  it("민감한 열을 고르면 l-다양성 지적이 붙는다", () => {
    const p = parseTable(SAMPLE_CLEAN_KO);
    const cols = columnsOf(p);
    const svc = cols.find((c) => c.name === "이용서비스").index;
    const r = analyze(p, { kTarget: 5, sensitive: svc });
    expect(codes(r)).toContain("l_diversity_low");
    expect(r.stats.minL).toBe(1);
  });

  it("준식별자를 비우면 no_qi", () => {
    const r = analyze(parseTable(SAMPLE_CLEAN_KO), { qi: [], kTarget: 5 });
    expect(codes(r)).toContain("no_qi");
    expect(r.score).toBeLessThan(50);
  });
});

describe("값에서 보이는 식별자", () => {
  it("주민번호·전화·메일 모양을 찾는다", () => {
    const p = parseTable("메모\na@example.org\n900101-1234567\n010-1234-5678");
    const hits = scanValues(p.header, p.rows);
    expect(hits.map((h) => h.pattern).sort()).toEqual(["account", "email", "phone", "rrn"]);
  });
});

describe("줄일 열 제안", () => {
  it("열을 빼면 k가 오르는 조합을 찾는다", () => {
    const p = parseTable(SAMPLE_CLEAN_KO);
    const cols = columnsOf(p);
    const qi = autoQi(cols);
    const s = suggestDrop(p.rows, qi, 10);
    expect(s.achieved).toBe(true);
    expect(s.dropped).toBeGreaterThanOrEqual(1);
    expect(s.k).toBeGreaterThanOrEqual(10);
  });

  it("어떤 조합도 기준을 못 넘으면 가장 나은 k를 남긴다", () => {
    const p = parseTable(SAMPLE_BUSY_KO);
    const qi = autoQi(columnsOf(p));
    const s = suggestDrop(p.rows, qi, 5);
    expect(s.achieved).toBe(false);
    expect(s.k).toBeGreaterThanOrEqual(1);
  });
});

describe("내보내기·표기", () => {
  it("CSV는 BOM과 묶음 머리글을 갖는다", () => {
    const csv = toCsv(q(SAMPLE_BUSY_KO));
    expect(csv.startsWith("\uFEFF묶음,")).toBe(true);
  });

  it("열 성격 이름은 두 언어", () => {
    expect(kindLabel("person", "ko")).toBe("직접식별자");
    expect(kindLabel("person", "en")).toBe("direct identifier");
  });

  it("버전·규칙 날짜", () => {
    expect(VERSION).toBe("1.0.0");
    expect(RULE_DATE).toBe("2026-12-09");
  });
});
