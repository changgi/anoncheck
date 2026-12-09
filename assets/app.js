/*!
 * app.js — Anoncheck 화면. 셈은 anoncheck.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { parseTable, analyze, columnsOf, autoQi, kindLabel, toCsv, VERSION, RULE_DATE } from "./anoncheck.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let parsed = null;
let qiSet = new Set();
let sensitive = -1;
let state = null;
let filter = "all";

const AXES = [
  { key: "direct", max: 30 },
  { key: "k", max: 35 },
  { key: "rarity", max: 20 },
  { key: "quality", max: 15 },
];

const T = {
  ko: {
    ready: (s) => `${NF.format(s.rows)}행 · ${NF.format(s.columns)}열 · 준식별자 ${NF.format(s.qiCount)} · k ${NF.format(s.k)} · 유일 조합 ${NF.format(s.uniqueGroups)}`,
    empty: "자료를 기다리는 중입니다.",
    noDoc: "진단할 자료가 없습니다.",
    emptyTable: "머리글과 한 행 이상이 필요합니다.",
    noRows: "읽을 행이 없습니다.",
    band: {
      ready: "이대로 공개할 만함 — 남은 것은 밖의 자료와 맞추는 위험",
      partial: "절반쯤 가림 — 작은 묶음과 열을 줄여야",
      poor: "그대로 두면 드러남 — 이름과 유일 조합부터",
    },
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 4 축`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "걸리는 자리를 찾지 못했습니다. 남은 것은 이 표 밖의 자료와 맞추는 위험을 사람이 보는 몫입니다.",
    axes: { direct: "직접식별자", k: "k-익명성", rarity: "유일·희귀 조합", quality: "자료 품질" },
    chips: { person: "직접", key: "행 번호", qi: "준식별", other: "기타" },
    chipsNote: (n) => `준식별자 ${NF.format(n)}열`,
    kindAll: { person: "직접식별자", key: "행 식별번호", qi: "준식별자", other: "기타" },
    code: {
      direct_column: {
        title: (d) => `직접식별자 열 ${NF.format(d.count)}개가 남아 있음`,
        text: (d) => `${(d.names || []).join(", ")} — 이름·연락처·주민번호 같은 열은 가명처리에서 먼저 지워야 합니다. 남아 있으면 나머지 판정은 의미가 없습니다.`,
      },
      key_column: {
        title: (d) => `행 식별번호 ${NF.format(d.count)}개`,
        text: (d) => `${(d.names || []).join(", ")} — 사례번호·접수번호는 기관 대장과 맞추면 사람을 가리킵니다. 공개용 표에서는 새로 매기거나 지우세요.`,
      },
      direct_value: {
        title: (d) => `값에서 보이는 식별자 ${NF.format(d.count)}곳`,
        text: (d) => `${(d.kinds || []).join(", ")} — 열 이름은 지웠어도 값에 남아 있습니다.`,
      },
      no_qi: {
        title: () => "준식별자를 하나도 고르지 않음",
        text: () => "조합을 세려면 성별·연령·지역처럼 사람을 좁힐 수 있는 열을 하나 이상 골라야 합니다.",
      },
      k_below: {
        title: (d) => `k=${NF.format(d.k)} — 기준 ${NF.format(d.kTarget)}에 못 미침`,
        text: (d) => `묶음 ${NF.format(d.groups)}개 가운데 ${NF.format(d.small)}개가 기준보다 작습니다. 가장 작은 묶음의 사람은 그 조합만으로 특정됩니다.`,
      },
      unique_rows: {
        title: (d) => `한 행만 있는 묶음 ${NF.format(d.groups)}개 (${NF.format(d.rows)}행)`,
        text: () => "그 조합이 이 표에 하나뿐입니다. 이 표를 아는 사람은 그 행이 누구인지 바로 압니다.",
      },
      small_groups: {
        title: (d) => `기준에 못 미치는 묶음 ${NF.format(d.groups)}개`,
        text: (d) => `2행 이상이지만 ${NF.format(d.kTarget)}행에는 못 미치는 묶음입니다. 억제하거나 열을 묶어 키우세요.`,
      },
      high_cardinality: {
        title: (d) => `값이 잘게 나뉜 열 ${NF.format(d.n)}개`,
        text: (d) => `${(d.names || []).join(", ")} — 값의 수가 행 수에 가깝습니다. 그 열 하나만으로도 사람이 좁혀집니다.`,
      },
      single_value: {
        title: (d) => `값이 하나뿐인 열 ${NF.format(d.n)}개`,
        text: (d) => `${(d.names || []).join(", ")} — 조합을 나누지 못하므로 준식별자로 쓸 이유가 없습니다.`,
      },
      l_diversity_low: {
        title: (d) => `민감 값이 한 가지뿐인 묶음 ${NF.format(d.groups)}개`,
        text: (d) => `${d.column} 열의 값이 묶음마다 하나로 고정돼 있습니다. k를 넘겨도 그 묶음의 민감 정보는 그대로 드러납니다(l=${NF.format(d.minL)}).`,
      },
      missing_values: {
        title: (d) => `빈 칸 ${NF.format(d.cells)}개 (${d.share}%)`,
        text: () => "빈 칸은 그 자체로 하나의 값이 되어, 엉뚱하게 작은 묶음을 만듭니다. 채우거나 '모름'으로 통일하세요.",
      },
      duplicate_rows: {
        title: (d) => `완전히 같은 행 ${NF.format(d.n)}개`,
        text: () => "같은 사람이 두 번 들어갔거나 입력이 겹쳤습니다. 지우면 묶음 크기가 달라지므로 먼저 원인을 확인하세요.",
      },
    },
    fixLost: (v) => `−${v.toFixed(1)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 이 표 밖의 자료와 맞추는 위험을 사람이 보는 몫입니다.",
    fixNote: (n) => `확인 ${NF.format(n)}건`,
    next: {
      direct: "이름·연락처·주민번호 열을 지우고, 값에 남은 번호·메일도 함께 지우세요. 이 축이 0이면 다른 점수는 의미가 없습니다.",
      k: "기준에 못 미치는 묶음을 억제하거나, 값을 굵게 묶어(연령은 10년 단위, 지역은 시도 단위) 묶음을 키우세요.",
      rarity: "한 행만 있는 묶음부터 지우세요. 그 조합이 하나뿐이면 다른 자료 없이도 사람이 특정됩니다.",
      quality: "빈 칸과 중복 행을 먼저 정리하고, 값이 하나뿐인 열은 준식별자에서 빼세요.",
    },
    advice: {
      ok: (names, k, sup) => `${names} 열을 빼면 k=${NF.format(k)}로 기준을 넘습니다. 그때 억제할 행은 ${NF.format(sup)}행입니다.`,
      none: (k) => `두 열까지 빼도 k=${NF.format(k)}에 그칩니다. 값 자체를 더 굵게 묶거나, 기준에 못 미치는 묶음을 억제해야 합니다.`,
      noqi: "준식별자를 고르면 어떤 열을 빼야 하는지 계산해 보여 줍니다.",
      current: (k) => `지금 조합은 k=${NF.format(k)}입니다.`,
    },
    hist: { bins: ["1행", "2행", "3–4행", "5–9행", "10행 이상"], note: (n) => `${NF.format(n)}묶음`, cols: (n) => `${NF.format(n)}열` },
    risk: { note: (n) => `${NF.format(n)}묶음`, empty: "묶음이 없습니다.", more: (n) => `외 ${n}묶음` },
    chip: { ok: "기준 충족", short: "기준 미달", unique: "한 행" },
    report: (r) => {
      const L = [];
      const S = r.stats;
      const qiNames = r.qi.map((i) => r.columns[i].name).join("·");
      L.push(`${NF.format(S.rows)}행 ${NF.format(S.columns)}열을 읽어, 준식별자 ${NF.format(S.qiCount)}열(${qiNames})로 ${NF.format(S.groups)}묶음을 만들었습니다. 기준 k는 ${NF.format(S.kTarget)}입니다.`);
      L.push(`가장 작은 묶음은 ${NF.format(S.k)}행이고, 기준에 못 미치는 묶음 ${NF.format(S.smallGroups)}개에 ${NF.format(S.recordsInSmall)}행이 들어 있습니다.`);
      L.push(`한 행만 있는 묶음은 ${NF.format(S.uniqueGroups)}개(${NF.format(S.uniqueRows)}행)입니다.`);
      if (S.personColumns) L.push(`직접식별자로 보이는 열이 ${NF.format(S.personColumns)}개 남아 있습니다.`);
      else L.push("이름·연락처처럼 직접 사람을 가리키는 열은 머리글에서 보이지 않습니다.");
      L.push(`값에서 주민번호·전화·메일 모양이 나온 곳은 ${NF.format(S.valueHits)}곳입니다.`);
      if (r.suggest) {
        const dropNames = r.qi.filter((i) => !r.suggest.keep.includes(i)).map((i) => r.columns[i].name);
        if (r.suggest.achieved && dropNames.length) {
          L.push(`${dropNames.join("·")} 열을 빼면 k=${NF.format(r.suggest.k)}가 되고, 억제할 행은 ${NF.format(r.stats.suppress)}행입니다.`);
        } else {
          L.push("열을 두 개까지 빼도 기준을 넘지 못하므로, 값을 굵게 묶거나 기준에 못 미치는 묶음을 억제해야 합니다.");
        }
      }
      L.push(`판정은 ${r.score.toFixed(1)}점 ${r.grade}이며, 네 축은 직접식별자 ${r.axes.direct}/30 · k-익명성 ${r.axes.k}/35 · 유일·희귀 조합 ${r.axes.rarity}/20 · 자료 품질 ${r.axes.quality}/15입니다.`);
      L.push("이 진단은 이 표 안만 봅니다. 같은 사람이 든 다른 자료와 맞추는 위험, 값 자체의 민감도, 시간이 지나며 사람이 바뀌는 문제는 세지 못합니다. k를 넘겼다고 공개가 끝나지는 않습니다.");
      return L;
    },
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 직접 선택해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 5MB보다 큽니다. 필요한 부분만 잘라 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    sensNone: "고르지 않음",
    allColumns: "전체",
  },
  en: {
    ready: (s) => `${NF.format(s.rows)} rows · ${NF.format(s.columns)} columns · ${NF.format(s.qiCount)} quasi-identifiers · k ${NF.format(s.k)} · unique ${NF.format(s.uniqueGroups)}`,
    empty: "Waiting for a table.",
    noDoc: "No table to check.",
    emptyTable: "A header and at least one row are needed.",
    noRows: "No rows to read.",
    band: {
      ready: "Fit to publish — what remains is matching against outside data",
      partial: "Half hidden — small groups and columns to cut",
      poor: "Visible as it stands — names and unique combinations first",
    },
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 4 axes`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was caught. What remains is for a person to judge the risk of matching against data outside this table.",
    axes: { direct: "Direct identifiers", k: "k-anonymity", rarity: "Unique & rare", quality: "Data quality" },
    chips: { person: "direct", key: "row key", qi: "quasi", other: "other" },
    chipsNote: (n) => `${NF.format(n)} quasi-identifiers`,
    kindAll: { person: "Direct identifier", key: "Record key", qi: "Quasi-identifier", other: "Other" },
    code: {
      direct_column: {
        title: (d) => `${NF.format(d.count)} columns are still direct identifiers`,
        text: (d) => `${(d.names || []).join(", ")} — name, contact and national-ID columns must go first. While they stay, the rest of the verdict does not matter.`,
      },
      key_column: {
        title: (d) => `${NF.format(d.count)} record-key columns`,
        text: (d) => `${(d.names || []).join(", ")} — a case or receipt number points to a person when matched with the institution's register. Renumber or drop it in a public table.`,
      },
      direct_value: {
        title: (d) => `${NF.format(d.count)} identifier patterns inside values`,
        text: (d) => `${(d.kinds || []).join(", ")} — the column name is gone but the value still carries it.`,
      },
      no_qi: {
        title: () => "No quasi-identifier selected",
        text: () => "Counting combinations needs at least one column that narrows a person, such as sex, age or district.",
      },
      k_below: {
        title: (d) => `k=${NF.format(d.k)} — below the target of ${NF.format(d.kTarget)}`,
        text: (d) => `${NF.format(d.small)} of ${NF.format(d.groups)} groups fall short. The people in the smallest group are singled out by that combination alone.`,
      },
      unique_rows: {
        title: (d) => `${NF.format(d.groups)} groups of a single row (${NF.format(d.rows)} rows)`,
        text: () => "That combination appears once in this table. Anyone who knows the table knows who that row is.",
      },
      small_groups: {
        title: (d) => `${NF.format(d.groups)} groups under the target`,
        text: (d) => `Groups of two or more but fewer than ${NF.format(d.kTarget)} rows. Suppress them or merge values to grow them.`,
      },
      high_cardinality: {
        title: (d) => `${NF.format(d.n)} columns cut too finely`,
        text: (d) => `${(d.names || []).join(", ")} — the values are close in number to the rows. That column alone narrows a person.`,
      },
      single_value: {
        title: (d) => `${NF.format(d.n)} columns with a single value`,
        text: (d) => `${(d.names || []).join(", ")} — they split no combination, so there is no reason to keep them as quasi-identifiers.`,
      },
      l_diversity_low: {
        title: (d) => `${NF.format(d.groups)} groups with one sensitive value`,
        text: (d) => `Every group carries a single value of ${d.column}. Even past k, that group's sensitive fact is exposed (l=${NF.format(d.minL)}).`,
      },
      missing_values: {
        title: (d) => `${NF.format(d.cells)} empty cells (${d.share}%)`,
        text: () => "An empty cell is itself a value, and it creates oddly small groups. Fill it or make it one 'unknown'.",
      },
      duplicate_rows: {
        title: (d) => `${NF.format(d.n)} identical rows`,
        text: () => "One person may be in twice, or the input overlapped. Removing it changes group sizes, so find the cause first.",
      },
    },
    fixLost: (v) => `−${v.toFixed(1)} pts`,
    fixEmpty: "No points lost. What remains is for a person to judge the risk of matching against outside data.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      direct: "Remove name, contact and national-ID columns, and the numbers and mails left in values. With this axis at zero, the other scores mean nothing.",
      k: "Suppress groups under the target, or coarsen values (age by decade, region by province) to grow them.",
      rarity: "Remove single-row groups first. When the combination appears once, a person is identified without any outside data.",
      quality: "Clean empty cells and duplicate rows first, and drop single-value columns from the quasi-identifiers.",
    },
    advice: {
      ok: (names, k, sup) => `Drop ${names} and k becomes ${NF.format(k)}, past the target. Rows to suppress then: ${NF.format(sup)}.`,
      none: (k) => `Even dropping two columns leaves k at ${NF.format(k)}. Coarsen the values further, or suppress the groups under the target.`,
      noqi: "Choose quasi-identifiers and this will compute which columns to drop.",
      current: (k) => `The current combination has k=${NF.format(k)}.`,
    },
    hist: { bins: ["1 row", "2 rows", "3–4", "5–9", "10+"], note: (n) => `${NF.format(n)} groups`, cols: (n) => `${NF.format(n)} columns` },
    risk: { note: (n) => `${NF.format(n)} groups`, empty: "No groups.", more: (n) => `+${n} groups` },
    chip: { ok: "meets k", short: "under k", unique: "single row" },
    report: (r) => {
      const L = [];
      const S = r.stats;
      const qiNames = r.qi.map((i) => r.columns[i].name).join(", ");
      L.push(`${NF.format(S.rows)} rows across ${NF.format(S.columns)} columns were read; ${NF.format(S.qiCount)} quasi-identifiers (${qiNames}) form ${NF.format(S.groups)} groups. The target k is ${NF.format(S.kTarget)}.`);
      L.push(`The smallest group holds ${NF.format(S.k)} rows, and ${NF.format(S.recordsInSmall)} rows sit in ${NF.format(S.smallGroups)} groups below the target.`);
      L.push(`${NF.format(S.uniqueGroups)} groups hold a single row (${NF.format(S.uniqueRows)} rows).`);
      if (S.personColumns) L.push(`${NF.format(S.personColumns)} columns look like direct identifiers.`);
      else L.push("No column in the header points directly at a person.");
      L.push(`Identifier patterns (resident number, phone, email) appear in ${NF.format(S.valueHits)} places.`);
      if (r.suggest) {
        const dropNames = r.qi.filter((i) => !r.suggest.keep.includes(i)).map((i) => r.columns[i].name);
        if (r.suggest.achieved && dropNames.length) {
          L.push(`Dropping ${dropNames.join(", ")} gives k=${NF.format(r.suggest.k)}; rows to suppress then: ${NF.format(r.stats.suppress)}.`);
        } else {
          L.push("Dropping up to two columns still misses the target, so either coarsen the values or suppress the groups under the target.");
        }
      }
      L.push(`The verdict is ${r.score.toFixed(1)} ${r.grade}: direct identifiers ${r.axes.direct}/30, k-anonymity ${r.axes.k}/35, unique and rare ${r.axes.rarity}/20, data quality ${r.axes.quality}/15.`);
      L.push("This check sees only this table. It cannot see the risk of matching against other data about the same people, how sensitive the values themselves are, or how people change over time. Passing k does not end the decision to publish.");
      return L;
    },
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 5 MB. Paste only the part you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    sensNone: "Not selected",
    allColumns: "All",
  },
};

const t = T[EN ? "en" : "ko"];
const sevCount = (r, sev) => r.findings.filter((f) => f.severity === sev).length;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "\u2014";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low"]) $(id).textContent = "0";
  for (const id of ["#axis-bars", "#findings", "#hist-chart", "#cols-chart", "#fix-cards", "#fix-list", "#report-body", "#advice"]) $(id).innerHTML = "";
  $("#group-table tbody").innerHTML = "";
  for (const id of ["#k-groups", "#k-unique", "#k-suppress", "#k-rows"]) $(id).textContent = "0";
  $("#k-k").textContent = "\u2014";
  for (const id of ["#hist-note", "#cols-note", "#risk-note", "#advice-note"]) $(id).textContent = "\u2014";
}

function buildChips() {
  const box = $("#cols-box");
  box.innerHTML = "";
  if (!parsed || parsed.ok === false) return;
  const cols = columnsOf(parsed);
  const head = document.createElement("p");
  head.className = "colchips__head";
  head.textContent = t.chipsNote(qiSet.size);
  box.appendChild(head);
  cols.forEach((c) => {
    const label = document.createElement("label");
    label.className = "colchip";
    label.dataset.kind = c.kind;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.className = "colchip__cb";
    cb.checked = qiSet.has(c.index);
    cb.addEventListener("change", () => {
      if (cb.checked) qiSet.add(c.index);
      else qiSet.delete(c.index);
      run(false);
    });
    const boxEl = document.createElement("span");
    boxEl.className = "colchip__box";
    boxEl.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.className = "colchip__name";
    name.textContent = c.name;
    const meta = document.createElement("span");
    meta.className = "colchip__meta";
    meta.textContent = `${t.chips[c.kind]} · ${NF.format(c.distinct)}`;
    label.append(cb, boxEl, name, meta);
    box.appendChild(label);
  });
}

function buildSensitive(cols, remember) {
  const sel = $("#sens-select");
  sel.innerHTML = "";
  const none = document.createElement("option");
  none.value = "-1";
  none.textContent = t.sensNone;
  sel.appendChild(none);
  cols.forEach((c) => {
    const o = document.createElement("option");
    o.value = String(c.index);
    o.textContent = c.name;
    sel.appendChild(o);
  });
  const pick = cols.find((c) => c.name === remember);
  sensitive = pick ? pick.index : -1;
  sel.value = String(sensitive);
}

function run(reparse = true, resetQi = false) {
  if (reparse) {
    const remember = new Map();
    if (!resetQi && parsed && parsed.ok) {
      const oldCols = columnsOf(parsed);
      oldCols.forEach((c) => remember.set(c.name, qiSet.has(c.index)));
    }
    parsed = parseTable($("#doc-text").value);
    if (!parsed.ok) {
      state = null;
      $("#input-status").textContent = parsed.error === "empty" ? t.emptyTable : t.noRows;
      renderEmpty();
      $("#cols-box").innerHTML = "";
      return;
    }
    const cols = columnsOf(parsed);
    const auto = autoQi(cols);
    qiSet = new Set(auto.filter((i) => (remember.size ? remember.get(cols[i].name) !== false : true)));
    const sensName = $("#sens-select").selectedOptions[0] ? $("#sens-select").selectedOptions[0].textContent : "";
    buildSensitive(cols, sensName);
    buildChips();
  } else {
    const cols = columnsOf(parsed);
    buildChips();
  }
  state = analyze(parsed, { qi: [...qiSet], sensitive, kTarget: Number($("#k-select").value) || 5 });
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    renderEmpty();
    return;
  }
  $("#input-status").textContent = t.ready(r.stats);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#score-note").textContent = t.scoreNote(r.stats.ruleDate);
  const passed = AXES.filter((a) => r.axes[a.key] >= a.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(passed);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(sevCount(r, "high"));
  $("#c-med").textContent = String(sevCount(r, "med"));
  $("#c-low").textContent = String(sevCount(r, "low"));
  $("#k-k").textContent = r.stats.qiCount ? NF.format(r.stats.k) : "\u2014";
  $("#k-groups").textContent = NF.format(r.stats.groups);
  $("#k-unique").textContent = NF.format(r.stats.uniqueGroups);
  $("#k-suppress").textContent = NF.format(r.stats.recordsInSmall);
  $("#k-rows").textContent = NF.format(r.stats.rows);

  renderAxes(r);
  renderFindings(r);
  renderHist(r);
  renderColumns(r);
  renderGroups(r);
  renderAdvice(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const a of AXES) {
    const v = r.axes[a.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= a.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = t.axes[a.key];
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / a.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${a.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = c.title(f.data);
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `line ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}행` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = c.text(f.data);
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function barRow(name, value, max, met) {
  const row = document.createElement("div");
  row.className = "tb-bar";
  row.dataset.met = met ? "1" : "0";
  const n = document.createElement("span");
  n.className = "tb-bar__name";
  n.textContent = name;
  const track = document.createElement("span");
  track.className = "tb-bar__track";
  const fill = document.createElement("i");
  const ratio = value > 0 ? Math.max(0.02, Math.min(1, value / max)) : 0;
  fill.style.transform = `scaleX(${ratio})`;
  track.appendChild(fill);
  const v = document.createElement("span");
  v.className = "tb-bar__val";
  v.textContent = NF.format(value);
  row.append(n, track, v);
  return row;
}

function renderHist(r) {
  const box = $("#hist-chart");
  box.innerHTML = "";
  const bins = [0, 0, 0, 0, 0];
  for (const g of r.groups) {
    if (g.size === 1) bins[0] += 1;
    else if (g.size === 2) bins[1] += 1;
    else if (g.size <= 4) bins[2] += 1;
    else if (g.size <= 9) bins[3] += 1;
    else bins[4] += 1;
  }
  const max = Math.max(...bins, 1);
  bins.forEach((v, i) => {
    const met = i >= 2 && (i > 2 || r.stats.kTarget <= 4);
    box.appendChild(barRow(t.hist.bins[i], v, max, met));
  });
  $("#hist-note").textContent = t.hist.note(r.groups.length);
}

function renderColumns(r) {
  const box = $("#cols-chart");
  box.innerHTML = "";
  const cols = r.qi.map((i) => r.columns[i]);
  if (!cols.length) return;
  const max = Math.max(...cols.map((c) => c.distinct), 1);
  cols.forEach((c) => {
    box.appendChild(barRow(c.name, c.distinct, max, c.distinct <= r.stats.rows * 0.5));
  });
  $("#cols-note").textContent = t.hist.cols(cols.length);
}

function renderGroups(r) {
  const tb = $("#group-table tbody");
  tb.innerHTML = "";
  if (!r.groups.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 4;
    td.textContent = t.risk.empty;
    tr.appendChild(td);
    tb.appendChild(tr);
    $("#risk-note").textContent = t.risk.note(0);
    return;
  }
  const shown = r.groups.slice(0, 15);
  shown.forEach((g, i) => {
    const tr = document.createElement("tr");
    const idx = document.createElement("td");
    idx.className = "num";
    idx.textContent = String(i + 1);
    const size = document.createElement("td");
    size.className = "num";
    size.textContent = NF.format(g.size);
    const rows = document.createElement("td");
    rows.className = "ids";
    rows.textContent = g.rows.slice(0, 8).join(", ") + (g.rows.length > 8 ? ` ${t.risk.more(g.rows.length - 8)}` : "");
    const st = document.createElement("td");
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.dataset.state = g.size === 1 ? "fail" : g.size < r.stats.kTarget ? "warn" : "pass";
    chip.textContent = g.size === 1 ? t.chip.unique : g.size < r.stats.kTarget ? t.chip.short : t.chip.ok;
    st.appendChild(chip);
    tr.append(idx, size, rows, st);
    tb.appendChild(tr);
  });
  $("#risk-note").textContent = t.risk.note(r.groups.length);
}

function renderAdvice(r) {
  const box = $("#advice");
  box.innerHTML = "";
  const p = document.createElement("p");
  p.style.margin = "0";
  if (!r.qi.length) {
    p.textContent = t.advice.noqi;
  } else if (!r.suggest) {
    p.textContent = t.advice.current(r.stats.k);
  } else {
    const dropNames = r.qi.filter((i) => !r.suggest.keep.includes(i)).map((i) => r.columns[i].name);
    if (r.suggest.achieved && dropNames.length) {
      p.textContent = t.advice.ok(dropNames.join(EN ? ", " : "·"), r.suggest.k, r.stats.suppress);
    } else {
      p.textContent = t.advice.none(r.suggest.k);
    }
  }
  box.appendChild(p);
  $("#advice-note").textContent = t.risk.note(r.groups.length);
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((a) => ({ a, lost: Math.round((a.max - r.axes[a.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ a, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = t.axes[a.key];
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[a.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.textContent = `${c.title(f.data)} — ${c.text(f.data)}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function reportLines(r) {
  return t.report(r);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of reportLines(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run(true, true);
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", () => run(true));
  $("#k-select").addEventListener("change", () => run(false));
  $("#sens-select").addEventListener("change", () => {
    sensitive = Number($("#sens-select").value);
    run(false);
  });
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    parsed = null;
    qiSet = new Set();
    state = null;
    $("#cols-box").innerHTML = "";
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-busy").addEventListener("click", () => useSample("busy"));
  $("#sample-busy-2").addEventListener("click", () => useSample("busy"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run(true, true);
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $("#copy-report").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    copyText(reportLines(state).map((l, i) => `${i + 1}. ${l}`).join("\n"), $("#report-status"));
  });
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Re-identification check" : "재식별 위험 진단"}\n\n` + reportLines(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("anoncheck-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  const csv = () => {
    if (!state || state.ok === false) return;
    download("anoncheck-groups.csv", toCsv(state), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
    $("#group-status").textContent = t.savedCsv;
  };
  $("#export-csv").addEventListener("click", csv);
  $("#export-csv-2").addEventListener("click", csv);
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("busy", false);
