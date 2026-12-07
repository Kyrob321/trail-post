#!/usr/bin/env python3
"""Draws the Trail Post app icon: golden-hour sky, Mt Hood, layered ridges and a wooden trail sign.
Drawn at 2048 px and scaled down for crisp edges. Writes docs/icon-180.png, icon-192.png, icon-512.png
and icon-maskable-512.png (extra margin so Android's round masks don't clip the sign)."""
import math, pathlib
from PIL import Image, ImageDraw, ImageFilter

S = 2048
OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs'

def lerp(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def draw(scale=1.0):
    img = Image.new('RGB', (S, S))
    d = ImageDraw.Draw(img)
    # sky
    stops = [(0, hexc('#6f8196')), (.38, hexc('#c9a18e')), (.62, hexc('#f3d2a2'))]
    for y in range(S):
        t = y / S
        for i in range(len(stops) - 1):
            if stops[i][0] <= t <= stops[i + 1][0] or i == len(stops) - 2:
                a, b = stops[i], stops[i + 1]
                u = min(1, max(0, (t - a[0]) / (b[0] - a[0])))
                d.line([(0, y), (S, y)], fill=lerp(a[1], b[1], u)); break
    cx = S / 2
    def sx(x): return cx + (x - cx) * scale
    def sy(y): return S / 2 + (y - S / 2) * scale
    # sun glow
    glow = Image.new('L', (S, S), 0); gd = ImageDraw.Draw(glow)
    gd.ellipse([sx(1360) - 520 * scale, sy(820) - 520 * scale, sx(1360) + 520 * scale, sy(820) + 520 * scale], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(160))
    img.paste(Image.new('RGB', (S, S), hexc('#fff1cf')), (0, 0), glow)
    d = ImageDraw.Draw(img)
    r = 120 * scale; d.ellipse([sx(1360) - r, sy(820) - r, sx(1360) + r, sy(820) + r], fill=hexc('#fff4d8'))
    # Mt Hood
    P = lambda pts: [(sx(x), sy(y)) for x, y in pts]
    d.polygon(P([(380, 1300), (930, 560), (980, 530), (1030, 560), (1620, 1300)]), fill=hexc('#b99a95'))
    d.polygon(P([(820, 710), (930, 560), (980, 530), (1030, 560), (1140, 712), (1080, 684), (1030, 735), (985, 676), (935, 730), (880, 690)]), fill=hexc('#fbf3e6'))
    # ridges
    def ridge(base, amp, f, ph, col):
        pts = [(0, S)]
        for i in range(0, S + 1, 16):
            pts.append((i, sy(base - amp * math.sin(i / S * math.pi * f + ph))))
        pts.append((S, S)); d.polygon(pts, fill=hexc(col))
    ridge(1260, 50, 2.2, .4, '#a48a86')
    ridge(1380, 60, 1.7, 2.1, '#7c6f68')
    ridge(1500, 70, 1.4, .9, '#4c5a4a')
    ridge(1650, 60, 1.2, 2.8, '#2f4034')
    # firs
    def fir(x, base, h, col):
        w = h * .3
        d.polygon(P([(x, base - h), (x - w * .6, base - h * .45), (x - w * .3, base - h * .47), (x - w, base), (x + w, base), (x + w * .3, base - h * .47), (x + w * .6, base - h * .45)]), fill=hexc(col))
    for x, b, h in [(170, 1560, 330), (300, 1580, 260), (1760, 1560, 300), (1880, 1585, 360)]: fir(x, b, h, '#22302a')
    # the trail sign: post + two arrow planks
    wood, wood_d, cream = hexc('#6a4529'), hexc('#43291a'), hexc('#f0e3c4')
    d.rectangle(P([(990, 1020), (1070, 1900)]), fill=wood_d)
    d.rectangle(P([(1004, 1020), (1056, 1900)]), fill=wood)
    d.polygon(P([(560, 1060), (1360, 1060), (1470, 1160), (1360, 1260), (560, 1260)]), fill=wood_d)
    d.polygon(P([(570, 1070), (1352, 1070), (1452, 1160), (1352, 1250), (570, 1250)]), fill=wood)
    d.polygon(P([(1500, 1330), (700, 1330), (590, 1430), (700, 1530), (1500, 1530)]), fill=wood_d)
    d.polygon(P([(1490, 1340), (708, 1340), (608, 1430), (708, 1520), (1490, 1520)]), fill=wood)
    # carved lines standing in for lettering, and the rust trail blaze
    for y0, x0, x1 in [(1140, 650, 1200), (1180, 650, 1060), (1410, 790, 1400), (1450, 920, 1400)]:
        d.rounded_rectangle(P([(x0, y0 - 9), (x1, y0 + 9)]), radius=9 * scale, fill=cream)
    bx, by, br = sx(1030), sy(1660), 70 * scale
    d.polygon([(bx, by - br), (bx + br, by), (bx, by + br), (bx - br, by)], fill=hexc('#c5652d'), outline=cream, width=round(14 * scale))
    return img

full = draw(1.0)
for size, name in [(180, 'icon-180.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
    full.resize((size, size), Image.LANCZOS).save(OUT / name, optimize=True)
draw(.78).resize((512, 512), Image.LANCZOS).save(OUT / 'icon-maskable-512.png', optimize=True)
print('icons written to', OUT)
