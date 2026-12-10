"""Drawing kit for the SocialCareKit picture-card symbols.

Every symbol is drawn on a 64x64 grid in one house style (matching the Visual
Timer icons): thick rounded teal outlines, a small set of calm fill colours,
plain shapes, no text inside the picture. The word goes under the picture on
the card itself.

Each helper returns an SVG fragment string; a symbol is a list of fragments.
"""

INK = '#0f5257'

# Fill palette. Keep it small so the set looks like one family.
C = {
    'amber': '#f4a259',
    'yellow': '#ffd166',   # feelings faces (emoji convention: not a skin tone)
    'skin': '#e6f0f0',     # people: neutral tint, deliberately no skin tone
    'tint': '#e6f0f0',
    'teal': '#7fb7b2',
    'red': '#e4572e',
    'pink': '#f7b5c4',
    'green': '#7bb662',
    'dgreen': '#3f8f4f',
    'blue': '#6fa8dc',
    'lblue': '#cfe6f7',
    'purple': '#b39ddb',
    'brown': '#a86b3c',
    'lbrown': '#e3b98a',
    'grey': '#c9d3d3',
    'dgrey': '#7d8b8c',
    'white': '#ffffff',
    'cream': '#fff3d6',
    'orange': '#f28c28',
    'black': '#2b3a3c',
}


def _fill(color):
    return C.get(color, color) if color else 'none'


def s(d, w=3.5, color=INK, dash=None):
    """Stroked path, no fill."""
    extra = f' stroke-dasharray="{dash}"' if dash else ''
    return (f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" '
            f'stroke-linecap="round" stroke-linejoin="round"{extra}/>')


def f(d, color, w=3):
    """Filled path with outline."""
    return (f'<path d="{d}" fill="{_fill(color)}" stroke="{INK}" stroke-width="{w}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def fo(d, color):
    """Filled path, no outline (details)."""
    return f'<path d="{d}" fill="{_fill(color)}"/>'


def c(cx, cy, r, color=None, w=3):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{_fill(color)}" '
            f'stroke="{INK}" stroke-width="{w}"/>')


def co(cx, cy, r, color):
    """Circle, no outline."""
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{_fill(color)}"/>'


def e(cx, cy, rx, ry, color=None, w=3):
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{_fill(color)}" '
            f'stroke="{INK}" stroke-width="{w}"/>')


def r(x, y, w, h, color=None, rx=3, sw=3):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" '
            f'fill="{_fill(color)}" stroke="{INK}" stroke-width="{sw}"/>')


def dot(cx, cy, rad=2.2, color=INK):
    return f'<circle cx="{cx}" cy="{cy}" r="{rad}" fill="{_fill(color)}"/>'


def g(parts, transform):
    """Group parts under an SVG transform, e.g. 'translate(4 0) scale(.8)'."""
    return f'<g transform="{transform}">' + ''.join(parts) + '</g>'


def small(parts, x, y, k):
    """Place a full 64-grid drawing scaled by k with its top-left at (x, y)."""
    return g(parts, f'translate({x} {y}) scale({k})')


# ---- Faces (feelings) --------------------------------------------------------

