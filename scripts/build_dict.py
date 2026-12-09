#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Anoncheck 영문 사전을 만든다(키 = 화면에 보이는 한국어 그대로).

  python3 scripts/build_dict.py     → data/i18n-ko-en.json
"""
from __future__ import annotations

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]

DICT = {
    "__title_en": "Anoncheck — who is still visible in this data",
    "__meta": {
        "og:locale": "en_US",
        "og:title": "Who is still visible in this data",
        "og:description": "Paste a de-identified table and Anoncheck counts leftover direct identifiers, the k-anonymity of the quasi-identifier combinations, single-row groups and the rows to suppress — with the columns to drop. Nothing is sent.",
        "twitter:title": "Anoncheck — who is still visible in this data",
        "twitter:description": "k-anonymity, unique combinations and rows to suppress on one screen. In the browser only.",
        "description": "Check a de-identified table for leftover direct identifiers, the k-anonymity of quasi-identifier combinations, single-row groups and the rows that must be suppressed, and see which columns to drop. The table never leaves the browser.",
    },
    "__css": "",
    # ── 머리말 · 내비 ─────────────────────────────────────────────
    "Anoncheck 홈": "Anoncheck home",
    "재식별 위험 판정": "Re-identification check",
    "주요 섹션": "Main sections",
    "자료": "Data",
    "판정": "Verdict",
    "묶음": "Groups",
    "위험 조합": "Risky groups",
    "할 일": "To do",
    "보고서": "Report",
    "규칙": "Rules",
    "자료 넣기로 바로 가기": "Skip to the data input",
    # ── 히어로 ───────────────────────────────────────────────────
    "이 자료에서": "Who is still",
    "누가 드러나는가": "visible in this data",
    "가명처리한 표를 그대로 넣으면 이름·주민번호 같은 직접식별자가 남았는지, 준식별자(성별·연령·지역·직업)를 묶었을 때 같은 묶음이 몇 건씩 남는지 셉니다. k에 못 미치는 묶음과 그 행 번호, 어떤 열을 빼면 기준을 넘는지, 몇 행을 억제해야 하는지까지 한 화면에서 보여 줍니다. 붙여넣은 자료는 저장되지도 전송되지도 않습니다.": "Paste a de-identified table as it is: Anoncheck checks whether direct identifiers such as names or national-ID numbers are still there, and counts how many rows share each combination of quasi-identifiers (sex, age, district, occupation). Groups below k, their row numbers, which column to drop to pass the target, and how many rows to suppress all appear on one screen. The data is neither stored nor sent.",
    "바로 진단하기": "Try the sample",
    "내 자료 넣기": "Try my own table",
    "판정 규칙": "Verdict rules",
    "기본 기준": "default target",
    "표본 묶음": "sample groups",
    "표본 억제 행": "sample rows to cut",
    "전송": "sent",
    "진단 · 한빛복지관 상담 48건": "Check · Hanbit Welfare Centre, 48 cases",
    "48행 · 8열": "48 rows · 8 columns",
    "유일 조합 48 / 48행": "48 of 48 rows unique",
    "직접식별자": "Direct identifiers",
    "k-익명성": "k-anonymity",
    "유일·희귀": "Unique & rare",
    "품질": "Quality",
    "열": "Column",
    "값": "Values",
    "성격": "Kind",
    "성명": "Name",
    "직접": "direct",
    "연령": "Age",
    "준식별": "quasi",
    "거주지": "District",
    "이름": "Names",
    "1열": "1 column",
    "억제": "Suppress",
    "48행": "48 rows",
    # ── 01 자료 ──────────────────────────────────────────────────
    "01 — 자료": "01 — Data",
    "가명처리한 표를 머리글까지 그대로 넣으세요": "Paste the de-identified table with its header",
    "쉼표·탭을 모두 받고, 엑셀에서 복사한 표를 붙여넣어도 됩니다. 머리글 이름으로 직접식별자와 준식별자를 가려내며, 아래 칩에서 직접 고칠 수 있습니다. 자료는 브라우저 안에서만 읽습니다.": "Commas and tabs both work, and a table copied from a spreadsheet pastes as is. The header names separate direct identifiers from quasi-identifiers, and the chips below let you correct that. The table is read in the browser only.",
    "자료 표": "Data table",
    "표 파일 고르기": "Choose a table file",
    "표본 — 그대로 두면 드러나는 표": "Sample — a table that shows people",
    "표본 — 충분히 묶은 표": "Sample — a table safely grouped",
    "진단하기": "Check",
    "비우기": "Clear",
    "가명처리한 자료 표": "De-identified data table",
    "k 기준": "k target",
    "민감한 열(l-다양성)": "Sensitive column (l-diversity)",
    "고르지 않음": "Not selected",
    "머리글 예 — 사례번호, 성별, 연령, 거주지, 직업, 장애유형. 준식별자로 쓸 열을 눌러 켜고 끄면 판정이 바로 다시 계산됩니다.": "Header example — case no., sex, age, district, occupation, disability. Turn a column on or off as a quasi-identifier and the verdict recomputes at once.",
    # ── 02 판정 ──────────────────────────────────────────────────
    "02 — 판정": "02 — Verdict",
    "이대로 공개해도 되는 자료인가": "Is this table fit to publish",
    "점수는 네 축의 합입니다. 점수와 별도로, 이 진단으로 알 수 없는 것(이 표 밖의 자료와 맞추는 위험, 값 자체의 민감도)을 늘 함께 적습니다.": "The score is the sum of four axes. Apart from the score, the page always says what this check cannot know — the risk of matching against data outside this table, and how sensitive the values themselves are.",
    "판정 점수": "Verdict score",
    "높음": "High",
    "보통": "Medium",
    "낮음": "Low",
    "네 축": "Four axes",
    "발견한 것": "What was found",
    "전체": "All",
    # ── 03 묶음 ──────────────────────────────────────────────────
    "03 — 묶음": "03 — Groups",
    "같은 조합이 몇 건씩 남았나": "How many rows share each combination",
    "준식별자를 모두 같은 값으로 가진 행을 한 묶음으로 셉니다. 묶음이 1행이면 그 사람은 표 안에서 혼자이고, 5행이면 다섯 사람 사이에 숨습니다. 막대는 묶음 크기별 묶음 수입니다.": "Rows sharing every quasi-identifier value form one group. A group of one row leaves that person alone in the table; five rows hide them among five. The bars count groups by size.",
    "가장 작은 묶음 k": "Smallest group k",
    "묶음 수": "Groups",
    "유일 조합": "Unique combinations",
    "기준 미달 행": "Rows under target",
    "행": "Rows",
    "묶음 크기 분포": "Group sizes",
    "기준 충족": "meets k",
    "기준 미달": "under k",
    "열별 값의 수": "Values per column",
    "값의 수가 행 수에 가까운 열일수록 그 열 하나로도 사람이 좁혀집니다.": "The closer a column's value count is to the row count, the more that one column narrows a person.",
    # ── 04 위험 조합 ─────────────────────────────────────────────
    "04 — 위험 조합": "04 — Risky groups",
    "먼저 지울 묶음": "The groups to remove first",
    "작은 묶음부터 세웁니다. 묶음의 값을 그대로 옮기지 않고 행 번호만 적습니다 — 이 화면은 위험을 지적하는 자리이고, 값을 다시 펼쳐 놓는 자리가 아닙니다.": "The smallest groups come first. The values are not copied out; only row numbers are listed — this screen points at risk, it does not spread the values again.",
    "작은 묶음": "Small groups",
    "크기": "Size",
    "행 번호": "Rows",
    "묶음 CSV": "Groups CSV",
    "줄일 열 제안": "Columns to drop",
    # ── 05 할 일 ─────────────────────────────────────────────────
    "05 — 할 일": "05 — To do",
    "이번 주에 고칠 세 가지": "Three things to fix this week",
    "점수를 가장 많이 잃은 축부터 정합니다. 열을 빼는 것은 정보를 줄이는 일이므로, 무엇을 잃는지 함께 적습니다.": "They start from the axis that lost the most. Dropping a column loses information, so what is lost is written beside it.",
    "확인 목록": "Checklist",
    # ── 06 보고서 ────────────────────────────────────────────────
    "06 — 보고서": "06 — Report",
    "숫자에 조건을 붙여": "Put the conditions next to the numbers",
    "문장마다 그 숫자가 나온 조건(행 수, 고른 준식별자, k 기준)을 함께 적습니다. 이 보고서는 공개 심의를 대신하지 않고, 심의에 올릴 근거만 남깁니다.": "Every sentence carries the conditions that produced the number — row count, chosen quasi-identifiers, k target. This report does not replace a disclosure review; it leaves the evidence to bring to one.",
    "문장 복사": "Copy sentences",
    "Markdown 저장": "Save Markdown",
    "CSV 저장": "Save CSV",
    "인쇄 · PDF": "Print · PDF",
    # ── 07 규칙 ──────────────────────────────────────────────────
    "07 — 규칙": "07 — Rules",
    "무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
    "k-익명성은 묶음의 최솟값이다": "k-anonymity is the smallest group",
    "준식별자를 모두 같은 값으로 가진 행을 한 묶음으로 보고, 가장 작은 묶음의 크기를 k라 합니다. k가 1이면 누군가는 표 안에서 혼자이고, k가 5면 같은 조합이 다섯 행 있어 그중 누구인지 가려집니다. 기준 k는 기관·자료에 따라 다르므로 3·5·10 중에서 고릅니다.": "Rows sharing every quasi-identifier value form one group, and the smallest group's size is k. With k=1 someone stands alone in the table; with k=5 the same combination appears in five rows and hides which one. Institutions set the target differently, so this tool offers 3, 5 and 10.",
    "억제와 열 빼기는 다르다": "Suppressing and dropping are different",
    "기준에 못 미치는 묶음의 행을 지우면 k는 올라가지만 그만큼 자료가 줄어듭니다. 열을 빼면 모든 행이 남지만 그 열의 정보가 사라집니다. 이 도구는 둘 다 계산해 보여 주고, 어느 쪽을 택할지는 자료의 쓰임을 아는 사람이 정합니다.": "Deleting the rows of groups under the target raises k but shrinks the data. Dropping a column keeps every row but loses that column's information. This tool computes both and leaves the choice to someone who knows what the data is for.",
    "자료는 남지 않는다": "The data does not stay",
    "붙여넣은 표는 브라우저 안에서만 읽고, 진단이 끝나면 아무것도 저장하지 않습니다. 내려받는 보고서·CSV에는 값이 아니라 묶음 크기와 행 번호만 담깁니다. 표본은 모두 가상 기관의 가상 사례입니다.": "A pasted table is read in the browser only, and nothing is kept once the check ends. The report and CSV carry group sizes and row numbers, not the values. Every sample is an invented case from an invented institution.",
    "이 진단은 이 표 안만 봅니다. 같은 사람이 든 다른 자료(주민등록, 복지 대장, SNS)와 맞추는 위험, 값 자체가 민감한 정도, 시간이 지나 사람이 바뀌는 문제는 세지 못합니다. k를 넘겼다고 공개가 끝나는 것이 아니며, 공개 심의와 기관의 가명처리 기준을 대신하지 않습니다.": "This check sees only this table. It cannot count the risk of matching against other data about the same people (registers, welfare ledgers, social media), how sensitive the values are in themselves, or how people change over time. Passing k does not end the decision to publish, and it does not replace a disclosure review or the institution's own de-identification standard.",
    # ── 바닥글 ───────────────────────────────────────────────────
    "가명처리한 표에서 직접식별자 잔존과 준식별자 조합의 k-익명성, 유일 조합과 억제할 행을 세어 공개 가능성을 판정하는 정적 페이지입니다. 자료를 저장하거나 어디로 보내지 않습니다.": "A static page that counts leftover direct identifiers, the k-anonymity of quasi-identifier combinations, unique combinations and the rows to suppress, and turns them into a publication verdict. It neither stores nor sends the data.",
    "바닥글 링크": "Footer links",
    "GitHub 저장소": "GitHub repository",
    "사용 안내": "User guide",
    "MIT 라이선스": "MIT licence",
    "만든 사람": "Made by",
    "© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
    "버전": "Version",
    "· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
    "이 도구는 브라우저에서 묶음을 셉니다. JavaScript를 켜 주세요.": "This tool counts groups in your browser. Please turn on JavaScript.",
    # ── 속성 ─────────────────────────────────────────────────────
    "재식별 위험 진단 요약": "Re-identification check summary",
    "심각도 필터": "Filter by severity",
}


def main() -> None:
    (ROOT / "data" / "i18n-ko-en.json").write_text(
        json.dumps(DICT, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    keys = [k for k in DICT if not k.startswith("__")]
    print(f"{len(keys)} keys written")


if __name__ == "__main__":
    main()
