from kit import *

CATEGORY = ('clothes', 'Clothes')

TSHIRT = 'M20 10 l8 5 h8 l8 -5 l14 10 -6 9 -6 -3 v26 H18 V26 l-6 3 -6 -9 z'

CARDS = [
    ('t-shirt', 'T-shirt', ['top', 'tee'], [f(TSHIRT, 'blue')]),
    ('jumper', 'Jumper', ['sweater', 'hoodie', 'top'], [f('M20 10 l8 5 h8 l8 -5 l12 8 4 30 h-8 l-2 -22 v28 H18 V26 l-2 22 H8 l4 -30 z', 'red'), s('M18 50 h28', 2.5)]),
    ('trousers', 'Trousers', ['pants', 'jeans', 'joggers'], [f('M18 8 h28 l4 48 h-12 l-6 -32 -6 32 H14 z', 'blue'), s('M18 14 h28', 2.5)]),
    ('shorts', 'Shorts', [], [f('M14 16 h36 l4 28 h-16 l-6 -14 -6 14 H10 z', 'green'), s('M14 22 h36', 2.5)]),
    ('skirt', 'Skirt', [], [f('M22 14 h20 l12 36 H10 z', 'purple'), s('M22 20 h20', 2.5)]),
    ('dress', 'Dress', [], [f('M24 8 h16 l-2 12 l12 34 H14 l12 -34 z', 'pink'), s('M26 22 h12', 2.5)]),
    ('pants', 'Pants', ['underwear', 'knickers', 'boxers'], [f('M10 18 h44 v10 q-10 4 -14 18 h-16 q-4 -14 -14 -18 z', 'lblue')]),
    ('socks', 'Socks', [], [f('M16 8 h12 v26 l6 8 q4 8 -4 10 l-14 -6 z', 'amber'), f('M34 8 h12 v26 l6 8 q4 8 -4 10 l-14 -6 z', 'teal')]),
    ('shoes', 'Shoes', ['shoe'], [f('M6 44 q0 -14 12 -14 h8 l6 8 q16 2 24 8 v6 H6 z', 'brown'), s('M6 48 H56', 3)]),
    ('trainers', 'Trainers', ['sneakers', 'pumps', 'PE shoes'], [f('M6 44 q0 -16 12 -16 l8 2 6 8 q16 2 24 8 v8 H6 z', 'white'), s('M18 34 l4 4 M22 32 l4 4', 2.5), r(6, 48, 50, 6, 'red', 2, 2.5)]),
    ('coat', 'Coat', ['jacket'], [f('M22 8 l10 6 10 -6 l12 8 2 38 h-10 l-1 -22 V56 H19 V32 l-1 22 H8 l2 -38 z', 'green'), s('M32 14 v42', 3), dot(36, 26, 1.6), dot(36, 36, 1.6)]),
    ('hat', 'Hat', ['woolly hat', 'beanie'], [f('M12 40 a20 22 0 0 1 40 0 z', 'red'), r(10, 40, 44, 8, 'white', 3), c(32, 16, 5, 'white', 2.5)]),
    ('cap', 'Cap', ['baseball cap', 'sun hat'], [f('M14 36 a18 18 0 0 1 36 0 z', 'blue'), f('M44 36 h16 q0 6 -8 6 H44 z', 'blue')]),
    ('gloves', 'Gloves', ['mittens'], [f('M12 54 V26 q0 -10 8 -10 q8 0 8 10 v6 l4 -4 q4 -2 5 2 l-7 10 v14 z', 'purple'), r(10, 48, 20, 8, 'white', 2, 2.5), g([f('M12 54 V26 q0 -10 8 -10 q8 0 8 10 v6 l4 -4 q4 -2 5 2 l-7 10 v14 z', 'purple'), r(10, 48, 20, 8, 'white', 2, 2.5)], 'translate(64 0) scale(-1 1) translate(4 0)')]),
    ('scarf', 'Scarf', [], [f('M12 18 q20 -10 40 0 v8 q-20 -10 -40 0 z', 'red'), f('M34 24 h10 v30 h-10 z', 'red'), s('M34 50 h10', 2.5, '#ffffff')]),
    ('wellies', 'Wellies', ['wellington boots', 'boots', 'rain boots'], [f('M12 10 h14 v34 h8 q4 0 4 6 v4 H12 z', 'green'), f('M38 10 h14 v34 h4 q4 0 4 6 v4 H38 z', 'green')]),
    ('swimming-costume', 'Swimming costume', ['swimsuit', 'trunks', 'swimwear'], [f('M22 8 v10 q10 6 20 0 V8 l6 2 -2 24 q2 14 -6 20 h-16 q-8 -6 -6 -20 l-2 -24 z', 'blue')]),
    ('school-uniform', 'School uniform', ['uniform', 'blazer', 'tie'], [f('M22 8 l10 6 10 -6 l12 8 2 38 H8 l2 -38 z', 'dgrey'), f('M28 12 h8 l-4 4 z', 'white', 2), f('M32 16 l-3 4 3 18 3 -18 z', 'red', 2)]),
    ('pyjama-top', 'Nightwear', ['nightie', 'dressing gown'], [f('M22 8 l10 4 10 -4 l12 8 2 38 H8 l2 -38 z', 'lblue'), s('M22 8 l10 20 10 -20 M14 36 h36', 2.5)]),
    ('sunglasses', 'Sunglasses', ['sun', 'shades'], [r(8, 26, 20, 14, 'black', 6), r(36, 26, 20, 14, 'black', 6), s('M28 30 q4 -3 8 0', 3)]),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('hoodie', 'Hoodie', ['hooded top', 'sweatshirt', 'jumper'], [f('M24 12 q8 -10 16 0 l14 6 6 22 -8 2 -4 -10 v28 H16 V32 l-4 10 -8 -2 6 -22 z', 'green'), f('M24 12 q8 8 16 0', 'none', 3), r(22, 38, 20, 10, 'dgreen', 3, 2.5), s('M30 16 v8 M34 16 v8', 2)]),
    ('vest', 'Vest', ['top', 'underwear', 'vest top'], [f('M20 8 h6 q2 10 6 10 q4 0 6 -10 h6 v12 q6 4 6 12 v24 H14 V32 q0 -8 6 -12 z', 'white')]),
    ('sandals', 'Sandals', ['summer shoes', 'flip flops'], [e(20, 34, 10, 22, 'lbrown'), e(44, 34, 10, 22, 'lbrown'), s('M12 26 q8 6 16 0 M36 26 q8 6 16 0 M14 38 h12 M38 38 h12', 3.5, '#a86b3c')]),
    ('slippers', 'Slippers', ['indoor shoes', 'bedtime'], [f('M4 44 q0 -14 14 -16 h12 q20 0 26 10 q4 8 -4 10 H8 q-4 0 -4 -4 z', 'pink'), f('M28 28 q16 0 24 10 q-12 2 -24 -2 z', 'purple', 2.5), c(50, 32, 4, 'white', 2.5)]),
    ('dressing-gown', 'Dressing gown', ['robe', 'bathrobe', 'bedtime'], [f('M22 6 l10 10 10 -10 12 6 4 30 -8 0 -2 -16 v34 H16 V26 l-2 16 -8 0 4 -30 z', 'lblue'), s('M22 6 l14 24 v28 M16 34 h32', 3), s('M30 34 l-4 10 M34 34 l4 10', 2.5)]),
    ('boots', 'Boots', ['winter boots', 'walking boots'], [f('M10 8 h18 v30 l14 4 q8 2 8 10 v4 H10 z', 'brown'), s('M10 50 h40', 3), s('M14 16 h10 M14 24 h10 M14 32 h10', 2.5)]),
]
