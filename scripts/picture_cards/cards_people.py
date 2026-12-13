from kit import *

CATEGORY = ('people', 'People')


def badge(cx, cy, color='white'):
    return [r(cx - 6, cy - 4, 12, 9, color, 1.5, 2)]


CARDS = [
    ('me', 'Me', ['I', 'myself', 'self'],
     bust(32, 22, 11, 'amber', 'short') + [s('M46 50 l-8 -8', 0), g([f('M0 0 l-6 -8 h4 v-8 h4 v8 h4 z', 'yellow', 2)], 'translate(50 46)')]),
    ('you', 'You', ['yourself'],
     bust(32, 22, 11, 'teal', 'long') + [g([f('M0 0 h6 v-4 l8 7 -8 7 v-4 h-6 z', 'yellow', 2)], 'translate(4 42)')]),
    ('mum', 'Mum', ['mother', 'mummy', 'parent', 'mam'], bust(32, 22, 11, 'pink', 'long')),
    ('dad', 'Dad', ['father', 'daddy', 'parent'], bust(32, 22, 11, 'blue', 'short')),
    ('parents', 'Parents', ['mum and dad', 'family', 'carers'],
     person(22, 14, .9, 'pink', 'long') + person(42, 14, .9, 'blue', 'short')),
    ('family', 'Family', ['relatives', 'home', 'my family'],
     person(16, 16, .8, 'pink', 'long') + person(48, 16, .8, 'blue', 'short') + person(32, 30, .55, 'amber', 'short')),
    ('brother', 'Brother', ['sibling', 'bro'], person(32, 18, .95, 'green', 'short')),
    ('sister', 'Sister', ['sibling', 'sis'], person(32, 18, .95, 'purple', 'long')),
    ('baby', 'Baby', ['infant', 'newborn'],
     [e(32, 42, 16, 12, 'lblue'), c(32, 24, 11, 'skin'), dot(28, 24, 1.4), dot(36, 24, 1.4), s('M29 29 Q32 31 35 29', 2), s('M32 13 q3 -3 1 -5', 2.5)]),
    ('grandparent', 'Grandparent', ['grandma', 'grandad', 'nan', 'grandpa', 'gran'],
     bust(32, 22, 11, 'lbrown', 'grey') + [c(28, 23, 3.4, None, 1.8), c(36, 23, 3.4, None, 1.8), s('M31.4 23 h1.2', 1.6)]),
    ('friend', 'Friend', ['mate', 'pal', 'buddy'],
     person(22, 14, .9, 'amber', 'short') + person(42, 14, .9, 'green', 'long') + [s('M28 36 h8', 4)]),
    ('friends', 'Friends', ['group', 'mates', 'together'],
     person(14, 20, .7, 'amber', 'short') + person(50, 20, .7, 'green', 'long') + person(32, 14, .8, 'blue', 'bun')),
    ('boy', 'Boy', ['child', 'young person', 'he'], person(32, 18, .95, 'blue', 'short')),
    ('girl', 'Girl', ['child', 'young person', 'she'], person(32, 18, .95, 'pink', 'long')),
    ('child', 'Child', ['young person', 'kid', 'they'], person(32, 18, .95, 'yellow', 'bun')),
    ('carer', 'Carer', ['staff', 'support worker', 'residential worker', 'care worker'],
     bust(32, 22, 11, 'teal', 'bun') + [heart(44, 44, .35, 'red')]),
    ('key-worker', 'Key worker', ['keyworker', 'my worker', 'staff'],
     bust(32, 22, 11, 'teal', 'short') + [r(38, 38, 12, 9, 'white', 1.5, 2), s('M41 42 h6', 2)] + [g([c(0, 0, 4, 'amber', 2), s('M0 -2 v3', 1.5)], 'translate(14 10)')]),
    ('manager', 'Manager', ['boss', 'home manager', 'registered manager'],
     bust(32, 22, 11, 'dgrey', 'short') + [f('M32 36 l-3 4 3 14 3 -14 z', 'red', 2)]),
    ('teacher', 'Teacher', ['school', 'tutor', 'miss', 'sir'],
     bust(32, 24, 10, 'purple', 'bun') + [r(6, 4, 22, 14, 'dgreen', 1, 2.5), s('M10 10 h8 M10 14 h12', 1.8, '#ffffff')]),
    ('social-worker', 'Social worker', ['SW', 'worker', 'professional'],
     bust(32, 22, 11, 'blue', 'long') + [r(40, 40, 16, 14, 'amber', 2, 2.5), s('M44 40 v-3 h8 v3', 2)]),
    ('doctor-person', 'Doctor', ['GP', 'medic'],
     bust(32, 22, 11, 'white', 'short') + [s('M24 38 q-2 10 6 12 q6 0 6 -8', 2.5), c(36, 42, 2.5, 'grey', 2), s('M30 46 h6 M33 43 v6', 2.4, '#e4572e')]),
    ('nurse', 'Nurse', ['nursing', 'health'],
     bust(32, 24, 10, 'lblue', 'bun') + [r(22, 6, 20, 8, 'white', 2, 2.5), s('M32 7 v6 M29 10 h6', 2, '#e4572e')]),
    ('dentist-person', 'Dentist', ['teeth', 'dental'],
     bust(32, 22, 11, 'white', 'short') + [f('M44 38 c4 -4 10 -4 12 0 c2 4 0 10 -2 14 c-1 2 -3 2 -3 0 l-1 -4 h-2 l-1 4 c0 2 -2 2 -3 0 c-2 -4 -2 -10 0 -14 z', 'white', 2)]),
    ('police', 'Police officer', ['police', 'officer', 'PC'],
     bust(32, 26, 10, 'black', None) + [f('M18 18 q14 -12 28 0 v4 H18 Z', 'black'), r(28, 10, 8, 6, 'yellow', 1, 1.5), r(22, 44, 20, 5, 'yellow', 1, 2)]),
    ('visitor', 'Visitor', ['guest', 'someone coming'],
     [r(36, 8, 22, 48, 'lbrown', 2), dot(52, 32, 2)] + person(20, 16, .85, 'green', 'long')),
    ('everyone', 'Everyone', ['all', 'group', 'whole group', 'team'],
     person(12, 22, .55, 'amber', 'short') + person(24, 16, .6, 'blue', 'long') + person(40, 16, .6, 'green', 'short') + person(52, 22, .55, 'purple', 'bun')),
    ('stranger', 'Stranger', ["someone I don't know", 'unknown person'],
     bust(28, 24, 11, 'grey', None) + [f('M44 6 h14 v16 h-14 z', 'white', 2.5), s('M48 11 q0 -3 3 -3 q3 0 3 3 q0 3 -3 4 v1', 2), dot(51, 19, 1.3)]),
    ('advocate', 'Advocate', ['independent advocate', 'speak up for me', 'IRO'],
     bust(26, 24, 10, 'amber', 'long') + [f('M42 10 h16 v12 h-8 l-4 4 v-4 h-4 z', 'white', 2.5), dot(47, 16, 1.4), dot(53, 16, 1.4)]),
    ('team', 'Team', ['staff team', 'colleagues', 'shift'],
     person(16, 18, .65, 'teal', 'short') + person(32, 14, .65, 'teal', 'bun') + person(48, 18, .65, 'teal', 'long')),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('therapist', 'Therapist', ['counsellor', 'play therapist', 'talking', 'CAMHS'], bust(22, 22, 9, 'purple', 'long') + [f('M36 12 q0 -6 6 -6 h14 q6 0 6 6 v10 q0 6 -6 6 h-8 l-6 6 v-6 q-6 0 -6 -6 z', 'white', 2.5), heart(49, 17, .3, 'pink')]),
    ('driver', 'Driver', ['taxi driver', 'escort', 'lift'], bust(32, 22, 11, 'blue', 'short') + [c(32, 48, 12, None, 4), s('M20 48 h24 M32 48 v12', 3)]),
    ('cook', 'Cook', ['chef', 'dinner lady', 'kitchen'], [f('M12 58 V46 q0 -8 8 -8 h24 q8 0 8 8 v12 z', 'white')] + head(32, 28, 11, expr='happy') + [f('M20 18 q-6 -10 4 -12 q4 -6 8 -2 q4 -4 8 2 q10 2 4 12 z', 'white', 2.5)]),
    ('cleaner', 'Cleaner', ['housekeeper', 'cleaning'], person(22, 14, .8, 'green', 'bun') + [s('M38 4 V50', 3.5), f('M30 50 h16 l2 8 H28 z', 'amber', 2.5)]),
    ('coach', 'Coach', ['sports coach', 'PE teacher', 'trainer'], bust(28, 22, 11, 'red', 'short') + [s('M28 38 l8 8', 2), f('M36 46 a5 5 0 1 0 8 4 h6 v-4 z', 'grey', 2.5)]),
    ('neighbour', 'Neighbour', ['next door', 'people nearby'], house(30, 18, 30, 34) + person(14, 22, .7, 'amber', 'short')),
]
