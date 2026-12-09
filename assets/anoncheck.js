/*!
 * anoncheck.js — 가명·익명 처리한 표에서 아직 드러나는 사람이 있는지 가린다.
 *
 * 판정 축(100점)
 *   직접식별자 30 · k-익명성 35 · 유일·희귀 조합 20 · 자료 품질 15
 *
 * 조합은 준식별자(성별·연령·지역·직업 …)의 값 묶음으로 만들고, 같은 묶음이 몇 건인지 센다.
 * 계산은 브라우저 안에서만 하고, 자료는 어디로도 보내지 않는다.
 */

export const VERSION = '1.0.0';
export const RULE_DATE = '2026-12-09';

/* ── 표 읽기 ────────────────────────────────────────────────── */

export function detectDelimiter(line) {
  const counts = [
    [',', (line.match(/,/g) || []).length],
    ['\t', (line.match(/\t/g) || []).length],
    [';', (line.match(/;/g) || []).length],
  ].sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

export function splitLine(line, delim) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; }
      else quoted = !quoted;
    } else if (ch === delim && !quoted) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function parseTable(text) {
  const raw = String(text || '').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const lines = raw.split('\n');
  const first = lines.findIndex((l) => l.trim());
  if (first < 0) return { ok: false, error: 'empty' };
  const delim = detectDelimiter(lines[first]);
  const header = splitLine(lines[first], delim).map((h, i) => h.trim() || `열${i + 1}`);
  const rows = [];
  for (let i = first + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cells = splitLine(lines[i], delim);
    while (cells.length < header.length) cells.push('');
    rows.push({ line: i + 1, cells: cells.slice(0, header.length) });
  }
  if (!rows.length) return { ok: false, error: 'norows', header, delim };
  return { ok: true, header, rows, delim };
}

/* ── 열의 성격 ──────────────────────────────────────────────── */

const PERSON_COL = [
  /성명|이름|성함|name|full[\s_-]?name/i,
  /주민|외국인등록|rrn|resident/i,
  /생년월일|생일|birth|dob/i,
  /전화|휴대|연락처|phone|mobile|tel/i,
  /이메일|메일|e-?mail/i,
  /주소|address|addr/i,
  /계좌|account|카드|card/i,
  /여권|passport|운전면허|licen[cs]e/i,
  /사진|얼굴|photo|face/i,
];

const KEY_COL = [
  /사례번호|접수번호|관리번호|고객번호|수험번호|문서번호|등록번호|연번|일련번호|case[\s_-]?(no|id)|record[\s_-]?id|row[\s_-]?id/i,
  /사번|직번|employee|사원번호/i,
  /^번호$|^no\.?$|^id$|^case$|^케이스$|^사례$/i,
  /이용번호|회원번호|신청번호/i,
];

const QI_HINT = [
  /성별|sex|gender/i,
  /연령|나이|age/i,
  /지역|시도|시군구|거주|주소지|region|province|district|city|county/i,
  /직업|직종|occupation|job/i,
  /학력|education|학위/i,
  /고용|employment|계약|직위|직급/i,
  /혼인|결혼|marital/i,
  /국적|출생지|nationality|country/i,
  /장애|질환|병명|진단|disab|disease|diagnos/i,
  /서비스|이용|프로그램|service|program/i,
  /기관|부서|소속|agency|department/i,
  /기간|년도|분기|year|quarter|기수|cohort/i,
];

export function classifyColumn(name, values) {
  if (PERSON_COL.some((re) => re.test(name))) return 'person';
  if (KEY_COL.some((re) => re.test(name))) return 'key';
  if (QI_HINT.some((re) => re.test(name))) return 'qi';
  const distinct = new Set(values).size;
  const avgLen = values.length ? values.reduce((s, v) => s + String(v).length, 0) / values.length : 0;
  if (distinct >= 2 && distinct <= 25 && avgLen <= 24) return 'qi';
  return 'other';
}

/* ── 값에서 보이는 식별자 ───────────────────────────────────── */

