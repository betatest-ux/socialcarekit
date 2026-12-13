from kit import *

CATEGORY = ('transitions', 'Now/Next & changes')


def hourglass(top_fill, bottom_fill, x=32):
    """A sand timer. top_fill/bottom_fill: 0 (empty) to 1 (full)."""
    out = [r(x - 16, 6, 32, 6, 'brown', 2), r(x - 16, 52, 32, 6, 'brown', 2)]
    glass = f'M{x - 12} 12 h24 q0 12 -10 20 q10 8 10 20 h-24 q0 -12 10 -20 q-10 -8 -10 -20 z'
    out.append(f(glass, 'lblue'))
    if top_fill:
        y = 30 - 14 * top_fill
        w = 2 + 9 * top_fill
        out.append(fo(f'M{x - w} {y:.1f} h{2 * w:.1f} L{x + 2} 31 h-4 z', 'amber'))
    if bottom_fill:
        y = 51 - 14 * bottom_fill
        out.append(fo(f'M{x - 11} 51 h22 q-2 {-(51 - y) * .8:.1f} -11 {-(51 - y):.1f} q-9 {(51 - y) * .2:.1f} -11 {51 - y:.1f} z', 'amber'))
    out.append(s(f'M{x} 31 v{14 if bottom_fill < 1 else 4}', 1.8, '#f4a259'))
    out.append(f(glass, None))
    return out


def clock_wedge(minutes):
    """Clock with the next `minutes` shaded, as a visual countdown."""
    import math
    a = math.radians(minutes * 6 - 90)
    x, y = 32 + 22 * math.cos(a), 34 + 22 * math.sin(a)
    large = 1 if minutes > 30 else 0
    return [c(32, 34, 24, 'white'), fo(f'M32 34 V12 A22 22 0 {large} 1 {x:.1f} {y:.1f} Z', 'red'),
            c(32, 34, 24, None), s('M32 34 V16', 3), dot(32, 34, 2.6),
            s('M32 10 v3 M56 34 h-3 M32 58 v-3 M8 34 h3', 2.5)]


def door(x=12, open_=False):
    out = [r(x, 8, 26, 50, 'brown', 2)]
    if open_:
        out = [r(x, 8, 26, 50, 'cream', 2), f(f'M{x} 8 l-8 6 v42 l8 2 z', 'brown')]
    else:
        out.append(dot(x + 21, 34, 2))
    return out


def stairs(color='lbrown'):
    return [f('M6 56 V46 h12 V36 h12 V26 h12 V16 h14 V56 Z', color)]


def flag(x, y, color):
    return [s(f'M{x} {y} V{y + 44}', 4), f(f'M{x} {y + 2} h22 l-6 8 6 8 h-22 z', color)]


def screen(x=10, y=10, w=44, h=30):
    return [r(x, y, w, h, 'lblue', 3), s(f'M{x + w / 2} {y + h} v6 M{x + w / 2 - 10} {y + h + 6} h20', 3.5)]


