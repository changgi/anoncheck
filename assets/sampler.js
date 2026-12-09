/*!
 * sampler.js — 기록물 평가‧폐기와 공공 조사의 표본을 설계하고, 낸 표본이 대표인지 검사한다.
 *
 * 판정 축(100점)
 *   표본 크기 35 · 층 배분 25 · 추출 재현성 20 · 설계 기록 20
 *
 * 계산은 Cochran(1977)의 유한모집단 보정과 층별 비례·최적 배분을 따른다.
 * 입력은 브라우저를 떠나지 않는다.
 */

export const VERSION = '1.0.0';
export const RULE_DATE = '2026-12-09';
export const Z = { 90: 1.6448536269514722, 95: 1.959963984540054, 99: 2.5758293035489004 };

export const METHOD = {
  proportional: { ko: '층별 비례', en: 'Proportional' },
  neyman: { ko: '층별 최적(Neyman)', en: 'Optimal (Neyman)' },
};

const DAY = 0;
const norm = (s) => String(s || '').toLowerCase().replace(/[\s_()[\].-]/g, '');

/* ── CSV ─────────────────────────────────────────────────── */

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

const COLUMNS = {
  stratum: ['층', '계열', '구분', '집단', 'stratum', 'group', 'strata', 'series'],
  N: ['모집단수', '모집단', '모집단크기', '전체', 'population', 'size', 'npop', 'N'],
  n: ['표본수', '표본', '표본크기', 'sample', 'samplen', 'n'],
  p: ['기대비율', '비율', '예상비율', 'p', 'expected', 'proportion'],
  sd: ['표준편차', '편차', 'sd', 'stdev', 'sigma'],
  ids: ['뽑힌번호', '표본번호', '추출번호', '번호', 'ids', 'selected', 'drawn'],
  note: ['비고', '메모', 'note', 'memo'],
};

function findColumns(header) {
  const map = {};
  const normalized = header.map(norm);
  for (const [key, aliases] of Object.entries(COLUMNS)) {
    const set = aliases.map(norm);
    let idx = normalized.findIndex((h) => set.includes(h));
    if (idx < 0) idx = normalized.findIndex((h) => set.some((a) => a.length > 1 && h.includes(a)));
    if (idx >= 0) map[key] = idx;
  }
  return map;
}

export function parseNumber(v) {
  const s = String(v == null ? '' : v).replace(/[,%\s]/g, '').trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseIds(cell) {
  const raw = String(cell || '').trim();
  if (!raw) return [];
  const out = [];
  for (const tok of raw.split(/[,;]+/).map((s) => s.trim()).filter(Boolean)) {
    let m = /^(\d+)\s*[-~–]\s*(\d+)$/.exec(tok);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (b >= a && b - a <= 20000) {
        for (let i = a; i <= b; i++) out.push(i);
        continue;
      }
    }
    m = /^(\d+)$/.exec(tok);
    if (m) out.push(Number(m[1]));
  }
  return out;
}

export function parsePlan(text) {
  const raw = String(text || '').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const lines = raw.split('\n');
  const firstIdx = lines.findIndex((l) => l.trim());
  if (firstIdx < 0) return { ok: false, error: 'empty' };
  const delim = detectDelimiter(lines[firstIdx]);
  const header = splitLine(lines[firstIdx], delim);
  const cols = findColumns(header);
  if (cols.N == null) return { ok: false, error: 'header', header };
  const rows = [];
  for (let i = firstIdx + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cells = splitLine(lines[i], delim);
    const get = (k) => (cols[k] == null ? '' : String(cells[cols[k]] == null ? '' : cells[cols[k]]).trim());
    rows.push({
      line: i + 1,
      stratum: get('stratum') || '',
      NRaw: get('N'),
      nRaw: get('n'),
      pRaw: get('p'),
      sdRaw: get('sd'),
      idsRaw: get('ids'),
      note: get('note'),
    });
  }
  return { ok: true, header, cols, rows, delim };
}

/* ── 계산 ─────────────────────────────────────────────────── */

