/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 자료": "01 — Data",
"02 — 판정": "02 — Verdict",
"03 — 묶음": "03 — Groups",
"04 — 위험 조합": "04 — Risky groups",
"05 — 할 일": "05 — To do",
"06 — 보고서": "06 — Report",
"07 — 규칙": "07 — Rules",
"1열": "1 column",
"48행": "48 rows",
"48행 · 8열": "48 rows · 8 columns",
"Anoncheck 홈": "Anoncheck home",
"CSV 저장": "Save CSV",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"k 기준": "k target",
"k-익명성": "k-anonymity",
"k-익명성은 묶음의 최솟값이다": "k-anonymity is the smallest group",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
"· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
"가명처리한 자료 표": "De-identified data table",
"가명처리한 표를 그대로 넣으면 이름·주민번호 같은 직접식별자가 남았는지, 준식별자(성별·연령·지역·직업)를 묶었을 때 같은 묶음이 몇 건씩 남는지 셉니다. k에 못 미치는 묶음과 그 행 번호, 어떤 열을 빼면 기준을 넘는지, 몇 행을 억제해야 하는지까지 한 화면에서 보여 줍니다. 붙여넣은 자료는 저장되지도 전송되지도 않습니다.": "Paste a de-identified table as it is: Anoncheck checks whether direct identifiers such as names or national-ID numbers are still there, and counts how many rows share each combination of quasi-identifiers (sex, age, district, occupation). Groups below k, their row numbers, which column to drop to pass the target, and how many rows to suppress all appear on one screen. The data is neither stored nor sent.",
"가명처리한 표를 머리글까지 그대로 넣으세요": "Paste the de-identified table with its header",
"가명처리한 표에서 직접식별자 잔존과 준식별자 조합의 k-익명성, 유일 조합과 억제할 행을 세어 공개 가능성을 판정하는 정적 페이지입니다. 자료를 저장하거나 어디로 보내지 않습니다.": "A static page that counts leftover direct identifiers, the k-anonymity of quasi-identifier combinations, unique combinations and the rows to suppress, and turns them into a publication verdict. It neither stores nor sends the data.",
"가장 작은 묶음 k": "Smallest group k",
"값": "Values",
"값의 수가 행 수에 가까운 열일수록 그 열 하나로도 사람이 좁혀집니다.": "The closer a column's value count is to the row count, the more that one column narrows a person.",
"같은 조합이 몇 건씩 남았나": "How many rows share each combination",
"거주지": "District",
"고르지 않음": "Not selected",
"규칙": "Rules",
"기본 기준": "default target",
"기준 미달": "under k",
"기준 미달 행": "Rows under target",
"기준 충족": "meets k",
"기준에 못 미치는 묶음의 행을 지우면 k는 올라가지만 그만큼 자료가 줄어듭니다. 열을 빼면 모든 행이 남지만 그 열의 정보가 사라집니다. 이 도구는 둘 다 계산해 보여 주고, 어느 쪽을 택할지는 자료의 쓰임을 아는 사람이 정합니다.": "Deleting the rows of groups under the target raises k but shrinks the data. Dropping a column keeps every row but loses that column's information. This tool computes both and leaves the choice to someone who knows what the data is for.",
"낮음": "Low",
"내 자료 넣기": "Try my own table",
"네 축": "Four axes",
"높음": "High",
"누가 드러나는가": "visible in this data",
"만든 사람": "Made by",
"머리글 예 — 사례번호, 성별, 연령, 거주지, 직업, 장애유형. 준식별자로 쓸 열을 눌러 켜고 끄면 판정이 바로 다시 계산됩니다.": "Header example — case no., sex, age, district, occupation, disability. Turn a column on or off as a quasi-identifier and the verdict recomputes at once.",
"먼저 지울 묶음": "The groups to remove first",
"무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
"묶음": "Groups",
"묶음 CSV": "Groups CSV",
"묶음 수": "Groups",
"묶음 크기 분포": "Group sizes",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(행 수, 고른 준식별자, k 기준)을 함께 적습니다. 이 보고서는 공개 심의를 대신하지 않고, 심의에 올릴 근거만 남깁니다.": "Every sentence carries the conditions that produced the number — row count, chosen quasi-identifiers, k target. This report does not replace a disclosure review; it leaves the evidence to bring to one.",
"민감한 열(l-다양성)": "Sensitive column (l-diversity)",
"바닥글 링크": "Footer links",
"바로 진단하기": "Try the sample",
"발견한 것": "What was found",
"버전": "Version",
"보고서": "Report",
"보통": "Medium",
"붙여넣은 표는 브라우저 안에서만 읽고, 진단이 끝나면 아무것도 저장하지 않습니다. 내려받는 보고서·CSV에는 값이 아니라 묶음 크기와 행 번호만 담깁니다. 표본은 모두 가상 기관의 가상 사례입니다.": "A pasted table is read in the browser only, and nothing is kept once the check ends. The report and CSV carry group sizes and row numbers, not the values. Every sample is an invented case from an invented institution.",
"비우기": "Clear",
"사용 안내": "User guide",
"성격": "Kind",
"성명": "Name",
"숫자에 조건을 붙여": "Put the conditions next to the numbers",
"쉼표·탭을 모두 받고, 엑셀에서 복사한 표를 붙여넣어도 됩니다. 머리글 이름으로 직접식별자와 준식별자를 가려내며, 아래 칩에서 직접 고칠 수 있습니다. 자료는 브라우저 안에서만 읽습니다.": "Commas and tabs both work, and a table copied from a spreadsheet pastes as is. The header names separate direct identifiers from quasi-identifiers, and the chips below let you correct that. The table is read in the browser only.",
"심각도 필터": "Filter by severity",
"억제": "Suppress",
"억제와 열 빼기는 다르다": "Suppressing and dropping are different",
"연령": "Age",
"열": "Column",
"열별 값의 수": "Values per column",
"위험 조합": "Risky groups",
"유일 조합": "Unique combinations",
"유일 조합 48 / 48행": "48 of 48 rows unique",
"유일·희귀": "Unique & rare",
"이 도구는 브라우저에서 묶음을 셉니다. JavaScript를 켜 주세요.": "This tool counts groups in your browser. Please turn on JavaScript.",
"이 자료에서": "Who is still",
"이 진단은 이 표 안만 봅니다. 같은 사람이 든 다른 자료(주민등록, 복지 대장, SNS)와 맞추는 위험, 값 자체가 민감한 정도, 시간이 지나 사람이 바뀌는 문제는 세지 못합니다. k를 넘겼다고 공개가 끝나는 것이 아니며, 공개 심의와 기관의 가명처리 기준을 대신하지 않습니다.": "This check sees only this table. It cannot count the risk of matching against other data about the same people (registers, welfare ledgers, social media), how sensitive the values are in themselves, or how people change over time. Passing k does not end the decision to publish, and it does not replace a disclosure review or the institution's own de-identification standard.",
"이대로 공개해도 되는 자료인가": "Is this table fit to publish",
"이름": "Names",
"이번 주에 고칠 세 가지": "Three things to fix this week",
"인쇄 · PDF": "Print · PDF",
"자료": "Data",
"자료 넣기로 바로 가기": "Skip to the data input",
"자료 표": "Data table",
"자료는 남지 않는다": "The data does not stay",
"작은 묶음": "Small groups",
"작은 묶음부터 세웁니다. 묶음의 값을 그대로 옮기지 않고 행 번호만 적습니다 — 이 화면은 위험을 지적하는 자리이고, 값을 다시 펼쳐 놓는 자리가 아닙니다.": "The smallest groups come first. The values are not copied out; only row numbers are listed — this screen points at risk, it does not spread the values again.",
"재식별 위험 진단 요약": "Re-identification check summary",
"재식별 위험 판정": "Re-identification check",
"전송": "sent",
"전체": "All",
"점수는 네 축의 합입니다. 점수와 별도로, 이 진단으로 알 수 없는 것(이 표 밖의 자료와 맞추는 위험, 값 자체의 민감도)을 늘 함께 적습니다.": "The score is the sum of four axes. Apart from the score, the page always says what this check cannot know — the risk of matching against data outside this table, and how sensitive the values themselves are.",
"점수를 가장 많이 잃은 축부터 정합니다. 열을 빼는 것은 정보를 줄이는 일이므로, 무엇을 잃는지 함께 적습니다.": "They start from the axis that lost the most. Dropping a column loses information, so what is lost is written beside it.",
"주요 섹션": "Main sections",
"준식별": "quasi",
"준식별자를 모두 같은 값으로 가진 행을 한 묶음으로 보고, 가장 작은 묶음의 크기를 k라 합니다. k가 1이면 누군가는 표 안에서 혼자이고, k가 5면 같은 조합이 다섯 행 있어 그중 누구인지 가려집니다. 기준 k는 기관·자료에 따라 다르므로 3·5·10 중에서 고릅니다.": "Rows sharing every quasi-identifier value form one group, and the smallest group's size is k. With k=1 someone stands alone in the table; with k=5 the same combination appears in five rows and hides which one. Institutions set the target differently, so this tool offers 3, 5 and 10.",
"준식별자를 모두 같은 값으로 가진 행을 한 묶음으로 셉니다. 묶음이 1행이면 그 사람은 표 안에서 혼자이고, 5행이면 다섯 사람 사이에 숨습니다. 막대는 묶음 크기별 묶음 수입니다.": "Rows sharing every quasi-identifier value form one group. A group of one row leaves that person alone in the table; five rows hide them among five. The bars count groups by size.",
"줄일 열 제안": "Columns to drop",
"직접": "direct",
"직접식별자": "Direct identifiers",
"진단 · 한빛복지관 상담 48건": "Check · Hanbit Welfare Centre, 48 cases",
"진단하기": "Check",
"크기": "Size",
"판정": "Verdict",
"판정 규칙": "Verdict rules",
"판정 점수": "Verdict score",
"표 파일 고르기": "Choose a table file",
"표본 — 그대로 두면 드러나는 표": "Sample — a table that shows people",
"표본 — 충분히 묶은 표": "Sample — a table safely grouped",
"표본 묶음": "sample groups",
"표본 억제 행": "sample rows to cut",
"품질": "Quality",
"할 일": "To do",
"행": "Rows",
"행 번호": "Rows",
"확인 목록": "Checklist"
};
  var RULES = [];
  var TITLE_EN = "Anoncheck — who is still visible in this data";
  var META_EN = {"og:locale": "en_US", "og:title": "Who is still visible in this data", "og:description": "Paste a de-identified table and Anoncheck counts leftover direct identifiers, the k-anonymity of the quasi-identifier combinations, single-row groups and the rows to suppress — with the columns to drop. Nothing is sent.", "twitter:title": "Anoncheck — who is still visible in this data", "twitter:description": "k-anonymity, unique combinations and rows to suppress on one screen. In the browser only.", "description": "Check a de-identified table for leftover direct identifiers, the k-anonymity of quasi-identifier combinations, single-row groups and the rows that must be suppressed, and see which columns to drop. The table never leaves the browser."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
