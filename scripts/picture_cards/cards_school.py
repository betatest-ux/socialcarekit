from kit import *

CATEGORY = ('school', 'School & learning')

CARDS = [
    ('pencil', 'Pencil', ['write', 'draw'], [g([r(-5, -24, 10, 40, 'yellow', 1), f('M-5 16 L0 26 L5 16 z', 'cream', 2.5), r(-5, -28, 10, 6, 'pink', 1, 2.5)], 'translate(32 32) rotate(35)')]),
    ('pen', 'Pen', ['write', 'biro'], [g([r(-4, -26, 8, 42, 'blue', 2), f('M-4 16 L0 26 L4 16 z', 'grey', 2.5), s('M4 -22 h4 v14', 2.5)], 'translate(32 32) rotate(35)')]),
    ('book', 'Book', ['exercise book', 'workbook'], [r(14, 8, 36, 48, 'red', 3), r(18, 12, 28, 40, 'white', 1, 0), s('M22 22 h20 M22 30 h20 M22 38 h14', 2.5), r(14, 8, 36, 48, None, 3)]),
    ('school-bag', 'School bag', ['bag', 'backpack', 'rucksack'], [s('M24 14 a8 8 0 0 1 16 0', 3.5), r(14, 14, 36, 42, 'blue', 8), r(20, 36, 24, 14, 'lblue', 3, 2.5)]),
    ('scissors', 'Scissors', ['cut', 'cutting'], [c(18, 46, 7, 'red', 3), c(34, 50, 7, 'red', 3), s('M22 40 L50 10 M30 44 L48 18', 4)]),
    ('glue', 'Glue', ['glue stick', 'stick'], [r(22, 22, 20, 34, 'purple', 3), r(24, 10, 16, 12, 'white', 3), r(22, 30, 20, 10, 'white', 1, 2)]),
    ('ruler', 'Ruler', ['measure'], [g([r(-26, -7, 52, 14, 'yellow', 2), s('M-20 -7 v5 M-12 -7 v8 M-4 -7 v5 M4 -7 v8 M12 -7 v5 M20 -7 v8', 2)], 'translate(32 32) rotate(-30)')]),
    ('classroom', 'Classroom', ['lesson', 'class', 'learning'], [r(8, 6, 48, 26, 'dgreen', 2), s('M14 14 h16 M14 22 h24', 2.5, '#ffffff'), r(10, 42, 18, 4, 'lbrown', 1, 2.5), r(36, 42, 18, 4, 'lbrown', 1, 2.5), s('M12 46 v10 M26 46 v10 M38 46 v10 M52 46 v10', 3)]),
    ('homework', 'Homework', ['study', 'revise', 'revision'], [r(10, 14, 34, 42, 'white', 2), s('M16 24 h22 M16 32 h22 M16 40 h14', 2.5), g([r(-4, -20, 8, 34, 'yellow', 1), f('M-4 14 L0 22 L4 14 z', 'cream', 2.5)], 'translate(48 30) rotate(30)')]),
    ('writing', 'Writing', ['write', 'handwriting'], [r(8, 10, 40, 46, 'white', 2), s('M14 22 q4 -6 8 0 t8 0 t8 0 M14 34 q4 -6 8 0 t8 0', 2.5, '#6fa8dc'), g([r(-4, -20, 8, 30, 'blue', 2), f('M-4 10 L0 18 L4 10 z', 'grey', 2.5)], 'translate(50 36) rotate(30)')]),
    ('maths', 'Maths', ['numbers', 'sums', 'counting'], [r(8, 8, 48, 48, 'cream', 4), s('M18 20 h10 M23 15 v10 M36 20 h10 M18 40 l8 8 M26 40 l-8 8 M36 42 h10 M36 47 h10', 3.5)]),
    ('numbers', 'Numbers', ['count', '123'], [r(6, 14, 16, 36, 'red', 3), s('M12 22 l4 -4 v26', 3, '#ffffff'), r(24, 14, 16, 36, 'blue', 3), s('M28 22 q4 -6 8 0 q0 6 -8 16 h8', 3, '#ffffff'), r(42, 14, 16, 36, 'green', 3), s('M46 20 h8 l-6 8 q8 0 6 8 q-2 6 -8 4', 3, '#ffffff')]),
    ('letters', 'Letters', ['alphabet', 'ABC', 'phonics', 'spelling'], [r(6, 14, 16, 36, 'amber', 3), s('M10 42 l4 -20 4 20 M11 36 h6', 3, '#ffffff'), r(24, 14, 16, 36, 'purple', 3), s('M28 22 v20 h4 q6 0 6 -5 q0 -5 -6 -5 h-4 h3 q5 0 5 -5 q0 -5 -5 -5 z', 2.5, '#ffffff'), r(42, 14, 16, 36, 'teal', 3), s('M54 24 q-2 -4 -6 -2 q-4 2 -4 10 q0 8 4 10 q4 2 6 -2', 3, '#ffffff')]),
    ('assembly', 'Assembly', ['hall', 'whole school'], [r(20, 6, 24, 14, 'amber', 2)] + person(12, 36, .5, 'blue', 'short') + person(26, 36, .5, 'green', 'long') + person(40, 36, .5, 'purple', 'short') + person(54, 36, .5, 'red', 'bun')),
    ('playtime', 'Playtime', ['break time', 'recess', 'playground'], [c(16, 44, 8, 'red')] + person(40, 14, .8, 'amber', 'short') + [s('M16 34 q8 -14 18 -10', 2.5, dash='3 4')]),
    ('lunch', 'Lunch', ['lunchtime', 'dinner time', 'packed lunch', 'lunch box'], [r(8, 22, 48, 32, 'blue', 4), s('M8 32 h48', 3), r(26, 16, 12, 6, 'blue', 2, 2.5), c(20, 42, 5, 'red', 2), r(32, 38, 16, 10, 'cream', 2, 2)]),
    ('pe', 'PE', ['sport', 'exercise', 'games', 'P.E.'], [c(18, 42, 10, 'red'), s('M10 38 q8 4 16 0', 2.5, '#ffffff')] + person(42, 12, .8, 'blue', 'short')),
    ('home-time', 'Home time', ['end of school', 'go home', 'pick up'], house(4, 18, 34, 34, 'red') + [c(50, 18, 10, 'white'), s('M50 12 v6 l4 3', 2.5), arrow(42, 50, 58, 50)]),
    ('test', 'Test', ['exam', 'quiz'], [r(10, 6, 44, 52, 'white', 2), s('M18 18 h20 M18 30 h20 M18 42 h20', 2.5), tick(46, 18, .3), tick(46, 30, .3), cross(46, 42, .3)]),
    ('trip', 'School trip', ['outing', 'visit', 'trip'], [r(8, 14, 48, 30, 'yellow', 6), r(12, 18, 12, 10, 'lblue', 1, 2), r(26, 18, 12, 10, 'lblue', 1, 2), r(40, 18, 12, 10, 'lblue', 1, 2), c(18, 46, 5, 'dgrey'), c(46, 46, 5, 'dgrey'), f('M50 2 l4 8 -8 0 z', 'green', 2)]),
    ('quiet-work', 'Quiet work', ['independent work', 'work on my own', 'concentrate'], [r(8, 36, 48, 6, 'lbrown', 2), r(18, 24, 24, 12, 'white', 1, 2.5), c(32, 14, 7, 'skin', 2.5), f('M50 8 h10 v10 h-10 z', 'white', 2), s('M53 13 h4', 2)]),
    ('hands-up', 'Hands up', ['put your hand up', 'answer', 'question'], person(30, 24, .85, 'green', 'short') + [s('M40 32 L48 8', 4), c(48, 6, 4, 'skin', 2.5)]),
    ('line-up', 'Line up', ['queue', 'line'], person(12, 22, .55, 'blue', 'short') + person(26, 22, .55, 'red', 'long') + person(40, 22, .55, 'green', 'short') + person(54, 22, .55, 'purple', 'bun')),
    ('computer-lesson', 'Computing', ['ICT', 'IT', 'coding'], [r(10, 10, 44, 30, 'black', 3), r(14, 14, 36, 22, 'lblue', 1, 2), s('M22 22 l-4 3 4 3 M42 22 l4 3 -4 3 M34 20 l-4 10', 2.5), f('M6 46 h52 l-4 8 H10 z', 'grey')]),
    ('science', 'Science', ['experiment', 'lab'], [f('M26 8 h12 v14 l14 26 q2 6 -4 6 H16 q-6 0 -4 -6 l14 -26 z', 'white'), f('M18 40 h28 l4 8 q0 4 -4 4 H18 q-4 0 -4 -4 z', 'green', 2.5), c(30, 46, 2, 'white', 1.5), c(38, 44, 2.5, 'white', 1.5)]),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('register', 'Register', ['registration', 'here', 'attendance', 'morning register'], [r(14, 8, 36, 50, 'white', 3), r(24, 4, 16, 8, 'grey', 2), tick(22, 22, .3), tick(22, 34, .3), tick(22, 46, .3), s('M28 22 h14 M28 34 h14 M28 46 h14', 3)]),
    ('coat-peg', 'Coat peg', ['hang up coat', 'cloakroom', 'peg'], [r(4, 6, 56, 8, 'lbrown', 2), s('M20 14 v6 q0 4 4 4 M44 14 v6 q0 4 4 4', 3), f('M12 24 h18 l4 32 H8 z', 'red'), f('M36 24 h18 l4 32 H32 z', 'blue')]),
    ('whiteboard', 'Whiteboard', ['board', 'look at the board', 'interactive whiteboard'], [r(6, 8, 52, 36, 'white', 3), s('M14 18 q6 -6 12 0 t12 0 M14 30 h24', 3, '#6fa8dc'), s('M24 44 l-6 14 M40 44 l6 14', 3.5), r(44, 26, 10, 4, 'red', 1, 2)]),
    ('calculator', 'Calculator', ['maths', 'sums', 'numbers'], [r(14, 4, 36, 56, 'dgrey', 5), r(18, 9, 28, 12, 'lblue', 2, 2), r(18, 26, 7, 6, 'white', 1, 2), r(28.5, 26, 7, 6, 'white', 1, 2), r(39, 26, 7, 6, 'amber', 1, 2), r(18, 36, 7, 6, 'white', 1, 2), r(28.5, 36, 7, 6, 'white', 1, 2), r(39, 36, 7, 6, 'amber', 1, 2), r(18, 46, 7, 6, 'white', 1, 2), r(28.5, 46, 7, 6, 'white', 1, 2), r(39, 46, 7, 6, 'green', 1, 2)]),
    ('rubber', 'Rubber', ['eraser', 'rub out', 'mistake'], [g([r(-20, -9, 40, 18, 'pink', 3), r(6, -9, 14, 18, 'blue', 3)], 'translate(32 30) rotate(-20)'), s('M10 52 q6 4 12 0 q6 -4 12 0', 2.5, '#c9d3d3')]),
    ('sharpener', 'Sharpener', ['pencil sharpener', 'sharpen'], [r(30, 20, 26, 22, 'red', 3), c(38, 31, 4, 'white', 2.5), f('M6 26 h20 l6 5 -6 5 h-20 z', 'yellow', 2.5), f('M26 26 l6 5 -6 5 z', 'lbrown', 2)]),
    ('crayons', 'Crayons', ['colouring', 'colours', 'crayon'], [f('M10 56 V20 l5 -10 5 10 v36 z', 'red'), f('M24 56 V20 l5 -10 5 10 v36 z', 'blue'), f('M38 56 V20 l5 -10 5 10 v36 z', 'green'), s('M10 26 h10 M24 26 h10 M38 26 h10 M10 48 h10 M24 48 h10 M38 48 h10', 2)]),
    ('lunchbox', 'Lunchbox', ['packed lunch', 'lunch', 'school dinner'], [r(6, 24, 52, 32, 'blue', 4), s('M6 34 h52', 3), s('M24 24 v-8 q0 -4 4 -4 h8 q4 0 4 4 v8', 3.5), c(32, 45, 5, 'red', 2.5), f('M32 40 q2 -4 4 -3', 'none', 2)]),
    ('school-bus', 'School bus', ['bus to school', 'minibus', 'school transport'], [r(4, 14, 56, 32, 'yellow', 5), r(8, 18, 10, 10, 'lblue', 1, 2), r(21, 18, 10, 10, 'lblue', 1, 2), r(34, 18, 10, 10, 'lblue', 1, 2), r(47, 18, 9, 18, 'lblue', 1, 2), s('M4 36 h43', 3), c(16, 48, 6, 'dgrey'), c(48, 48, 6, 'dgrey')]),
    ('music-lesson', 'Music lesson', ['music', 'singing', 'instruments'], [s('M20 46 V14 l30 -6 v32', 4), e(14, 46, 7, 5, 'purple'), e(44, 40, 7, 5, 'purple'), s('M20 22 l30 -6', 4)]),
    ('art-lesson', 'Art lesson', ['art', 'painting', 'easel'], [s('M14 58 L28 6 M50 58 L36 6 M32 6 v52', 3.5), r(10, 12, 44, 30, 'white', 2), c(24, 24, 5, 'yellow', 2.5), f('M14 40 l12 -10 8 6 8 -8 10 12 z', 'green', 2.5)]),
    ('dinner-hall', 'Dinner hall', ['lunch hall', 'canteen', 'school dinner', 'lunchtime'], [r(4, 22, 56, 30, 'grey', 4)] + plate(26, 37, 14, 6) + [s('M50 28 v18 M47 28 v5 M53 28 v5 M47 33 h6', 2.5), r(8, 28, 6, 10, 'white', 2, 2.5)]),
    ('reading-time', 'Reading time', ['read', 'quiet reading', 'library time', 'book corner'], [f('M32 18 q-12 -8 -26 -4 v38 q14 -4 26 4 z', 'white'), f('M32 18 q12 -8 26 -4 v38 q-14 -4 -26 4 z', 'white'), s('M32 18 v38', 2.5), s('M12 24 q8 -2 14 2 M12 32 q8 -2 14 2 M38 26 q6 -4 14 -2 M38 34 q6 -4 14 -2', 2)]),
]
