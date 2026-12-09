#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Anoncheck 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용."""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (243, 241, 234)
CARD = (255, 253, 248)
INK = (26, 34, 48)
MUT = (76, 85, 100)
FAINT = (92, 90, 76)
RULE = (213, 211, 198)
INDIGO = (59, 74, 107)
SIGNAL = (138, 90, 31)
OK = (47, 107, 87)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


sans = lambda s: _font(FONT_SANS, s)
sans_b = lambda s: _font(FONT_SANS_B, s)
serif_b = lambda s: _font(FONT_SERIF_B, s)
mono = lambda s: _font(FONT_MONO, s)


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def icon(size, path):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rounded(d, (0, 0, size - 1, size - 1), max(6, size // 7), INDIGO)
    # 세 사람이 겹친 모양 — 묶음(그룹)
    r = size * 0.19
    cy = size * 0.54
    for cx, fill in ((0.33, None), (0.5, (216, 160, 122)), (0.67, None)):
        x = size * cx
        if fill:
            d.ellipse((x - r, cy - r, x + r, cy + r), fill=fill)
        else:
            d.ellipse((x - r, cy - r, x + r, cy + r), outline=(232, 238, 245), width=max(1, size // 42))
    d.ellipse((size * 0.42, size * 0.2, size * 0.58, size * 0.36), outline=(232, 238, 245), width=max(1, size // 46))
    img.save(path)
    return img


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    icon(512, ASSETS / "icon-512.png")
    icon(192, ASSETS / "icon-192.png")
    icon(180, ASSETS / "apple-touch-icon.png")
    icon(32, ASSETS / "favicon-32.png")
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Anoncheck">
  <rect width="64" height="64" rx="13" fill="#3b4a6b"/>
  <circle cx="23" cy="36" r="12" fill="none" stroke="#e8eef8" stroke-width="2"/>
  <circle cx="41" cy="36" r="12" fill="none" stroke="#e8eef8" stroke-width="2"/>
  <circle cx="32" cy="36" r="12" fill="#d8a07a" opacity="0.92"/>
  <circle cx="32" cy="16" r="5" fill="none" stroke="#e8eef8" stroke-width="2"/>
</svg>
"""
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for y in range(H):
        if y % 4 == 0:
            d.line((0, y, W, y), fill=(238, 235, 226), width=1)
    d.rectangle((0, 0, W, 78), fill=(249, 247, 240))
    d.line((0, 78, W, 78), fill=RULE, width=2)
    d.text((64, 26), "Anoncheck", font=serif_b(30), fill=INK)
    d.text((216, 34), "재식별 위험 판정", font=sans(17), fill=FAINT)
    d.text((W - 64, 38), "changgi.github.io/anoncheck", font=mono(15), fill=FAINT, anchor="ra")

    d.text((64, 140), "이 자료에서", font=serif_b(58), fill=INK)
    d.text((64, 210), "누가 드러나는가", font=serif_b(58), fill=INDIGO)
    d.text((66, 300), "가명처리한 표의 직접식별자와 k-익명성, 유일 조합을 세어", font=sans(22), fill=MUT)
    d.text((66, 336), "공개해도 되는지, 무엇을 지워야 하는지 가립니다.", font=sans(22), fill=MUT)

    x0, y0, x1, y1 = 700, 130, 1136, 512
    rounded(d, (x0, y0, x1, y1), 18, CARD, RULE, 2)
    d.rectangle((x0, y0, x1, y0 + 46), fill=(238, 235, 226))
    d.text((x0 + 20, y0 + 15), "진단 · 한빛복지관 48건", font=sans_b(15), fill=INK)
    d.text((x0 + 20, y0 + 74), "F", font=serif_b(56), fill=INDIGO)
    d.text((x0 + 62, y0 + 88), "33.0", font=serif_b(44), fill=INDIGO)
    d.text((x0 + 166, y0 + 96), "/ 100", font=mono(18), fill=FAINT)
    rows = [("가장 작은 묶음 k", "1", SIGNAL), ("유일 조합", "48", SIGNAL), ("억제할 행", "48", SIGNAL), ("직접식별자 열", "1", SIGNAL)]
    for i, (k, v, col) in enumerate(rows):
        ry = y0 + 186 + i * 58
        d.text((x0 + 24, ry), k, font=sans(18), fill=MUT)
        d.text((x1 - 24, ry - 3), v, font=sans_b(21), fill=col, anchor="ra")
        d.line((x0 + 24, ry + 38, x1 - 24, ry + 38), fill=(231, 228, 216), width=1)

    d.text((64, 470), "k≥5", font=serif_b(40), fill=INDIGO)
    d.text((64, 520), "기본 기준", font=sans(16), fill=MUT)
    d.text((196, 470), "60년", font=serif_b(40), fill=INDIGO)
    d.text((196, 520), "억제 계산", font=sans(16), fill=MUT)
    d.text((368, 470), "0", font=serif_b(40), fill=INDIGO)
    d.text((368, 520), "전송", font=sans(16), fill=MUT)

    d.line((64, 580, W - 64, 580), fill=RULE, width=2)
    d.text((64, 594), "k = 가장 작은 묶음 · 유일 조합 1행 = 표 안에서 혼자 · 열을 빼면 k가 오른다", font=mono(14), fill=FAINT)
    img.save(ROOT / "og.png")
    print("icons + og.png")


if __name__ == "__main__":
    main()
