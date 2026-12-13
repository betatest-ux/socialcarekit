from kit import *

CATEGORY = ('animals', 'Animals')

CARDS = [
    ('dog', 'Dog', ['puppy', 'pet'], [e(32, 46, 16, 11, 'lbrown'), c(32, 26, 13, 'lbrown'), f('M19 18 q-8 4 -6 16 q6 -2 8 -8 z M45 18 q8 4 6 16 q-6 -2 -8 -8 z', 'brown', 2.5), dot(27, 24, 1.8), dot(37, 24, 1.8), e(32, 31, 3.5, 2.5, 'black', 0), s('M28 35 q4 3 8 0', 2)]),
    ('cat', 'Cat', ['kitten', 'pet'], [e(32, 46, 15, 11, 'grey'), c(32, 26, 12, 'grey'), f('M22 18 l-2 -12 10 8 z M42 18 l2 -12 -10 8 z', 'grey', 2.5), dot(27, 25, 1.8), dot(37, 25, 1.8), f('M30 30 h4 l-2 2 z', 'pink', 1.5), s('M18 30 h-8 M18 33 l-7 3 M46 30 h8 M46 33 l7 3', 2)]),
    ('rabbit', 'Rabbit', ['bunny', 'pet'], [e(32, 46, 14, 11, 'white'), c(32, 30, 10, 'white'), e(26, 12, 4, 11, 'white', 2.5), e(38, 12, 4, 11, 'white', 2.5), dot(28, 29, 1.6), dot(36, 29, 1.6), f('M30 33 h4 l-2 2 z', 'pink', 1.5)]),
    ('fish-pet', 'Goldfish', ['fish', 'pet'], [c(32, 34, 22, 'lblue'), f('M18 34 q10 -10 20 0 q-10 10 -20 0 z', 'orange', 2.5), f('M38 34 l8 -6 v12 z', 'orange', 2.5), dot(24, 33, 1.6)]),
    ('bird', 'Bird', ['birds', 'robin'], [e(30, 36, 16, 12, 'blue'), c(42, 24, 9, 'blue'), f('M50 24 l8 2 -8 3 z', 'amber', 2), dot(44, 22, 1.6), f('M14 34 l-10 -4 4 10 z', 'blue', 2.5), s('M28 48 v8 M34 48 v8', 2.5)]),
    ('horse', 'Horse', ['pony', 'riding'], [f('M18 24 q8 -16 22 -12 l8 -6 2 10 q6 6 4 16 l-4 2 q-4 -6 -10 -6 q-4 10 -4 20 h-8 q0 -14 -4 -20 q-6 4 -6 14 h-8 q0 -14 8 -18 z', 'brown'), dot(44, 18, 1.6)]),
    ('cow', 'Cow', ['farm'], [e(32, 34, 20, 16, 'white'), e(24, 30, 6, 5, 'black', 0), e(40, 40, 5, 4, 'black', 0), e(32, 44, 10, 6, 'pink', 2.5), dot(28, 44, 1.4), dot(36, 44, 1.4), s('M14 20 l-6 -6 M50 20 l6 -6', 3)]),
    ('sheep', 'Sheep', ['lamb', 'farm'], [c(22, 30, 8, 'white'), c(32, 24, 8, 'white'), c(42, 30, 8, 'white'), c(30, 36, 9, 'white'), c(40, 38, 8, 'white'), c(14, 38, 7, 'dgrey'), dot(12, 37, 1.3, '#ffffff'), s('M24 46 v10 M36 46 v10', 3)]),
    ('pig', 'Pig', ['farm', 'piggy'], [c(32, 34, 20, 'pink'), e(32, 40, 8, 6, 'pink', 2.5), dot(29, 40, 1.4), dot(35, 40, 1.4), dot(25, 28, 1.8), dot(39, 28, 1.8), f('M16 20 l-2 -10 10 6 z M48 20 l2 -10 -10 6 z', 'pink', 2.5)]),
    ('duck', 'Duck', ['ducks', 'pond'], [e(30, 40, 20, 12, 'yellow'), c(42, 22, 9, 'yellow'), f('M50 22 l10 2 -10 4 z', 'orange', 2), dot(44, 20, 1.6), s('M2 56 q6 -4 12 0 t12 0 t12 0 t12 0 t12 0', 3, '#6fa8dc')]),
    ('butterfly', 'Butterfly', ['insect', 'bug'], [f('M32 32 q-14 -24 -24 -14 q-4 10 24 14 z', 'purple'), f('M32 32 q14 -24 24 -14 q4 10 -24 14 z', 'purple'), f('M32 32 q-16 4 -18 14 q8 6 18 -14 z', 'pink'), f('M32 32 q16 4 18 14 q-8 6 -18 -14 z', 'pink'), s('M32 18 V48 M32 18 l-4 -8 M32 18 l4 -8', 3)]),
    ('spider', 'Spider', ['bug', 'insect'], [c(32, 34, 10, 'black'), c(32, 20, 6, 'black'), s('M24 30 l-14 -8 M24 34 h-16 M24 38 l-14 8 M26 42 l-8 12 M40 30 l14 -8 M40 34 h16 M40 38 l14 8 M38 42 l8 12', 3)]),
    ('lion', 'Lion', ['zoo', 'big cat'], [c(32, 32, 24, 'amber'), c(32, 34, 14, 'yellow'), dot(27, 31, 1.8), dot(37, 31, 1.8), e(32, 38, 3, 2, 'brown', 0), s('M28 42 q4 3 8 0', 2)]),
    ('elephant', 'Elephant', ['zoo'], [e(30, 32, 20, 16, 'grey'), e(16, 28, 8, 12, 'grey', 2.5), s('M44 34 q8 6 4 18 h4', 6, '#0f5257'), s('M44 34 q8 6 4 18 h4', 3, '#c9d3d3'), dot(40, 28, 1.8), s('M20 46 v10 M36 46 v10', 5)]),
    ('monkey', 'Monkey', ['zoo', 'ape'], [c(14, 28, 6, 'brown', 2.5), c(50, 28, 6, 'brown', 2.5), c(32, 30, 16, 'brown'), e(32, 36, 10, 8, 'lbrown', 2.5), dot(27, 26, 1.8), dot(37, 26, 1.8), s('M28 38 q4 3 8 0', 2)]),
    ('dinosaur', 'Dinosaur', ['dino', 'T-rex'], [f('M8 54 q4 -20 18 -22 l8 -12 q4 -10 14 -8 l6 4 -2 6 h-6 l-4 12 q8 6 6 20 h-6 l-2 -8 -8 2 v6 h-6 l-2 -10 q-8 8 -16 10 z', 'green'), dot(48, 18, 1.6)]),
    ('bug', 'Bug', ['ladybird', 'insect', 'creepy crawly'], [c(32, 36, 18, 'red'), s('M32 18 V54', 3), c(32, 18, 7, 'black'), dot(24, 30, 2.8), dot(40, 30, 2.8), dot(24, 42, 2.8), dot(40, 42, 2.8)]),
    ('snail', 'Snail', ['slow'], [c(36, 34, 14, 'amber'), s('M36 34 m-6 0 a6 6 0 1 1 6 6', 2.5), f('M6 50 h48 q4 0 4 -4 H14 q-4 -10 -2 -18', 'lbrown', 2.5), s('M12 28 l-4 -8 M16 28 l0 -9', 2.5)]),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('hamster', 'Hamster', ['guinea pig', 'pet', 'small pet'], [e(32, 38, 22, 16, 'lbrown'), c(18, 24, 5, 'lbrown', 2.5), c(46, 24, 5, 'lbrown', 2.5), e(32, 42, 12, 8, 'cream', 0), dot(25, 34, 2), dot(39, 34, 2), dot(32, 40, 2, '#f7b5c4')]),
    ('frog', 'Frog', ['pond', 'toad'], [e(32, 40, 22, 14, 'green'), c(20, 24, 7, 'green'), c(44, 24, 7, 'green'), c(20, 23, 3, 'white', 2), c(44, 23, 3, 'white', 2), dot(20, 23, 1.4), dot(44, 23, 1.4), s('M22 42 q10 6 20 0', 2.5)]),
    ('bee', 'Bee', ['insect', 'buzz', 'sting'], [e(24, 18, 9, 7, 'lblue', 2.5), e(40, 18, 9, 7, 'lblue', 2.5), e(32, 38, 18, 13, 'yellow'), s('M26 26 v24 M38 26 v24', 4), c(14, 36, 6, 'black', 2.5), f('M50 38 l8 0 -8 4 z', 'black', 2)]),
    ('owl', 'Owl', ['bird', 'night'], [e(32, 36, 20, 22, 'brown'), c(24, 28, 7, 'white'), c(40, 28, 7, 'white'), dot(24, 28, 2.6), dot(40, 28, 2.6), f('M30 34 l2 6 2 -6 z', 'orange', 2), f('M14 18 l4 -10 6 6 z M50 18 l-4 -10 -6 6 z', 'brown', 2.5), e(32, 48, 10, 8, 'lbrown', 0)]),
    ('penguin', 'Penguin', ['bird', 'cold', 'zoo'], [e(32, 34, 16, 24, 'black'), e(32, 38, 10, 18, 'white', 0), c(27, 22, 2, 'white', 0), c(37, 22, 2, 'white', 0), dot(27, 22, 1.2), dot(37, 22, 1.2), f('M29 27 l3 4 3 -4 z', 'orange', 2), f('M24 58 h8 M32 58 h8', 'orange'), s('M24 58 h6 M34 58 h6', 3.5, '#f28c28')]),
    ('giraffe', 'Giraffe', ['zoo', 'safari'], [f('M36 8 h8 q4 0 4 4 v4 l-6 2 -2 28 h-10 l2 -28 z', 'yellow'), e(28, 46, 18, 8, 'yellow'), s('M14 52 v8 M22 52 v8 M34 52 v8 M42 52 v8', 3.5), dot(42, 12, 1.6), s('M38 8 v-4 M42 8 v-4', 2.5), co(26, 46, 2.5, 'brown'), co(36, 44, 2.5, 'brown'), co(38, 26, 2, 'brown'), co(36, 36, 2, 'brown')]),
    ('bear', 'Bear', ['teddy', 'teddy bear', 'zoo'], [c(18, 16, 7, 'brown'), c(46, 16, 7, 'brown'), c(32, 34, 22, 'brown'), e(32, 42, 10, 8, 'lbrown', 2.5), dot(24, 30, 2.2), dot(40, 30, 2.2), e(32, 38, 3.5, 2.5, 'black', 0), s('M28 45 q4 3 8 0', 2)]),
    ('chicken-animal', 'Chicken', ['hen', 'farm', 'eggs'], [e(30, 38, 18, 16, 'white'), c(42, 22, 9, 'white'), f('M50 22 l8 2 -8 3 z', 'orange', 2), f('M40 13 q2 -6 4 0 q2 -6 4 0 z', 'red', 2), dot(44, 20, 1.6), s('M26 54 v6 M34 54 v6', 3, '#f28c28')]),
    ('fox', 'Fox', ['animal', 'woods'], [f('M10 10 l12 10 h20 l12 -10 -2 22 q-8 20 -20 22 q-12 -2 -20 -22 z', 'orange'), f('M22 38 q10 14 20 0 q-10 6 -20 0 z', 'white', 2), dot(24, 30, 2), dot(40, 30, 2), dot(32, 44, 2.6)]),
]