def face(expr='happy', cx=32, cy=32, rad=22, color='yellow'):
    """A round feelings face. expr picks eyes, brows and mouth."""
    k = rad / 22.0

    def P(x, y):
        return f'{cx + x * k:.1f} {cy + y * k:.1f}'

    out = [c(cx, cy, rad, color)]
    eyes = {'l': (-8, -4), 'r': (8, -4)}

    def eye_dots(dy=0, size=2.6):
        return [dot(cx + ex * k, cy + (ey + dy) * k, size * k) for ex, ey in eyes.values()]

    def mouth(kind):
        return {
            'smile': s(f'M{P(-9, 6)} Q{P(0, 15)} {P(9, 6)}'),
            'big': f(f'M{P(-10, 5)} Q{P(0, 18)} {P(10, 5)} Z', 'white'),
            'frown': s(f'M{P(-8, 12)} Q{P(0, 5)} {P(8, 12)}'),
            'flat': s(f'M{P(-7, 9)} L{P(7, 9)}'),
            'o': e(cx, cy + 10 * k, 4 * k, 5 * k, 'white'),
            'wavy': s(f'M{P(-9, 10)} q{3 * k:.1f} {-3 * k:.1f} {6 * k:.1f} 0 t{6 * k:.1f} 0 t{6 * k:.1f} 0'),
            'tongue': s(f'M{P(-9, 6)} Q{P(0, 15)} {P(9, 6)}') + f(f'M{P(1, 10)} q{3 * k:.1f} {6 * k:.1f} {6 * k:.1f} 0', 'pink', 2),
            'teeth': f(f'M{P(-9, 7)} L{P(9, 7)} L{P(9, 12)} L{P(-9, 12)} Z', 'white') + s(f'M{P(-3, 7)} V{cy + 12 * k:.1f} M{P(3, 7)} V{cy + 12 * k:.1f}', 2),
            'small': s(f'M{P(-4, 9)} Q{P(0, 12)} {P(4, 9)}'),
            'side': s(f'M{P(-6, 10)} Q{P(2, 12)} {P(8, 6)}'),
        }[kind]

    if expr == 'happy':
        out += eye_dots() + [mouth('smile')]
    elif expr == 'very-happy':
        out += [s(f'M{P(-11, -3)} Q{P(-8, -8)} {P(-5, -3)}'), s(f'M{P(5, -3)} Q{P(8, -8)} {P(11, -3)}'), mouth('big')]
    elif expr == 'sad':
        out += eye_dots(1) + [mouth('frown'), s(f'M{P(-12, -9)} L{P(-5, -11)}', 3), s(f'M{P(12, -9)} L{P(5, -11)}', 3)]
    elif expr == 'crying':
        out += [s(f'M{P(-11, -3)} Q{P(-8, 0)} {P(-5, -3)}'), s(f'M{P(5, -3)} Q{P(8, 0)} {P(11, -3)}'), mouth('frown'),
                f(f'M{P(-9, 1)} q{-3 * k:.1f} {6 * k:.1f} 0 {8 * k:.1f} q{3 * k:.1f} {-2 * k:.1f} 0 {-8 * k:.1f} z', 'blue', 2)]
    elif expr == 'angry':
        out += eye_dots(1) + [s(f'M{P(-13, -11)} L{P(-4, -7)}'), s(f'M{P(13, -11)} L{P(4, -7)}'), mouth('frown')]
    elif expr == 'cross':
        out += eye_dots(1) + [s(f'M{P(-12, -10)} L{P(-4, -8)}'), s(f'M{P(12, -10)} L{P(4, -8)}'), mouth('flat')]
    elif expr == 'scared':
        out += [c(cx - 8 * k, cy - 4 * k, 4 * k, 'white', 2), c(cx + 8 * k, cy - 4 * k, 4 * k, 'white', 2),
                dot(cx - 8 * k, cy - 4 * k, 1.8 * k), dot(cx + 8 * k, cy - 4 * k, 1.8 * k), mouth('wavy'),
                s(f'M{P(-12, -12)} Q{P(-8, -15)} {P(-4, -12)}', 3), s(f'M{P(4, -12)} Q{P(8, -15)} {P(12, -12)}', 3)]
    elif expr == 'worried':
        out += eye_dots() + [s(f'M{P(-12, -9)} L{P(-5, -12)}', 3), s(f'M{P(12, -9)} L{P(5, -12)}', 3), mouth('wavy')]
    elif expr == 'surprised':
        out += [c(cx - 8 * k, cy - 4 * k, 3.5 * k, 'white', 2), c(cx + 8 * k, cy - 4 * k, 3.5 * k, 'white', 2),
                dot(cx - 8 * k, cy - 4 * k, 1.6 * k), dot(cx + 8 * k, cy - 4 * k, 1.6 * k), mouth('o'),
                s(f'M{P(-12, -12)} Q{P(-8, -15)} {P(-4, -12)}', 3), s(f'M{P(4, -12)} Q{P(8, -15)} {P(12, -12)}', 3)]
    elif expr == 'tired':
        out += [s(f'M{P(-12, -3)} L{P(-4, -3)}'), s(f'M{P(4, -3)} L{P(12, -3)}'), mouth('o'),
                s(f'M{P(14, -22)} h{6 * k:.1f} l{-6 * k:.1f} {6 * k:.1f} h{6 * k:.1f}', 2.5)]
    elif expr == 'calm':
        out += [s(f'M{P(-11, -3)} Q{P(-8, 0)} {P(-5, -3)}'), s(f'M{P(5, -3)} Q{P(8, 0)} {P(11, -3)}'), mouth('small')]
    elif expr == 'confused':
        out += eye_dots() + [s(f'M{P(4, -10)} L{P(12, -12)}', 3), mouth('side')]
    elif expr == 'bored':
        out += [s(f'M{P(-12, -4)} L{P(-4, -4)}'), s(f'M{P(4, -4)} L{P(12, -4)}'), dot(cx - 8 * k, cy - 2 * k, 2 * k), dot(cx + 8 * k, cy - 2 * k, 2 * k), mouth('flat')]
    elif expr == 'poorly':
        out = [c(cx, cy, rad, 'green')] + [s(f'M{P(-12, -3)} L{P(-4, -3)}'), s(f'M{P(4, -3)} L{P(12, -3)}'), mouth('wavy')]
    elif expr == 'excited':
        out += [s(f'M{P(-11, -3)} Q{P(-8, -8)} {P(-5, -3)}'), s(f'M{P(5, -3)} Q{P(8, -8)} {P(11, -3)}'), mouth('big'),
                s(f'M{P(-26, -14)} l{-4 * k:.1f} {-4 * k:.1f} M{P(26, -14)} l{4 * k:.1f} {-4 * k:.1f} M{P(-28, 0)} h{-4 * k:.1f} M{P(28, 0)} h{4 * k:.1f}', 3)]
    elif expr == 'embarrassed':
        out += eye_dots() + [co(cx - 12 * k, cy + 4 * k, 4 * k, 'pink'), co(cx + 12 * k, cy + 4 * k, 4 * k, 'pink'), mouth('small')]
    elif expr == 'proud':
        out += [s(f'M{P(-11, -3)} Q{P(-8, -7)} {P(-5, -3)}'), s(f'M{P(5, -3)} Q{P(8, -7)} {P(11, -3)}'), mouth('smile'),
                co(cx - 13 * k, cy + 4 * k, 3 * k, 'pink'), co(cx + 13 * k, cy + 4 * k, 3 * k, 'pink')]
    elif expr == 'silly':
        out += [dot(cx - 8 * k, cy - 4 * k), s(f'M{P(4, -4)} L{P(12, -4)}'), mouth('tongue')]
    elif expr == 'love':
        heart_l = f'M{P(-8, 0)} l{-5 * k:.1f} {-5 * k:.1f} a{2.6 * k:.1f} {2.6 * k:.1f} 0 0 1 {5 * k:.1f} {-3 * k:.1f} a{2.6 * k:.1f} {2.6 * k:.1f} 0 0 1 {5 * k:.1f} {3 * k:.1f} z'
        heart_r = f'M{P(8, 0)} l{-5 * k:.1f} {-5 * k:.1f} a{2.6 * k:.1f} {2.6 * k:.1f} 0 0 1 {5 * k:.1f} {-3 * k:.1f} a{2.6 * k:.1f} {2.6 * k:.1f} 0 0 1 {5 * k:.1f} {3 * k:.1f} z'
        out += [f(heart_l, 'red', 2), f(heart_r, 'red', 2), mouth('smile')]
    elif expr == 'shy':
        out += [s(f'M{P(-11, -2)} Q{P(-8, 1)} {P(-5, -2)}'), s(f'M{P(5, -2)} Q{P(8, 1)} {P(11, -2)}'),
                co(cx - 12 * k, cy + 5 * k, 3.5 * k, 'pink'), co(cx + 12 * k, cy + 5 * k, 3.5 * k, 'pink'), mouth('small')]
    elif expr == 'frustrated':
        out += [s(f'M{P(-12, -6)} L{P(-5, -3)} L{P(-12, 0)}'), s(f'M{P(12, -6)} L{P(5, -3)} L{P(12, 0)}'), mouth('teeth')]
    elif expr == 'ok':
        out += eye_dots() + [mouth('flat')]
    elif expr == 'hurt':
        out += [s(f'M{P(-12, -6)} L{P(-5, -3)} L{P(-12, 0)}'), dot(cx + 8 * k, cy - 3 * k), mouth('wavy'),
                g([r(-7, -3, 14, 6, 'lbrown', 2, 2), dot(-2, 0, .9), dot(2, 0, .9)], f'translate({cx + 13 * k:.1f} {cy + 7 * k:.1f}) rotate(-30) scale({k:.2f})')]
    elif expr == 'hot':
        out = [c(cx, cy, rad, 'red')] + eye_dots() + [mouth('o'),
               f(f'M{P(16, -14)} q{-3 * k:.1f} {5 * k:.1f} 0 {7 * k:.1f} q{3 * k:.1f} {-2 * k:.1f} 0 {-7 * k:.1f} z', 'lblue', 2)]
    elif expr == 'cold':
        out = [c(cx, cy, rad, 'lblue')] + eye_dots() + [mouth('teeth')]
    elif expr == 'lonely':
        out += eye_dots(2) + [s(f'M{P(-5, 12)} Q{P(0, 8)} {P(5, 12)}'), s(f'M{P(-12, -8)} L{P(-5, -10)}', 3), s(f'M{P(12, -8)} L{P(5, -10)}', 3)]
    elif expr == 'nervous':
        out += eye_dots() + [mouth('wavy'), f(f'M{P(-16, -12)} q{-3 * k:.1f} {5 * k:.1f} 0 {7 * k:.1f} q{3 * k:.1f} {-2 * k:.1f} 0 {-7 * k:.1f} z', 'lblue', 2)]
    elif expr == 'sleepy':
        out += [s(f'M{P(-11, -2)} Q{P(-8, 1)} {P(-5, -2)}'), s(f'M{P(5, -2)} Q{P(8, 1)} {P(11, -2)}'), mouth('small'),
                s(f'M{P(13, -24)} h{5 * k:.1f} l{-5 * k:.1f} {5 * k:.1f} h{5 * k:.1f} M{P(20, -32)} h{4 * k:.1f} l{-4 * k:.1f} {4 * k:.1f} h{4 * k:.1f}', 2.3)]
    elif expr == 'neutral-left':
        out += [dot(cx - 10 * k, cy - 4 * k), dot(cx + 6 * k, cy - 4 * k), mouth('flat')]
    return out