const VALUE_PATTERNS = [
  { key: 'rrn', re: /\b\d{6}[- ]?[1-4]\d{6}\b/, ko: '주민등록번호 모양', en: 'resident-number pattern' },
  { key: 'phone', re: /\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b/, ko: '휴대전화 모양', en: 'mobile-number pattern' },
  { key: 'email', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, ko: '전자우편 주소', en: 'email address' },
  { key: 'card', re: /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/, ko: '카드번호 모양', en: 'card-number pattern' },
  { key: 'account', re: /\b\d{3,6}-\d{2,6}-\d{4,8}\b/, ko: '계좌번호 모양', en: 'account-number pattern' },
];

export function scanValues(header, rows) {
  const hits = new Map();
  rows.forEach((r) => {
    r.cells.forEach((v, i) => {
      for (const p of VALUE_PATTERNS) {
        if (!p.re.test(v)) continue;
        const key = `${p.key}|${i}`;
        if (!hits.has(key)) hits.set(key, { pattern: p.key, column: i, rows: [] });
        const h = hits.get(key);
        if (h.rows.length < 40) h.rows.push(r.line);
      }
    });
  });
  return [...hits.values()];
}

/* ── 조합 세기 ──────────────────────────────────────────────── */

export function groupBy(rows, qiIdx, sensitiveIdx = -1) {
  const map = new Map();
  for (const r of rows) {
    const key = qiIdx.map((i) => String(r.cells[i] == null ? '' : r.cells[i])).join('\u0001');
    if (!map.has(key)) map.set(key, { key, size: 0, rows: [], values: [] });
    const g = map.get(key);
    g.size += 1;
    g.rows.push(r.line);
    if (sensitiveIdx >= 0) g.values.push(String(r.cells[sensitiveIdx] == null ? '' : r.cells[sensitiveIdx]));
  }
  return [...map.values()].sort((a, b) => a.size - b.size || a.rows[0] - b.rows[0]);
}

export function kOf(groups) {
  return groups.length ? Math.min(...groups.map((g) => g.size)) : 0;
}

export function measure(groups, total, kTarget) {
  const k = kOf(groups);
  const unique = groups.filter((g) => g.size === 1);
  const small = groups.filter((g) => g.size < kTarget);
  const recordsInSmall = small.reduce((s, g) => s + g.size, 0);
  const lValues = groups.filter((g) => g.values.length).map((g) => new Set(g.values).size);
  return {
    groups: groups.length,
    k,
    uniqueGroups: unique.length,
    uniqueRows: unique.reduce((s, g) => s + g.size, 0),
    smallGroups: small.length,
    recordsInSmall,
    smallShare: total ? recordsInSmall / total : 0,
    uniqueShare: total ? unique.reduce((s, g) => s + g.size, 0) / total : 0,
    minL: lValues.length ? Math.min(...lValues) : null,
    singleValueGroups: lValues.filter((n) => n === 1).length,
  };
}

/* ── 줄일 열 찾기 ───────────────────────────────────────────── */

export function suggestDrop(rows, qiIdx, kTarget, maxDrop = 2) {
  const n = qiIdx.length;
  if (!n) return null;
  const combos = [];
  const limit = n <= 6 ? 1 << n : 0;
  if (limit) {
    for (let mask = 0; mask < limit; mask++) {
      const keep = qiIdx.filter((_, i) => !(mask & (1 << i)));
      const dropped = n - keep.length;
      if (dropped > maxDrop) continue;
      combos.push({ keep, dropped });
    }
  } else {
    combos.push({ keep: qiIdx, dropped: 0 });
    for (let i = 0; i < n; i++) combos.push({ keep: qiIdx.filter((_, j) => j !== i), dropped: 1 });
  }
  const scored = combos.map((c) => ({ ...c, k: c.keep.length ? kOf(groupBy(rows, c.keep)) : 0 }));
  const ok = scored.filter((c) => c.k >= kTarget);
  if (ok.length) {
    ok.sort((a, b) => a.dropped - b.dropped || b.k - a.k);
    return { ...ok[0], achieved: true };
  }
  scored.sort((a, b) => b.k - a.k || a.dropped - b.dropped);
  return { ...scored[0], achieved: false };
}

