#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 표본 → 점수 → 칩 → k 기준 → 민감 열 → 열 끄기 → 내보내기 → 영문판 → 모바일.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(ROOT / "scripts"))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = sb.launch(p, attempts=5, retry_wait=(0.5, 1.0, 2.0, 3.0))
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        sb.goto(page, url, attempts=4)
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        check("응답 200", page.title().startswith("Anoncheck"), page.title())
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 자동 진단 — 입력 상태", "k 1" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("표본 점수 33.0", abs(float(page.inner_text("#score")) - 33.0) < 0.05, page.inner_text("#score"))
        check("등급 F", page.inner_text("#grade") == "F", page.inner_text("#grade"))
        check("발견 5건", page.locator("#findings li").count() == 5, str(page.locator("#findings li").count()))
        check("높음 3건", page.inner_text("#c-high") == "3", page.inner_text("#c-high"))
        check("보통 1건", page.inner_text("#c-med") == "1", page.inner_text("#c-med"))
        check("낮음 1건", page.inner_text("#c-low") == "1", page.inner_text("#c-low"))
        check("열 칩 8개", page.locator(".colchip").count() == 8, str(page.locator(".colchip").count()))
        check("준식별자 6개 켜짐", page.locator(".colchip input:checked").count() == 6, str(page.locator(".colchip input:checked").count()))
        check("k=1", page.inner_text("#k-k") == "1", page.inner_text("#k-k"))
        check("묶음 48", page.inner_text("#k-groups") == "48", page.inner_text("#k-groups"))
        check("유일 조합 48", page.inner_text("#k-unique") == "48", page.inner_text("#k-unique"))
        check("억제 행 48", page.inner_text("#k-suppress") == "48", page.inner_text("#k-suppress"))
        check("묶음 크기 막대 5개", page.locator("#hist-chart .tb-bar").count() == 5, str(page.locator("#hist-chart .tb-bar").count()))
        check("열별 막대 6개", page.locator("#cols-chart .tb-bar").count() == 6, str(page.locator("#cols-chart .tb-bar").count()))
        check("위험 조합 15행", page.locator("#group-table tbody tr").count() == 15, str(page.locator("#group-table tbody tr").count()))
        check("한 행 칩", "한 행" in page.inner_text("#group-table tbody tr:nth-child(1)"), page.inner_text("#group-table tbody tr:nth-child(1)")[:40])
        check("줄일 열 제안 — k=1", "k=1" in page.inner_text("#advice"), page.inner_text("#advice")[:60])
        check("보고서 문장 8개", page.locator("#report-body li").count() == 8, str(page.locator("#report-body li").count()))
        check("할 일 카드 3장", page.locator("#fix-cards .fixcard").count() == 3, str(page.locator("#fix-cards .fixcard").count()))

        if shots:
            page.screenshot(path=str(shots / "anoncheck-01-busy-1920.png"), full_page=True)

        page.click('.seg[data-sev="high"]')
        check("높음 필터 3건", page.locator("#findings li").count() == 3, str(page.locator("#findings li").count()))
        page.click('.seg[data-sev="low"]')
        check("낮음 필터 1건", page.locator("#findings li").count() == 1, str(page.locator("#findings li").count()))
        page.click('.seg[data-sev="all"]')

        # 충분히 묶은 표
        page.click("#sample-clean")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '99.9'", timeout=15000)
        check("충분히 묶은 표 99.9", page.inner_text("#score") == "99.9", page.inner_text("#score"))
        check("A+ 등급", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        check("발견 2건", page.locator("#findings li").count() == 2, str(page.locator("#findings li").count()))
        check("k=6", page.inner_text("#k-k") == "6", page.inner_text("#k-k"))
        check("묶음 24", page.inner_text("#k-groups") == "24", page.inner_text("#k-groups"))

        # k 기준 10
        page.select_option("#k-select", "10")
        page.wait_for_timeout(600)
        check("k 기준 10 — 76.6 C", page.inner_text("#score") == "76.6" and page.inner_text("#grade") == "C",
              f"{page.inner_text('#score')} {page.inner_text('#grade')}")
        page.select_option("#k-select", "5")
        page.wait_for_timeout(500)
        check("k 기준 5 — 99.9 복귀", page.inner_text("#score") == "99.9", page.inner_text("#score"))

        # 민감한 열
        page.select_option("#sens-select", label="이용서비스")
        page.wait_for_timeout(600)
        check("l-다양성 지적", "민감 값이 한 가지뿐인 묶음" in page.inner_text("#findings"), page.inner_text("#findings")[:40])
        page.select_option("#sens-select", value="-1")
        page.wait_for_timeout(400)

        # 열 끄기 — 성별
        page.click("#sample-clean")
        page.wait_for_timeout(600)
        page.locator(".colchip", has_text="성별").click()
        page.wait_for_timeout(600)
        check("성별 끄면 준식별자 3", "준식별자 3" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("성별 끄면 99.9 유지", page.inner_text("#score") == "99.9", page.inner_text("#score"))

        page.click("#sample-busy-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '33.0'", timeout=15000)
        with page.expect_download() as dl:
            page.click("#export-csv")
        csv = pathlib.Path(dl.value.path())
        text = csv.read_text(encoding="utf-8-sig")
        check("CSV 내려받기", "묶음" in text.splitlines()[0] and text.count("\n") >= 16, text.splitlines()[0][:40])
        check("CSV에 값이 없음", "성명" not in text and "김" not in text, text[:40])
        with page.expect_download() as dl2:
            page.click("#export-md")
        md = pathlib.Path(dl2.value.path()).read_text(encoding="utf-8")
        check("Markdown 내려받기", "재식별 위험 진단" in md, md[:40])
        page.click("#copy-report")
        page.wait_for_timeout(300)

        # 영문판
        en_ctx = browser.new_context(viewport={"width": 1920, "height": 1080})
        en = en_ctx.new_page()
        en.on("console", lambda m: errors.append("en:" + m.text) if m.type == "error" else None)
        en.on("pageerror", lambda e: errors.append("en:" + str(e)))
        en.goto(url + "?lang=en", wait_until="load")
        en.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        en.click("#sample-busy-2")
        en.wait_for_function("document.querySelector('#score').textContent.trim() === '33.0'", timeout=15000)
        check("영문 html lang", en.evaluate("document.documentElement.lang") == "en", en.evaluate("document.documentElement.lang"))
        en_txt = en.inner_text("body")
        ratio = len(HANGUL.findall(en_txt)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", en_txt)))
        check("영문판 한글 0.1% 미만", ratio < 0.001, f"{ratio:.4f}")
        check("영문 표본 점수 33.0", en.inner_text("#score") == "33.0", en.inner_text("#score"))
        check("영문 h1", "Who is still" in en.inner_text("h1"), en.inner_text("h1")[:40])
        check("영문 칩 라벨", "quasi" in en.inner_text(".colchips"), en.inner_text(".colchips")[:60])
        if shots:
            en.screenshot(path=str(shots / "anoncheck-06-en-1920.png"), full_page=True)
        en_ctx.close()

        # 모바일
        mob = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = mob.new_page()
        mp.on("console", lambda m: errors.append("m:" + m.text) if m.type == "error" else None)
        mp.goto(url, wait_until="load")
        mp.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        ow = mp.evaluate("Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390 가로 넘침 0", ow <= 1, f"{ow}px")
        small = mp.evaluate("""() => [...document.querySelectorAll('a,button,input,select,textarea,summary')]
            .filter(el => el.offsetParent !== null)
            .filter(el => Number(getComputedStyle(el).opacity) > 0.05)
            .filter(el => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (r.height < 44 || r.width < 24); }).length""")
        check("390 터치 타겟 44px", small == 0, f"{small} small")
        if shots:
            mp.screenshot(path=str(shots / "anoncheck-07-390.png"), full_page=True)
        mob.close()

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:3]))
        ctx.close()
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