# ---- People --------------------------------------------------------------------

def head(cx, cy, rad=7, color='skin', hair=None, expr='happy'):
    """A small person's head with a simple face. hair: None|'short'|'long'|'bun'|'bald'|'grey'."""
    out = []
    if hair == 'long':
        out.append(f(f'M{cx - rad - 1} {cy + rad + 4} V{cy - 1} a{rad + 1} {rad + 1} 0 0 1 {2 * rad + 2} 0 V{cy + rad + 4} Z', 'brown', 2.5))
    if hair == 'grey-long':
        out.append(f(f'M{cx - rad - 1} {cy + rad + 2} V{cy - 1} a{rad + 1} {rad + 1} 0 0 1 {2 * rad + 2} 0 V{cy + rad + 2} Z', 'grey', 2.5))
    out.append(c(cx, cy, rad, color))
    y0 = cy - rad * .32
    hw = rad * .95

    def fringe(col):
        return f(f'M{cx - hw:.1f} {y0:.1f} A{rad} {rad} 0 0 1 {cx + hw:.1f} {y0:.1f} Q{cx} {y0 - 3:.1f} {cx - hw:.1f} {y0:.1f} Z', col, 2.5)
    if hair == 'bun':
        out.insert(0, c(cx, cy - rad - 2, 3.5, 'brown', 2.5))
    if hair in ('short', 'long', 'bun'):
        out.append(fringe('brown'))
    if hair in ('grey', 'grey-long'):
        out.append(fringe('grey'))
    if expr:
        out += [dot(cx - rad * .38, cy + 1, 1.3), dot(cx + rad * .38, cy + 1, 1.3)]
        if expr == 'happy':
            out.append(s(f'M{cx - rad * .4:.1f} {cy + rad * .45:.1f} Q{cx} {cy + rad * .8:.1f} {cx + rad * .4:.1f} {cy + rad * .45:.1f}', 2))
        elif expr == 'sad':
            out.append(s(f'M{cx - rad * .35:.1f} {cy + rad * .7:.1f} Q{cx} {cy + rad * .4:.1f} {cx + rad * .35:.1f} {cy + rad * .7:.1f}', 2))
        elif expr == 'open':
            out.append(e(cx, cy + rad * .55, 1.8, 2.2, 'white', 1.5))
    return out