export function requiredSample(N, { confidence = 0.95, error = 0.05, p = 0.5, fpc = true } = {}) {
  const z = Z[confidence] ?? Z[95];
  const n0 = (z * z * p * (1 - p)) / (error * error);
  if (!fpc || !(N > 0)) return n0;
  return n0 / (1 + (n0 - 1) / N);
}

export function marginFor(n, N, { confidence = 0.95, p = 0.5 } = {}) {
  if (!(n > 0) || !(N > 0)) return null;
  const z = Z[confidence] ?? Z[95];
  return z * Math.sqrt((p * (1 - p)) / n) * Math.sqrt(Math.max(0, (N - n) / (N - 1)));
}

function largestRemainder(values, total) {
  const floors = values.map((v) => Math.floor(v));
  let left = total - floors.reduce((s, v) => s + v, 0);
  const order = values
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < order.length && left > 0; k++, left--) floors[order[k].i] += 1;
  return floors;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drawSample(N, n, seed) {
  const take = Math.max(0, Math.min(Math.floor(n), Math.floor(N)));
  if (!take) return [];
  if (take >= N) return Array.from({ length: N }, (_, i) => i + 1);
  const rand = mulberry32(seed);
  const picked = new Set();
  let guard = 0;
  while (picked.size < take && guard++ < N * 12 + 200) {
    picked.add(1 + Math.floor(rand() * N));
  }
  if (picked.size < take) {
    for (let i = 1; i <= N && picked.size < take; i++) if (!picked.has(i)) picked.add(i);
  }
  return [...picked].sort((a, b) => a - b);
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

export function analyze(text, opts = {}) {
  const parsed = parsePlan(text);
  if (!parsed.ok) return parsed;
  if (!parsed.rows.length) return { ok: false, error: 'norows' };

  const confidence = Number(opts.confidence) || 95;
  const error = Number(opts.error) || 0.05;
  const pGlobal = Math.min(0.99, Math.max(0.01, Number(opts.p) || 0.5));
  const method = opts.method === 'neyman' ? 'neyman' : 'proportional';
  const fpc = opts.fpc !== false;
  const minCell = Number(opts.minCell) || 5;
  const seed = Number(opts.seed) || 20261209;

  const bad = [];
  const strata = [];
  const nameCount = new Map();
  for (const r of parsed.rows) {
    const name = r.stratum || (parsed.rows.length === 1 ? '전체' : '');
    if (name) nameCount.set(name, (nameCount.get(name) || 0) + 1);
    const N = parseNumber(r.NRaw);
    const n = parseNumber(r.nRaw);
    const p = parseNumber(r.pRaw);
    const sd = parseNumber(r.sdRaw);
    const ids = parseIds(r.idsRaw);
    const flags = [];
    if (N == null || N <= 0) flags.push('badN');
    if (n == null) flags.push('noN');
    else if (n < 0) flags.push('negN');
    if (N != null && n != null && n > N) flags.push('nGtN');
    if (!name) flags.push('noName');
    strata.push({
      line: r.line,
      name: name || '(이름 없음)',
      N: N == null ? 0 : N,
      n: n == null ? 0 : n,
      nGiven: n != null,
      p: p == null ? null : Math.min(0.99, Math.max(0.01, p > 1 ? p / 100 : p)),
      sd: sd == null ? null : Math.max(0, sd),
      ids,
      note: r.note,
      flags,
    });
    for (const f of flags) bad.push({ line: r.line, flag: f });
  }
  const totalN = strata.reduce((s, x) => s + (x.N > 0 ? x.N : 0), 0);
  if (!(totalN > 0)) return { ok: false, error: 'noN' };

  const nReq = Math.ceil(requiredSample(totalN, { confidence, error, p: pGlobal, fpc }));
  const weights = strata.map((h) => {
    if (method === 'neyman') {
      const s = h.sd != null ? h.sd : Math.sqrt((h.p ?? pGlobal) * (1 - (h.p ?? pGlobal)));
      return Math.max(0, h.N) * Math.max(1e-6, s);
    }
    return Math.max(0, h.N);
  });
  const wsum = weights.reduce((s, w) => s + w, 0) || 1;
  const rawTargets = weights.map((w) => (nReq * w) / wsum);
  const roundedTargets = largestRemainder(rawTargets, nReq);

  let varStrat = 0;
  let planned = 0;
  let weightedGap = 0;
  let shortCells = 0;
  for (let i = 0; i < strata.length; i++) {
    const h = strata[i];
    const share = totalN > 0 ? h.N / totalN : 0;
    h.share = share;
    h.target = Math.round(rawTargets[i] * 10) / 10;
    h.targetInt = roundedTargets[i];
    h.planned = h.nGiven ? h.n : 0;
    h.gap = h.planned - rawTargets[i];
    h.draw = drawSample(h.N, h.planned, seed + i * 7919);
    planned += h.planned;
    if (rawTargets[i] > 0) {
      weightedGap += share * Math.min(1, Math.abs(h.gap) / Math.max(rawTargets[i], 1));
    }
    if (h.N >= minCell && h.planned < minCell) shortCells += 1;
    if (h.planned > 0) {
      const p = h.p ?? pGlobal;
      varStrat += share * share * ((p * (1 - p)) / h.planned) * (1 - h.planned / h.N);
    }
  }
  const achievedError = planned > 0 && varStrat > 0 ? (Z[confidence] ?? Z[95]) * Math.sqrt(varStrat) : null;
  const varSrs = planned > 0 ? ((pGlobal * (1 - pGlobal)) / planned) * Math.max(0, (totalN - planned) / (totalN - 1)) : 0;
  const designEffect = achievedError != null && varSrs > 0 ? Math.round((((achievedError / (Z[confidence] ?? Z[95])) ** 2) / varSrs) * 100) / 100 : null;

  const findings = [];
  const push = (code, severity, rows, data = {}) => {
    if (!rows.length) return;
    findings.push({ code, severity, rows: rows.map((h) => h.line), data: { n: rows.length, ...data } });
  };
  const byFlag = (flag) => strata.filter((h) => h.flags.includes(flag));

  push('bad_N', 'high', byFlag('badN'));
  push('under_sample', planned < nReq ? 'high' : 'med', planned < nReq ? strata : [], {
    planned, required: nReq, short: nReq - planned,
  });
  const shortStrata = strata.filter((h) => h.target > 0 && (h.planned < h.target * 0.8 || (h.N >= minCell && h.planned < minCell)));
  push('stratum_short', shortStrata.length && shortStrata.some((h) => h.N >= minCell && h.planned < minCell) ? 'high' : 'med', shortStrata, {
    names: shortStrata.map((h) => h.name),
  });
  const overStrata = strata.filter((h) => h.target > 0 && h.planned > h.target * 1.3);
  push('stratum_over', 'low', overStrata, { names: overStrata.map((h) => h.name) });
  push('empty_stratum', 'high', strata.filter((h) => h.N >= minCell && h.planned === 0), { names: strata.filter((h) => h.N >= minCell && h.planned === 0).map((h) => h.name) });
  push('n_gt_N', 'high', byFlag('nGtN'));
  push('no_n', 'med', byFlag('noN'));
  push('no_name', 'low', byFlag('noName'));
  const dupNames = [...nameCount.entries()].filter(([, c]) => c > 1).map(([name]) => name);
  push('dup_stratum', 'med', strata.filter((h) => dupNames.includes(h.name)), { names: dupNames });
  const withIds = strata.filter((h) => h.ids.length > 0);
  const idDup = [];
  const idOut = [];
  const idCount = [];
  for (const h of withIds) {
    const seen = new Set();
    for (const id of h.ids) {
      if (seen.has(id)) idDup.push(h);
      seen.add(id);
      if (id > h.N) idOut.push(h);
    }
    if (h.ids.length !== h.planned) idCount.push(h);
  }
  push('no_draw', 'med', withIds.length ? [] : strata, {});
  const missingIds = strata.filter((h) => h.planned > 0 && h.ids.length === 0);
  push('id_missing', 'med', withIds.length ? missingIds : [], { names: missingIds.map((h) => h.name) });
  push('id_dup', 'high', [...new Set(idDup)]);
  push('id_out', 'high', [...new Set(idOut)]);
  push('id_count', 'med', [...new Set(idCount)]);
  if (pGlobal <= 0.1 || pGlobal >= 0.9) {
    push('p_extreme', 'low', strata, { p: Math.round(pGlobal * 100) });
  }
  if (error > 0.1 || error < 0.01) {
    push('error_extreme', 'low', strata, { e: Math.round(error * 1000) / 10 });
  }

  let sizeScore = nReq > 0 ? 35 * Math.min(1, planned / nReq) : 35;
  if (planned > totalN) sizeScore = 35 * Math.min(1, totalN / nReq);
  let allocScore = 25 * (1 - Math.min(1, weightedGap));
  allocScore -= Math.min(10, shortCells * 2);
  allocScore = Math.max(0, Math.min(25, allocScore));

  let drawScore = 20;
  if (!withIds.length) drawScore -= 6;
  else {
    drawScore -= Math.min(8, [...new Set(idDup)].length * 3);
    drawScore -= Math.min(8, [...new Set(idOut)].length * 3);
    drawScore -= Math.min(6, [...new Set(idCount)].length * 2);
    drawScore -= Math.min(6, strata.filter((h) => h.planned > 0 && h.ids.length === 0).length * 2);
  }
  drawScore = Math.max(0, drawScore);

  let recordScore = 20;
  recordScore -= Math.min(10, byFlag('badN').length * 5);
  recordScore -= Math.min(6, byFlag('nGtN').length * 3);
  recordScore -= Math.min(4, dupNames.length * 2);
  recordScore -= Math.min(4, byFlag('noName').length * 1);
  if (!(totalN > 0)) recordScore = 0;
  if (planned === 0) recordScore -= 5;
  recordScore = Math.max(0, recordScore);

  const axes = {
    size: Math.round(sizeScore * 10) / 10,
    allocation: Math.round(allocScore * 10) / 10,
    draw: Math.round(drawScore * 10) / 10,
    record: Math.round(recordScore * 10) / 10,
  };
  const score = Math.round((axes.size + axes.allocation + axes.draw + axes.record) * 10) / 10;
  const grade = gradeFor(score);
  const band = score >= 95 ? 'ready' : score >= 80 ? 'partial' : 'poor';

  return {
    ok: true,
    strata,
    axes,
    score,
    grade,
    band,
    findings,
    stats: {
      totalN,
      strata: strata.length,
      planned,
      required: nReq,
      achievedError,
      designEffect,
      confidence,
      error,
      p: pGlobal,
      method,
      fpc,
      seed,
      short: nReq - planned,
      covered: strata.filter((h) => h.planned > 0).length,
      drawTotal: strata.reduce((s, h) => s + h.ids.length, 0),
      ruleDate: RULE_DATE,
    },
  };
}

export function methodName(key, lang = 'ko') {
  const m = METHOD[key] || METHOD.proportional;
  return m[lang === 'en' ? 'en' : 'ko'];
}

export function toCsv(result, lang = 'ko') {
  const en = lang === 'en';
  const head = en
    ? ['Stratum', 'Population', 'Planned sample', 'Target', 'Gap', 'Share %', 'Drawn IDs', 'Score note']
    : ['층', '모집단수', '표본수', '목표', '차이', '비중(%)', '뽑힌번호', '비고'];
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const lines = [head.join(',')];
  for (const h of result.strata) {
    lines.push([
      h.name, h.N, h.planned, h.target, Math.round(h.gap * 10) / 10, Math.round(h.share * 1000) / 10,
      h.ids.length ? h.ids.join(' ') : h.draw.join(' '), h.note || '',
    ].map(esc).join(','));
  }
  return '\uFEFF' + lines.join('\n') + '\n';
}