function gradeFor(score) {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'B+';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

/* ── 판정 ───────────────────────────────────────────────────── */

export function columnsOf(parsed) {
  return parsed.header.map((name, i) => {
    const values = parsed.rows.map((r) => r.cells[i] || '');
    const kind = classifyColumn(name, values);
    return {
      name,
      index: i,
      kind,
      distinct: new Set(values).size,
      filled: values.filter((v) => v !== '').length,
      sample: values.slice(0, 3),
    };
  });
}

export function autoQi(columns) {
  return columns.filter((c) => c.kind === 'qi').map((c) => c.index);
}

export function analyze(parsed, opts = {}) {
  if (!parsed || parsed.ok === false) return parsed;
  const kTarget = Math.max(2, Math.min(50, Number(opts.kTarget) || 5));
  const columns = columnsOf(parsed);
  const qiIdx = Array.isArray(opts.qi) ? opts.qi.filter((i) => i >= 0 && i < columns.length) : autoQi(columns);
  const sensitiveIdx = Number.isInteger(opts.sensitive) && opts.sensitive >= 0 ? opts.sensitive : -1;
  const rows = parsed.rows;
  const total = rows.length;
  const personCols = columns.filter((c) => c.kind === 'person');
  const keyCols = columns.filter((c) => c.kind === 'key');
  const valueHits = scanValues(parsed.header, rows);

  const groups = qiIdx.length ? groupBy(rows, qiIdx, sensitiveIdx) : [];
  const m = measure(groups, total, kTarget);

  const qiCols = qiIdx.map((i) => columns[i]);
  const highCard = qiCols.filter((c) => c.distinct > Math.max(20, total * 0.5));
  const singleValue = qiCols.filter((c) => c.distinct <= 1);
  const missingCells = qiIdx.reduce((s, i) => s + rows.filter((r) => !r.cells[i]).length, 0);
  const missingShare = qiIdx.length ? missingCells / (total * qiIdx.length) : 0;
  const dupLines = (() => {
    const set = new Set();
    const dup = [];
    for (const r of rows) {
      const key = r.cells.join('\u0001');
      if (set.has(key)) dup.push(r.line);
      else set.add(key);
    }
    return dup;
  })();
  const dupKeys = dupLines.length;

  const findings = [];
  const push = (code, severity, list, data = {}) => {
    if (!list || !list.length) return;
    findings.push({ code, severity, rows: list.slice(0, 40), data: { n: list.length, ...data } });
  };
  push('direct_column', 'high', personCols.flatMap((c) => rows.slice(0, 5).map((r) => r.line)), {
    names: personCols.map((c) => c.name),
    count: personCols.length,
  });
  push('key_column', 'low', keyCols.slice(0, 3).flatMap((c) => rows.slice(0, 2).map((r) => r.line)), {
    names: keyCols.map((c) => c.name),
    count: keyCols.length,
  });
  push('direct_value', 'high', valueHits.flatMap((h) => h.rows.slice(0, 20)), {
    kinds: valueHits.map((h) => `${parsed.header[h.column]} · ${h.pattern}`),
    count: valueHits.length,
  });
  if (!qiIdx.length) {
    findings.push({ code: 'no_qi', severity: 'high', rows: [], data: { n: 0 } });
  } else {
    if (m.k < kTarget) {
      const smallRows = groups.filter((g) => g.size < kTarget).flatMap((g) => g.rows.slice(0, 4));
      push('k_below', 'high', smallRows, { k: m.k, kTarget, groups: m.groups, small: m.smallGroups });
    }
    push('unique_rows', m.uniqueGroups ? 'high' : 'low', groups.filter((g) => g.size === 1).flatMap((g) => g.rows), {
      groups: m.uniqueGroups, rows: m.uniqueRows,
    });
    push('small_groups', 'med', groups.filter((g) => g.size > 1 && g.size < kTarget).flatMap((g) => g.rows.slice(0, 3)), {
      groups: m.smallGroups - m.uniqueGroups, kTarget,
    });
    push('high_cardinality', 'med', highCard.flatMap((c) => rows.slice(0, 3).map((r) => r.line)), {
      names: highCard.map((c) => `${c.name}(${c.distinct})`),
    });
    push('single_value', 'low', singleValue.flatMap((c) => rows.slice(0, 2).map((r) => r.line)), {
      names: singleValue.map((c) => c.name),
    });
    if (sensitiveIdx >= 0 && m.minL != null && m.minL < 2) {
      push('l_diversity_low', 'med', groups.filter((g) => new Set(g.values).size === 1).flatMap((g) => g.rows.slice(0, 3)), {
        minL: m.minL, groups: m.singleValueGroups, column: parsed.header[sensitiveIdx],
      });
    }
  }
  push('missing_values', missingShare > 0 ? 'med' : 'low', qiIdx.length ? rows.filter((r) => qiIdx.some((i) => !r.cells[i])).map((r) => r.line) : [], {
    cells: missingCells, share: Math.round(missingShare * 1000) / 10,
  });
  push('duplicate_rows', 'low', dupLines, { n: dupKeys });

  const suggest = qiIdx.length ? suggestDrop(rows, qiIdx, kTarget) : null;

  // 점수
  const directScore = Math.max(0, 30 - 12 * personCols.length - (valueHits.length ? 8 : 0));
  let kScore = 0;
  if (qiIdx.length) {
    const ramp = Math.min(1, m.k > 1 ? (m.k - 1) / Math.max(1, kTarget - 1) : 0);
    kScore = 35 * ramp * (1 - 0.4 * Math.min(1, m.smallShare));
  }
  const rarityScore = qiIdx.length ? 20 * Math.max(0, 1 - Math.min(1, m.uniqueShare * 3)) : 0;
  let qualityScore = 15 - missingShare * 40 - (qiIdx.length ? singleValue.length * 2 : 0) - (total ? (dupKeys / total) * 10 : 0);
  qualityScore = Math.max(0, Math.min(15, qualityScore));

  const axes = {
    direct: Math.round(directScore * 10) / 10,
    k: Math.round(kScore * 10) / 10,
    rarity: Math.round(rarityScore * 10) / 10,
    quality: Math.round(qualityScore * 10) / 10,
  };
  const score = Math.round((axes.direct + axes.k + axes.rarity + axes.quality) * 10) / 10;

  return {
    ok: true,
    columns,
    qi: qiIdx,
    sensitive: sensitiveIdx,
    groups,
    suggest,
    axes,
    score,
    grade: gradeFor(score),
    band: score >= 95 ? 'ready' : score >= 78 ? 'partial' : 'poor',
    findings,
    stats: {
      rows: total,
      columns: columns.length,
      qiCount: qiIdx.length,
      groups: m.groups,
      k: m.k,
      kTarget,
      uniqueGroups: m.uniqueGroups,
      uniqueRows: m.uniqueRows,
      uniqueShare: m.uniqueShare,
      smallGroups: m.smallGroups,
      recordsInSmall: m.recordsInSmall,
      minL: m.minL,
      suppress: m.recordsInSmall,
      personColumns: personCols.length,
      valueHits: valueHits.length,
      missingShare,
      duplicates: dupKeys,
      ruleDate: RULE_DATE,
    },
  };
}

/* ── 내보내기 ───────────────────────────────────────────────── */

export function toCsv(result) {
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const lines = [['묶음', '크기', '행 번호'].join(',')];
  result.groups.slice(0, 200).forEach((g, i) => {
    lines.push([i + 1, g.size, g.rows.slice(0, 12).join(' ')].map(esc).join(','));
  });
  return '\uFEFF' + lines.join('\n') + '\n';
}

export function kindLabel(kind, lang = 'ko') {
  const L = { person: ['직접식별자', 'direct identifier'], key: ['행 식별번호', 'record key'], qi: ['준식별자', 'quasi-identifier'], other: ['기타', 'other'] };
  const hit = L[kind] || L.other;
  return hit[lang === 'en' ? 1 : 0];
}