def body(cx, top, w=18, h=20, color='teal'):
    """A rounded torso under a head; top is the shoulder line."""
    return [f(f'M{cx - w / 2} {top + h} V{top + 6} q0 -6 6 -6 h{w - 12} q6 0 6 6 V{top + h} Z', color)]


def person(cx=32, cy=16, scale=1.0, color='teal', hair='short', expr='happy', legs=True):
    """A standing person: head centre (cx, cy)."""
    k = scale
    rad = 8 * k
    top = cy + rad + 2 * k
    w, h = 20 * k, 20 * k
    out = []
    if legs:
        out.append(s(f'M{cx - 4 * k:.1f} {top + h - 1:.1f} V{top + h + 13 * k:.1f} M{cx + 4 * k:.1f} {top + h - 1:.1f} V{top + h + 13 * k:.1f}', 4 * k))
    out += [f(f'M{cx - w / 2:.1f} {top + h:.1f} V{top + 6 * k:.1f} q0 {-6 * k:.1f} {6 * k:.1f} {-6 * k:.1f} h{w - 12 * k:.1f} q{6 * k:.1f} 0 {6 * k:.1f} {6 * k:.1f} V{top + h:.1f} Z', color)]
    out += head(cx, cy, rad, hair=hair, expr=expr)
    return out