CARDS = [
    ('sand-timer', 'Sand timer', ['timer', 'hourglass', 'wait', 'time'],
     hourglass(.9, .15)),
    ('nearly-finished', 'Nearly finished', ['almost done', 'nearly time', 'warning', 'running out'],
     hourglass(.2, .85)),
    ('five-minutes', 'Five more minutes', ['5 minutes', 'little bit longer', 'warning'],
     clock_wedge(5)),
    ('ten-minutes', 'Ten minutes', ['10 minutes', 'in a while'],
     clock_wedge(10)),
    ('half-hour', 'Half an hour', ['30 minutes', 'half hour'],
     clock_wedge(30)),
    ('start', 'Start', ['begin', 'go', 'ready steady go'],
     flag(16, 8, 'green') + [arrow(36, 40, 56, 40, 4)]),
    ('finish-flag', 'The end', ['finish', 'end', 'last one'],
     [s('M18 8 V54', 4), r(18, 10, 30, 20, 'white', 0, 3),
      fo('M18 10 h7.5 v5 h-7.5 z M33 10 h7.5 v5 h-7.5 z M25.5 15 h7.5 v5 h-7.5 z M40.5 15 h7.5 v5 h-7.5 z M18 20 h7.5 v5 h-7.5 z M33 20 h7.5 v5 h-7.5 z M25.5 25 h7.5 v5 h-7.5 z M40.5 25 h7.5 v5 h-7.5 z', 'black'),
      r(18, 10, 30, 20, None, 0, 3), s('M10 56 h20', 4)]),
    ('pause', 'Pause', ['hold on', 'stop for now', 'wait'],
     [c(32, 32, 24, 'amber'), r(22, 20, 7, 24, 'white', 2), r(35, 20, 7, 24, 'white', 2)]),
    ('play-button', 'Carry on', ['continue', 'keep going', 'play', 'resume'],
     [c(32, 32, 24, 'green'), f('M26 20 L44 32 L26 44 Z', 'white')]),
    ('change', 'Change', ['change activity', 'swap', 'something different', 'switch'],
     [s('M14 28 a18 18 0 0 1 32 -8', 4), f('M46 10 v12 h-12 z', 'teal', 3), s('M50 36 a18 18 0 0 1 -32 8', 4), f('M18 54 v-12 h12 z', 'teal', 3)]),
    ('change-of-plan', 'Change of plan', ['plans changed', 'cancelled', 'different day', 'surprise change'],
     [r(8, 12, 36, 34, 'white', 3), r(8, 12, 36, 9, 'red', 3), s('M16 8 v8 M36 8 v8', 3.5), s('M16 30 h6 M28 30 h6 M16 38 h6', 3),
      c(46, 44, 13, 'amber'), s('M40 41 a7 7 0 0 1 12 -2 M52 47 a7 7 0 0 1 -12 2', 2.5), s('M52 35 v4 h-4 M40 53 v-4 h4', 2.5)]),
    ('question', 'Question', ['ask', 'what', 'not sure', 'wonder'],
     [c(32, 32, 24, 'lblue'), s('M24 24 a8 8 0 1 1 11 7.5 q-3 1.5 -3 5 v3', 5), dot(32, 47, 3.4)]),
    ('timetable', 'Timetable', ['schedule', 'visual timetable', 'plan', 'order', 'routine'],
     [r(16, 4, 32, 56, 'white', 4), r(21, 9, 22, 13, 'yellow', 2, 2.5), r(21, 26, 22, 13, 'lblue', 2, 2.5), r(21, 43, 22, 13, 'green', 2, 2.5)]),
    ('next-thing', 'What is next?', ['next', 'what next', 'coming up'],
     [r(6, 14, 22, 30, 'yellow', 3), arrow(30, 29, 38, 29, 3.5), r(40, 14, 20, 30, 'white', 3), s('M45 24 a5 5 0 1 1 6 5 q-1 1 -1 3', 3), dot(50, 38, 2)]),
    ('pack-away', 'Pack away', ['put away', 'tidy', 'toys away', 'clear up'],
     [f('M8 32 h48 v24 H8 z', 'lbrown'), f('M8 32 l-4 -8 h48 l4 8 z', 'amber'), r(18, 8, 12, 12, 'red', 2), c(40, 14, 6, 'blue'), arrow(24, 22, 24, 30, 3), arrow(40, 22, 40, 30, 3)]),
    ('all-done', 'All done', ['finished', 'done', 'complete', 'box'],
     [f('M8 30 h48 v26 H8 z', 'lbrown'), f('M6 22 h52 v8 H6 z', 'amber'), c(44, 16, 12, 'green'), tick(44, 16, .45, '#ffffff')]),
    ('go-out', 'Go out', ['outside', 'leave', 'going out', 'out'],
     door(14, True) + person(46, 18, .75, 'teal', 'short') + [arrow(40, 58, 60, 58, 3.5)]),
    ('come-in', 'Come in', ['inside', 'come back in', 'indoors'],
     door(34, True) + [arrow(8, 38, 26, 38, 4)] + [s('M4 58 h56', 3)]),
    ('upstairs', 'Upstairs', ['go upstairs', 'stairs', 'up'],
     stairs() + [arrow(12, 34, 34, 12, 4)]),
    ('downstairs', 'Downstairs', ['go downstairs', 'stairs', 'down'],
     [f('M58 56 V46 H46 V36 H34 V26 H22 V16 H8 V56 Z', 'lbrown'), arrow(30, 12, 52, 34, 4)]),
    ('get-in-car', 'Get in the car', ['car', 'going out', 'drive', 'trip'],
     [f('M4 44 v-10 l8 -12 h26 l10 12 h10 v10 z', 'blue'), f('M14 32 l5 -8 h8 v8 z', 'lblue', 2.5), f('M31 24 h6 l7 8 h-13 z', 'lblue', 2.5),
      c(16, 46, 6, 'dgrey'), c(46, 46, 6, 'dgrey'), arrow(60, 14, 48, 26, 3.5)]),
    ('going-home', 'Going home', ['home', 'home time', 'back home', 'go home'],
     house(22, 14, 38, 40) + [arrow(2, 44, 18, 44, 4)]),
    ('hello', 'Hello', ['hi', 'wave', 'greeting', 'good morning'],
     hand(32, 38, 1.1) + [s('M8 22 q-3 -8 2 -14 M14 22 q-2 -5 1 -9 M56 22 q3 -8 -2 -14 M50 22 q2 -5 -1 -9', 2.5)]),
    ('goodbye', 'Goodbye', ['bye', 'see you later', 'wave', 'leaving'],
     person(20, 18, .85, 'purple', 'long', legs=True) + hand(38, 24, .55) + [s('M50 12 q4 4 2 10 M55 8 q6 7 2 16', 2.5)]),
    ('stand-here', 'Stand here', ['wait here', 'spot', 'stay', 'line'],
     [e(32, 50, 26, 8, 'yellow'), f('M18 22 q-2 -12 5 -12 q7 0 5 12 l-1 14 h-8 z', 'white', 2.5), f('M36 22 q-2 -12 5 -12 q7 0 5 12 l-1 14 h-8 z', 'white', 2.5)]),
    ('walking-feet', 'Walking feet', ['walk', 'no running', 'walk nicely', 'slowly'],
     [f('M14 40 q-2 -14 6 -14 q8 0 6 14 l-1 12 h-10 z', 'lblue', 2.5), f('M38 22 q-2 -14 6 -14 q8 0 6 14 l-1 12 h-10 z', 'lblue', 2.5),
      dot(17, 22, 2), dot(21, 21, 1.8), dot(25, 22, 1.6), dot(41, 4, 2), dot(45, 3, 1.8), dot(49, 4, 1.6)]),
    ('hold-hands', 'Hold hands', ['hand in hand', 'stay close', 'together', 'safe walking'],
     person(18, 14, .8, 'teal', 'short') + person(46, 18, .7, 'amber', 'bun') + [s('M26 34 q6 4 13 0', 4)]),
    ('carpet-time', 'Carpet time', ['sit on the carpet', 'circle time', 'group time', 'sit together'],
     [e(32, 52, 28, 8, 'red')] + person(20, 26, .65, 'teal', 'short', legs=False) + person(44, 26, .65, 'purple', 'long', legs=False)),
    ('queue', 'Queue', ['wait in line', 'line', 'my turn soon', 'waiting'],
     person(12, 20, .55, 'teal', 'short') + person(28, 20, .55, 'amber', 'long') + person(44, 20, .55, 'purple', 'bun') + [arrow(4, 58, 60, 58, 3)]),
    ('free-play', 'Free play', ['choosing time', 'own choice', 'golden time', 'play time'],
     [r(6, 34, 18, 18, 'red', 2), c(38, 44, 10, 'blue'), f('M44 8 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1 z', 'yellow', 2.5), f('M8 28 l6 -18 6 18 z', 'green', 2.5)]),
    ('sticker', 'Sticker', ['reward', 'star', 'well done', 'sticker chart'],
     [c(32, 32, 24, 'yellow'), f('M32 14 l5 11 12 1 -9 8 3 12 -11 -7 -11 7 3 -12 -9 -8 12 -1 z', 'amber', 2.5)]),
    ('tv-off', 'TV off', ['screen off', 'turn off', 'switch off', 'no tv'],
     screen() + [c(32, 25, 9, 'white', 2.5), s('M32 18 v6 M27 21 a7 7 0 1 0 10 0', 2.5)]),
    ('screens-off', 'Screen time over', ['tablet off', 'phone away', 'no screens', 'devices off'],
     [r(16, 6, 32, 50, 'dgrey', 5), r(20, 12, 24, 36, 'lblue', 2, 2), c(32, 52, 2, 'white', 1.5)] + [cross(44, 44, .5)]),
    ('lights-out', 'Lights out', ['lights off', 'bedtime', 'dark', 'night'],
     [f('M22 34 a14 14 0 1 1 20 0 q-4 4 -4 10 h-12 q0 -6 -4 -10 z', 'dgrey'), r(26, 44, 12, 8, 'grey', 2, 2.5), f('M50 8 a10 10 0 1 0 8 14 a8 8 0 0 1 -8 -14 z', 'yellow', 2.5)]),
    ('bedtime', 'Bedtime', ['going to bed', 'night time', 'sleep', 'getting ready for bed'],
     house(6, 16, 40, 40, 'purple', 'lblue', 'brown') + [f('M48 6 a10 10 0 1 0 10 14 a8 8 0 0 1 -10 -14 z', 'yellow', 2.5), dot(56, 34, 1.6), dot(52, 44, 1.4)]),
    ('shoes-on', 'Shoes on', ['put shoes on', 'get ready to go'],
     [f('M6 44 V30 l14 -2 q6 8 16 8 l18 4 q6 2 6 8 v4 H6 z', 'blue'), s('M6 48 h54', 3), s('M22 32 l4 -2 M26 36 l4 -2', 2.5), arrow(46, 8, 46, 26, 3.5)]),
    ('coat-on', 'Coat on', ['put coat on', 'get ready to go out', 'jacket'],
     [f('M22 6 l10 6 10 -6 14 8 v40 h-10 v-26 l-4 30 H22 l-4 -30 v26 H8 V14 z', 'red'), s('M32 12 v42', 3), dot(28, 24, 1.6), dot(28, 34, 1.6), dot(28, 44, 1.6)]),
    ('one-more', 'One more', ['one more time', 'last one', 'once more'],
     [f('M22 60 V32 q0 -4 4 -4 V10 q0 -5 5 -5 q5 0 5 5 v18 q4 0 4 4 v4 q4 0 4 4 v6 q0 10 -8 18 z', 'skin'), s('M36 32 v4 M40 36 v4', 2.5)]),
    ('last-turn', 'Last turn', ['last go', 'final turn', 'one last time'],
     [c(12, 32, 8, 'grey'), cross(12, 32, .4, '#7d8b8c'), c(32, 32, 8, 'grey'), cross(32, 32, .4, '#7d8b8c'), c(52, 32, 10, 'amber'), arrow(52, 54, 52, 46, 3.5)]),
    ('quiet-time', 'Quiet time', ['rest time', 'calm time', 'chill out', 'downtime'],
     [f('M8 34 h48 v14 H8 z', 'purple'), f('M12 34 v-10 q0 -4 4 -4 h32 q4 0 4 4 v10 z', 'lbrown'), s('M10 48 v6 M54 48 v6', 3.5),
      f('M24 22 l8 4 8 -4 v12 l-8 4 -8 -4 z', 'white', 2.5), s('M32 26 v12', 2)]),
]
