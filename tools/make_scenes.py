#!/usr/bin/env python3
"""Rysunki naglowka karty miejsca (app/assets/img). Warstwy: tlo (n*/d*), woda z CSS w kolorze temperatury, kamienie albo niecka basenu z para."""
import math, random, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / "app/assets/img"
W, H, HOR, CY, CX, RX, RY = 390, 400, 228, 312, 200, 150, 40


def ridge(r, y, amp, rough):
    p, a = [y + amp * (r.random() - .5) for _ in range(5)], amp * rough
    while len(p) < 120:
        q = []
        for i in range(len(p) - 1):
            q += [p[i], (p[i] + p[i + 1]) / 2 + a * (r.random() - .5)]
        p, a = q + [p[-1]], a * .52
    return [(i * W / (len(p) - 1), min(v, HOR - 4)) for i, v in enumerate(p)]


def line(pts):
    return "L".join(f"{x:.0f} {y:.1f}" for x, y in pts)


def grad(i, stops, extra='x1="0" y1="0" x2="0" y2="1"'):
    return f'<linearGradient id="{i}" {extra}>' + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops) + "</linearGradient>"


def save(n, b):
    OUT.mkdir(exist_ok=True)
    (OUT / f"{n}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{b}</svg>')


def backdrop(name, seed, night, sky, c1, snow, c2, sea, ground):
    r = random.Random(seed)
    b = "<defs>" + grad("s", sky) + grad("e", [(0, sea[0]), (1, sea[1])])
    b += '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ff0b8" stop-opacity="0"/><stop offset=".75" stop-color="#5ff0b8" stop-opacity=".55"/><stop offset="1" stop-color="#5ff0b8" stop-opacity="0"/></linearGradient></defs>'
    b += f'<rect width="{W}" height="{H}" fill="url(#s)"/>'
    if night:
        b += "".join(f'<circle cx="{r.random()*W:.0f}" cy="{r.random()*180:.0f}" r="{.4+r.random()*.8:.1f}" fill="#fff" opacity="{.35+r.random()*.6:.2f}"/>' for _ in range(60))
        f0 = r.random() * 6
        for yy, h, ph in ((64, 120, f0), (96, 90, f0 + 1.9)):
            for x in range(-6, W, 6):
                y = yy + 18 * math.sin(x / 70 + ph) + 9 * math.sin(x / 27 + ph)
                hh = h * (.7 + .3 * math.sin(x / 19 + ph) * math.sin(x / 47))
                b += f'<rect x="{x}" y="{y-hh*.6:.0f}" width="6.5" height="{hh:.0f}" fill="url(#a)" opacity="{.35+.3*math.sin(x/33+ph):.2f}"/>'
    R = ridge(r, 175, 55, .9)
    b += f'<path d="M{line(R)}L{W} {HOR+4}L0 {HOR+4}Z" fill="{c1}"/>'
    low = [(x, v + (HOR - v) * (.18 + .22 * abs(math.sin(x / 9 + seed)) * r.random() + .1 * math.sin(x / 31))) for x, v in R]
    b += f'<path d="M{line(R)}L{line(low[::-1])}Z" fill="{snow}"/>'
    b += f'<path d="M{line(ridge(r, 206, 38, .8))}L{W} {HOR+4}L0 {HOR+4}Z" fill="{c2}"/><rect y="{HOR}" width="{W}" height="{H-HOR}" fill="url(#e)"/>'
    for _ in range(16):
        b += f'<rect x="{r.random()*W-20:.0f}" y="{HOR+4+r.random()**1.5*44:.0f}" width="{14+r.random()*60:.0f}" height="1" fill="#fff" opacity="{.08+.16*r.random():.2f}"/>'
    y = CY - RY
    save(name, b + f'<path d="M0 {y-4}Q60 {y-22} 130 {y-14}T300 {y-16}T390 {y-6}V{H}H0Z" fill="{ground}"/>')


def stones(r, front, n, cols, cy):
    o = []
    for a in sorted((a for a in (2 * math.pi * i / n for i in range(n)) if (math.sin(a) > -.05) == front), key=math.sin):
        s = .75 + .35 * (math.sin(a) + 1) / 2
        x, y, w, h = CX + RX * math.cos(a), cy + RY * math.sin(a), (RX * math.pi / n * 1.25 + r.random() * 5) * s, (11 + r.random() * 6) * s
        p = [(x + w * (.86 + .25 * r.random()) * math.cos(t * math.tau / 9), y + h * (.86 + .25 * r.random()) * math.sin(t * math.tau / 9)) for t in range(9)]
        m = [((p[i][0] + p[(i + 1) % 9][0]) / 2, (p[i][1] + p[(i + 1) % 9][1]) / 2) for i in range(9)]
        o.append(f'<path d="M{m[-1][0]:.1f} {m[-1][1]:.1f}' + "".join(f"Q{p[i][0]:.1f} {p[i][1]:.1f} {m[i][0]:.1f} {m[i][1]:.1f}" for i in range(9)) + f'Z" fill="{r.choice(cols)}"/><ellipse cx="{x-w*.15:.1f}" cy="{y-h*.45:.1f}" rx="{w*.55:.1f}" ry="{h*.28:.1f}" fill="#fff" opacity=".1"/>')
    return "".join(o)


STEAM = '<defs><filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter></defs>' + "".join(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#fff" opacity="{o}" filter="url(#b)"/>' for x, y, a, b, o in ((170, 262, 60, 22, .35), (230, 232, 50, 30, .26), (190, 192, 38, 34, .18), (250, 292, 60, 14, .25)))


def ripples(r):
    return "".join(f'<path d="M{CX-90+r.random()*110:.0f} {CY-24+i*5.6:.0f}q{12+r.random()*20:.0f} -3 {30+r.random()*40:.0f} 0" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity="{.2+.25*r.random():.2f}"/>' for i in range(9))


def spring(name, cols):
    r = random.Random(4)
    save(name, stones(r, False, 30, cols, CY) + ripples(r) + stones(r, True, 24, cols, CY + 2) + STEAM)


def pool(name, deck, tile, rail):
    """Basen kapielowy: niecka w perspektywie. Woda (CSS) ma rogi 88,276 302,276 372,352 18,352."""
    b = f'<path fill-rule="evenodd" d="M58 262H332L{W+30} 372V{H}H-30V372ZM88 276L18 352H372L302 276Z" fill="{deck}"/>'
    b += f'<path d="M88 276H302L372 352H18Z" fill="none" stroke="{tile}" stroke-width="7" stroke-linejoin="round"/>'
    b += "".join(f'<path d="M{88+214*k/4:.0f} 281L{18+354*k/4:.0f} 347" stroke="#fff" stroke-width="2" stroke-dasharray="7 6" opacity=".6"/>' for k in (1, 2, 3))
    b += "".join(f'<path d="M{x} 366V336q0 -13 11 -13t11 13V350" fill="none" stroke="{rail}" stroke-width="4" stroke-linecap="round"/>' for x in (286, 318))
    save(name, b + STEAM)


NIGHT = dict(night=True, sky=[(0, "#061326"), (.45, "#123047"), (1, "#2a5266")], c1="#1b3a50", snow="#6f93a3", c2="#102a3d", sea=("#16384c", "#0c2233"), ground="#0b1a28")
DAY = [dict(sky=[(0, "#a9d3e6"), (.5, "#e8f1ef"), (1, "#f7dfc3")], c1="#8ba3ae", snow="#f4f8f8", c2="#5f7a80", sea=("#a9c6cb", "#5f8b92"), ground="#7b8a5c"),
       dict(sky=[(0, "#bcd9ea"), (.5, "#f3ece6"), (1, "#f8d5b8")], c1="#93919f", snow="#faf4f1", c2="#66697a", sea=("#c4c5c6", "#71828f"), ground="#837f5b"),
       dict(sky=[(0, "#9fcbdc"), (.5, "#e2f0ee"), (1, "#e4eedd")], c1="#7f9da2", snow="#f5f9f8", c2="#56775f", sea=("#a5c9c8", "#558785"), ground="#708d55")]
for i, sd in enumerate((3, 8, 21)):
    backdrop(f"n{i+1}", sd, **NIGHT)
    backdrop(f"d{i+1}", sd, night=False, **DAY[i])
spring("sn", ["#26333f", "#1d2934", "#313f4b", "#18222c"])
spring("sd", ["#6d716f", "#585d5c", "#83867f", "#4b504f"])
pool("pn", "#1d2f3d", "#5f7f90", "#b9ccd6")
pool("pd", "#d9d6cb", "#ffffff", "#5d6f78")