def bust(cx=32, cy=22, rad=11, color='teal', hair='short', expr='happy'):
    """Head and shoulders, filling more of the card (for people cards)."""
    out = [f(f'M{cx - 20} 58 V{cy + rad + 10} q0 -7 8 -7 h24 q8 0 8 7 V58 Z', color)]
    out += head(cx, cy, rad, hair=hair, expr=expr)
    return out


# ---- Common objects ------------------------------------------------------------------

def plate(cx=32, cy=40, rx=24, ry=8):
    return [e(cx, cy, rx, ry, 'white'), e(cx, cy - 1, rx - 8, ry - 3, None, 2)]


def cup(x=20, y=20, w=24, h=30, color='white', handle=True):
    out = []
    if handle:
        out.append(s(f'M{x + w} {y + 8} h4 a6 6 0 0 1 0 12 h-4', 3))
    out.append(f(f'M{x} {y} h{w} l-3 {h} h{-(w - 6)} z', color))
    return out


def heart(cx, cy, k=1.0, color='red'):
    return f(f'M{cx} {cy + 12 * k:.1f} C{cx - 18 * k:.1f} {cy:.1f} {cx - 10 * k:.1f} {cy - 12 * k:.1f} {cx} {cy - 4 * k:.1f} '
             f'C{cx + 10 * k:.1f} {cy - 12 * k:.1f} {cx + 18 * k:.1f} {cy:.1f} {cx} {cy + 12 * k:.1f} Z', color)


def arrow(x1, y1, x2, y2, w=3.5):
    import math
    ang = math.atan2(y2 - y1, x2 - x1)
    a1 = ang + math.radians(150)
    a2 = ang - math.radians(150)
    L = 7
    return s(f'M{x1} {y1} L{x2} {y2} M{x2 + L * math.cos(a1):.1f} {y2 + L * math.sin(a1):.1f} L{x2} {y2} '
             f'L{x2 + L * math.cos(a2):.1f} {y2 + L * math.sin(a2):.1f}', w)


def tick(cx=32, cy=32, k=1.0, color='#106934'):
    return s(f'M{cx - 12 * k:.1f} {cy:.1f} l{8 * k:.1f} {8 * k:.1f} l{16 * k:.1f} {-17 * k:.1f}', 5 * k, color)


def cross(cx=32, cy=32, k=1.0, color='#b10e1e'):
    return s(f'M{cx - 11 * k:.1f} {cy - 11 * k:.1f} l{22 * k:.1f} {22 * k:.1f} M{cx + 11 * k:.1f} {cy - 11 * k:.1f} l{-22 * k:.1f} {22 * k:.1f}', 5 * k, color)


def house(x=10, y=12, w=44, h=40, roof='red', wall='cream', door='amber'):
    out = [f(f'M{x} {y + 16} L{x + w / 2} {y} L{x + w} {y + 16} Z', roof)]
    out.append(r(x + 4, y + 16, w - 8, h - 16, wall, 0))
    out.append(r(x + w / 2 - 5, y + h - 14, 10, 14, door, 1))
    out.append(r(x + 9, y + 21, 8, 8, 'lblue', 1, 2.5))
    out.append(r(x + w - 17, y + 21, 8, 8, 'lblue', 1, 2.5))
    return out


def hand(cx=32, cy=36, k=1.0, color='skin'):
    """An open hand, palm facing out."""
    d = (f'M{cx - 10 * k:.1f} {cy + 14 * k:.1f} V{cy - 2 * k:.1f} '
         f'q0 -4 3 -4 q3 0 3 4 V{cy - 12 * k:.1f} q0 -4 3 -4 q3 0 3 4 V{cy - 14 * k:.1f} '
         f'q0 -4 3 -4 q3 0 3 4 V{cy - 12 * k:.1f} q0 -4 3 -4 q3 0 3 4 V{cy + 2 * k:.1f} '
         f'l3 -4 q3 -3 5 0 l-6 12 q-3 6 -10 8 Z')
    return [f(d, color)]
