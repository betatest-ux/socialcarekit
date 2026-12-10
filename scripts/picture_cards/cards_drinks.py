from kit import *

CATEGORY = ('drinks', 'Drinks')


def glass(color, extra=()):
    return [f('M18 10 h28 l-4 44 h-20 z', 'white'), f('M19.5 24 h25 l-2.8 30 h-19.4 z', color, 0), f('M18 10 h28 l-4 44 h-20 z', None)] + list(extra)


CARDS = [
    ('water', 'Water', ['drink', 'glass of water'], glass('lblue')),
    ('milk', 'Milk', ['drink'], [f('M20 22 l6 -10 h12 l6 10 v32 H20 z', 'white'), r(24, 6, 16, 6, 'blue', 1, 2.5), r(20, 30, 24, 12, 'lblue', 0, 2.5)]),
    ('juice', 'Juice', ['orange juice', 'apple juice', 'drink'], glass('orange', [s('M40 6 L34 30', 3)])),
    ('squash', 'Squash', ['diluted', 'cordial', 'drink'], glass('pink')),
    ('tea', 'Tea', ['cuppa', 'hot drink'], cup(14, 24, 30, 26, 'lbrown') + [s('M22 18 q-3 -4 0 -8 M30 18 q-3 -4 0 -8', 2.5), r(8, 50, 44, 5, 'white', 2, 2.5)]),
    ('hot-chocolate', 'Hot chocolate', ['cocoa', 'hot drink'], cup(14, 24, 30, 26, 'brown') + [c(24, 22, 4, 'white', 2), c(32, 21, 4, 'pink', 2), s('M22 14 q-3 -3 0 -6 M32 14 q-3 -3 0 -6', 2.5)]),
    ('smoothie', 'Smoothie', ['milkshake', 'drink'], glass('pink', [s('M38 4 L32 30', 3), c(40, 12, 4, 'red', 2)])),
    ('fizzy-drink', 'Fizzy drink', ['pop', 'soda', 'can', 'cola', 'lemonade'], [r(20, 10, 24, 44, 'red', 6), s('M20 18 h24 M20 46 h24', 2.5), s('M26 28 q6 4 12 0', 3, '#ffffff')]),
    ('bottle', 'Water bottle', ['bottle', 'drink'], [r(24, 6, 16, 6, 'blue', 2, 2.5), f('M22 16 q0 -4 4 -4 h12 q4 0 4 4 v38 q0 4 -4 4 H26 q-4 0 -4 -4 z', 'lblue')]),
    ('cup', 'Cup', ['beaker', 'drink'], cup(16, 16, 28, 36, 'amber')),
    ('straw', 'Straw', ['drink with straw'], glass('lblue', [s('M36 2 L30 34', 3.5, '#e4572e')])),
]
