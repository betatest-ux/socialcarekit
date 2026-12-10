from kit import *

CATEGORY = ('home', 'Around the house')

CARDS = [
    ('bed', 'Bed', ['bedroom', 'go to bed'], [s('M6 52 V22 M6 40 H58 V52', 4), r(10, 32, 46, 8, 'white', 2), f('M10 30 q0 -6 8 -6 h4 v8 h-12 z', 'white', 2.5), f('M24 26 h32 v12 H24 z', 'blue', 2.5)]),
    ('chair', 'Chair', ['seat', 'sit'], [s('M18 8 V56 M46 32 V56 M18 32 v24', 4), r(14, 28, 36, 6, 'lbrown', 2), r(16, 8, 6, 22, 'lbrown', 2, 2.5)]),
    ('table', 'Table', ['dining table', 'desk'], [r(6, 22, 52, 8, 'lbrown', 2), s('M12 30 V56 M52 30 V56', 4)]),
    ('sofa', 'Sofa', ['settee', 'couch'], [f('M6 34 q0 -6 6 -6 h40 q6 0 6 6 v14 H6 z', 'teal'), r(14, 20, 36, 14, 'teal', 4), s('M10 48 v6 M54 48 v6', 3)]),
    ('door', 'Door', ['open the door', 'close the door'], [r(16, 6, 32, 52, 'lbrown', 2), dot(42, 34, 2.5), r(22, 12, 20, 16, None, 1, 2), r(22, 34, 20, 18, None, 1, 2)]),
    ('window', 'Window', ['open window'], [r(10, 8, 44, 48, 'lblue', 3), s('M32 8 v48 M10 32 h44', 3.5)]),
    ('lights', 'Lights', ['light', 'lamp', 'lights on', 'lights off'], [s('M32 4 v10', 3), f('M18 30 a14 14 0 0 1 28 0 z', 'amber'), f('M28 30 h8 v4 h-8 z', 'yellow', 2), s('M20 40 l-4 6 M32 42 v8 M44 40 l4 6', 3, '#c97b2d')]),
    ('washing-machine', 'Washing machine', ['laundry', 'wash clothes'], [r(10, 6, 44, 52, 'white', 4), s('M10 16 h44', 3), c(32, 37, 13, 'lblue'), dot(18, 11, 1.8), dot(24, 11, 1.8)]),
    ('laundry', 'Laundry', ['washing', 'dirty clothes', 'clean clothes'], [f('M12 22 h40 l-4 34 H16 z', 'lbrown'), s('M16 30 h32 M17 38 h30 M18 46 h28', 2), f('M22 22 l6 -10 8 6 6 -6 2 10 z', 'blue', 2.5)]),
    ('hoover', 'Hoover', ['vacuum', 'hoovering', 'cleaning'], [s('M30 4 h10 M35 4 V20', 4), r(24, 18, 22, 30, 'red', 6), r(29, 24, 12, 14, 'lblue', 3, 2.5), r(16, 48, 38, 8, 'dgrey', 3), s('M12 58 h46', 3)]),
    ('wash-up', 'Washing up', ['dishes', 'washing dishes', 'sink'], [r(8, 30, 48, 22, 'grey', 3), e(28, 30, 12, 4, 'white', 2.5), s('M48 30 V14 a4 4 0 0 0 -8 0', 3), c(18, 26, 3, 'white', 2), c(24, 22, 2.5, 'white', 2)]),
    ('fridge', 'Fridge', ['freezer', 'kitchen'], [r(14, 4, 36, 56, 'white', 4), s('M14 24 h36 M20 12 v6 M20 30 v10', 3)]),
    ('cupboard', 'Cupboard', ['drawers', 'wardrobe'], [r(10, 8, 44, 48, 'lbrown', 3), s('M32 8 v48', 3), dot(28, 32, 2), dot(36, 32, 2)]),
    ('bin', 'Bin', ['rubbish', 'throw away', 'recycling'], [f('M14 18 h36 l-4 40 H18 z', 'dgreen'), r(10, 12, 44, 6, 'dgreen', 2), s('M26 26 v24 M32 26 v24 M38 26 v24', 2.5)]),
    ('keys', 'Keys', ['key', 'lock'], [c(20, 22, 10, 'yellow'), c(20, 22, 4, 'white', 2), s('M28 28 L52 52 M42 42 l6 -6 M48 48 l6 -6', 4)]),
    ('bag', 'Bag', ['handbag', 'pack bag'], [f('M12 26 h40 l-4 30 H16 z', 'purple'), s('M22 26 q0 -14 10 -14 q10 0 10 14', 3.5)]),
    ('suitcase', 'Pack a bag', ['suitcase', 'packing', 'overnight'], [r(10, 18, 44, 36, 'amber', 5), s('M24 18 v-6 h16 v6', 3.5), s('M22 18 v36 M42 18 v36', 2.5)]),
    ('blanket', 'Blanket', ['duvet', 'cover', 'cosy'], [f('M8 14 h48 v40 l-6 -4 -6 4 -6 -4 -6 4 -6 -4 -6 4 -6 -4 -6 4 z', 'purple'), s('M8 26 h48 M8 38 h48', 2.5, '#ffffff')]),
    ('pillow', 'Pillow', ['cushion'], [f('M8 20 q24 -8 48 0 q4 12 0 24 q-24 8 -48 0 q-4 -12 0 -24 z', 'white')]),
    ('money', 'Money', ['cash', 'pay', 'pound', 'notes'], [r(6, 18, 44, 26, 'green', 3), c(28, 31, 7, 'lblue', 2.5), c(48, 44, 10, 'yellow'), c(48, 44, 6, None, 2)]),
    ('phone-charger', 'Charger', ['charge', 'battery', 'plug'], [r(10, 18, 34, 28, 'white', 3), s('M18 18 V8 M34 18 V8', 4), s('M27 46 v10', 4), f('M28 24 l-6 10 h6 l-2 8 8 -12 h-6 l2 -6 z', 'yellow', 2)]),
    ('pet', 'Pet', ['dog', 'cat', 'animal'], [e(32, 44, 16, 12, 'lbrown'), c(32, 24, 12, 'lbrown'), f('M22 16 l-4 -10 10 6 z M42 16 l4 -10 -10 6 z', 'lbrown', 2.5), dot(27, 22, 1.8), dot(37, 22, 1.8), e(32, 28, 3, 2, 'black', 0)]),
]
