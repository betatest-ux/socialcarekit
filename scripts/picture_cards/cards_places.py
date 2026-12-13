from kit import *

CATEGORY = ('places', 'Places')


def building(roof='red', wall='cream', sign=None, door='amber', flat=False):
    out = []
    if flat:
        out.append(r(8, 16, 48, 40, wall, 2))
        out.append(r(6, 12, 52, 8, roof, 2))
    else:
        out += [f('M6 26 L32 8 L58 26 Z', roof), r(10, 26, 44, 30, wall, 0)]
    out.append(r(27, 40, 10, 16, door, 1))
    out += [r(14, 30, 8, 8, 'lblue', 1, 2.5), r(42, 30, 8, 8, 'lblue', 1, 2.5)]
    if sign:
        out += sign
    return out


CARDS = [
    ('home', 'Home', ['house', 'go home', 'my home'], house()),
    ('school-place', 'School', ['go to school', 'class', 'lessons'],
     building('blue', 'cream', [r(26, 30, 12, 6, 'yellow', 1, 2)]) + [s('M32 8 V0', 0), r(29, 12, 6, 6, 'white', 3, 2)]),
    ('college', 'College', ['sixth form', 'university', 'course'],
     building('purple', 'cream') + [f('M22 12 l10 -6 10 6 -10 6 z', 'black', 2), s('M40 14 v6', 2)]),
    ('shop', 'Shop', ['shopping', 'store'],
     [r(8, 22, 48, 34, 'cream', 1), f('M6 12 h52 l2 12 q-6 6 -11 0 q-6 6 -11 0 q-5 6 -10 0 q-6 6 -11 0 q-5 6 -11 0 z', 'red', 2.5), r(14, 32, 16, 24, 'lblue', 1, 2.5), r(36, 32, 14, 12, 'lblue', 1, 2.5)]),
    ('supermarket', 'Supermarket', ['food shopping', 'groceries', 'trolley'],
     [s('M4 10 h8 l6 30 h32 l6 -22 H14', 4), c(22, 50, 4, 'grey', 2.5), c(46, 50, 4, 'grey', 2.5), r(22, 20, 10, 12, 'orange', 1, 2), r(34, 22, 10, 10, 'green', 1, 2)]),
    ('park-place', 'Park', ['outside', 'green space', 'trees'],
     [c(20, 22, 12, 'green'), s('M20 34 v20', 4), c(44, 28, 9, 'dgreen'), s('M44 37 v17', 4), s('M4 56 h56', 3.5)]),
    ('playground', 'Playground', ['swings', 'slide', 'play park'],
     [s('M8 56 L18 10 L28 56 M18 10 H46 M36 56 L46 10 L56 56', 3.5), s('M26 10 V34 M34 10 V34', 2.5), r(22, 34, 16, 4, 'amber', 1, 2.5)]),
    ('swimming-pool', 'Swimming pool', ['swimming', 'pool', 'leisure centre'],
     [r(6, 26, 52, 28, 'lblue', 2), s('M10 34 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 M10 44 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0', 2.5), s('M44 26 V8 M52 26 V8 M44 14 h8 M44 20 h8', 3)]),
    ('cinema', 'Cinema', ['film', 'movie', 'pictures'],
     [r(6, 12, 52, 30, 'black', 2), f('M26 20 l12 7 -12 7 z', 'yellow', 2), c(14, 52, 5, 'red', 2.5), c(32, 52, 5, 'red', 2.5), c(50, 52, 5, 'red', 2.5)]),
    ('library', 'Library', ['books', 'reading'],
     [r(6, 10, 52, 46, 'cream', 2), s('M6 32 h52', 3), r(10, 14, 6, 18, 'red', 1, 2), r(17, 16, 6, 16, 'blue', 1, 2), r(24, 14, 6, 18, 'green', 1, 2), r(34, 36, 6, 18, 'amber', 1, 2), r(41, 38, 6, 16, 'purple', 1, 2), r(48, 36, 6, 18, 'red', 1, 2)]),
    ('doctors', "Doctor's surgery", ['GP', 'doctors', 'surgery', 'appointment'],
     building('dgreen', 'white', [r(26, 28, 12, 10, 'white', 1, 2), s('M32 29 v8 M28 33 h8', 2.5, '#e4572e')])),
    ('dentist', 'Dentist', ['dental', 'teeth', 'check-up'],
     building('blue', 'white', [f('M27 30 c2 -2 8 -2 10 0 c1 2 0 6 -1 8 c-1 1 -2 1 -2 0 l-1 -2 h-2 l-1 2 c0 1 -1 1 -2 0 c-1 -2 -2 -6 -1 -8 z', 'white', 2)])),
    ('hospital', 'Hospital', ['A&E', 'emergency', 'ward'],
     [r(8, 14, 48, 42, 'white', 2), r(22, 4, 20, 14, 'red', 2), s('M32 6 v10 M27 11 h10', 3, '#ffffff'), r(14, 24, 8, 8, 'lblue', 1, 2.5), r(42, 24, 8, 8, 'lblue', 1, 2.5), r(14, 38, 8, 8, 'lblue', 1, 2.5), r(42, 38, 8, 8, 'lblue', 1, 2.5), r(27, 40, 10, 16, 'amber', 1)]),
    ('cafe', 'Café', ['coffee shop', 'cafe'],
     cup(14, 22, 30, 26, 'cream') + [s('M22 16 q-3 -4 0 -8 M30 16 q-3 -4 0 -8', 2.5), r(8, 48, 44, 5, 'lbrown', 2, 2.5)]),
    ('restaurant', 'Restaurant', ['eat out', 'meal out', 'takeaway'],
     plate(32, 40, 22, 8) + [s('M6 12 V50 M2 12 v10 M10 12 v10', 3), s('M58 12 c3 0 4 6 4 12 s-2 8 -4 9 v17', 3)] + [c(26, 38, 5, 'lbrown', 2), e(38, 38, 7, 4, 'green', 2)]),
    ('beach', 'Beach', ['seaside', 'sea', 'sand'],
     [c(48, 14, 8, 'yellow'), r(0, 40, 64, 24, 'lbrown', 0, 0), s('M0 40 q8 -4 16 0 t16 0 t16 0 t16 0', 3, '#6fa8dc'), s('M16 58 L24 26', 3), f('M8 30 q16 -16 32 -2 z', 'red', 2.5)]),
    ('garden', 'Garden', ['outside', 'flowers', 'grass'],
     [s('M4 54 h56', 3.5), s('M16 54 V34 M32 54 V28 M48 54 V36', 3, '#3f8f4f'), c(16, 30, 6, 'pink', 2.5), c(32, 22, 7, 'yellow', 2.5), c(48, 32, 6, 'red', 2.5), f('M16 44 q-8 -4 -8 2 q4 2 8 -2 z', 'green', 2)]),
    ('bedroom', 'Bedroom', ['my room', 'room'],
     [s('M6 52 V24 M6 40 H58 V52', 4), r(10, 32, 46, 8, 'white', 2), c(16, 28, 0.1, None, 0), f('M10 30 q0 -6 8 -6 h4 v8 h-12 z', 'white', 2.5), f('M24 26 h32 v12 H24 z', 'blue', 2.5)]),
    ('kitchen', 'Kitchen', ['cooking', 'cook'],
     [r(8, 22, 48, 34, 'white', 2), s('M8 32 h48', 3), c(20, 27, 3, 'grey', 2), c(32, 27, 3, 'grey', 2), r(14, 38, 18, 14, 'lblue', 1, 2.5), r(38, 38, 12, 6, 'grey', 1, 2), f('M38 10 h14 v10 h-14 z', 'grey', 2.5), s('M36 14 h-4', 3)]),
    ('bathroom', 'Bathroom', ['wash', 'toilet', 'bath'],
     [r(8, 8, 18, 22, 'lblue', 2), c(17, 16, 0, None, 0), f('M6 34 h52 v6 a12 12 0 0 1 -12 12 H18 a12 12 0 0 1 -12 -12 z', 'white'), s('M44 34 V18 a5 5 0 0 1 10 0', 3)]),
    ('living-room', 'Living room', ['lounge', 'sitting room', 'sofa'],
     [f('M6 34 q0 -6 6 -6 h40 q6 0 6 6 v14 H6 z', 'teal'), r(14, 20, 36, 14, 'teal', 4), s('M10 48 v6 M54 48 v6', 3), r(22, 30, 20, 8, 'amber', 3, 2)]),
    ('farm', 'Farm', ['animals', 'countryside'],
     [f('M8 28 L28 14 L48 28 V56 H8 z', 'red'), r(20, 38, 16, 18, 'white', 1), s('M20 38 l16 18 M36 38 L20 56', 2.5), c(52, 46, 6, 'yellow', 2.5), s('M48 56 h10', 3)]),
    ('zoo', 'Zoo', ['animals', 'safari park'],
     [s('M6 14 V56 M18 14 V56 M30 14 V56 M42 14 V56 M54 14 V56 M2 14 H58', 3.5), c(36, 40, 10, 'amber', 2.5), f('M30 30 l-4 -6 6 2 z M42 30 l4 -6 -6 2 z', 'amber', 2), dot(33, 39, 1.5), dot(39, 39, 1.5)]),
    ('hairdresser', 'Hairdresser', ['barber', 'haircut', 'salon'],
     [r(26, 6, 12, 50, 'white', 6), s('M28 14 l8 6 M28 24 l8 6 M28 34 l8 6 M28 44 l8 6', 3, '#e4572e'), r(22, 2, 20, 6, 'grey', 2, 2.5), r(22, 54, 20, 6, 'grey', 2, 2.5)]),
    ('office', 'Office', ['work', 'meeting room'],
     [r(10, 28, 44, 6, 'lbrown', 2), s('M14 34 v20 M50 34 v20', 3.5), r(18, 10, 22, 16, 'black', 2), s('M29 26 v2', 3), r(42, 22, 10, 6, 'white', 1, 2)]),
    ('gym', 'Gym', ['leisure centre', 'exercise', 'sports centre'],
     [r(6, 24, 8, 16, 'grey', 2), r(50, 24, 8, 16, 'grey', 2), r(14, 20, 6, 24, 'dgrey', 2), r(44, 20, 6, 24, 'dgrey', 2), s('M20 32 h24', 5)]),
    ('place-of-worship', 'Place of worship', ['church', 'mosque', 'temple', 'gurdwara', 'synagogue', 'faith'],
     [r(10, 28, 44, 28, 'cream', 1), f('M8 30 L32 10 L56 30 Z', 'purple'), f('M27 56 v-12 a5 5 0 0 1 10 0 v12 z', 'amber', 2.5), c(32, 24, 4, 'yellow', 2.5)]),
    ('police-station', 'Police station', ['police'],
     building('blue', 'white', [r(22, 28, 20, 6, 'blue', 1, 2)], 'white', True)),
    ('court', 'Court', ['judge', 'family court', 'hearing'],
     [f('M6 22 L32 8 L58 22 Z', 'grey'), r(8, 22, 48, 4, 'grey', 0, 2.5), s('M14 28 V50 M24 28 V50 M40 28 V50 M50 28 V50', 4), r(6, 50, 52, 6, 'grey', 1, 2.5)]),
    ('new-home', 'New home', ['moving', 'placement', 'new house', 'move'],
     house(4, 14, 40, 36, 'green') + [f('M46 26 h14 v10 h-14 z', 'amber', 2.5), arrow(44, 46, 58, 46)]),
    ('contact-centre', 'Family time', ['contact', 'family visit', 'see family'],
     house(10, 6, 44, 30, 'pink') + person(22, 44, .45, 'pink', 'long', legs=False) + person(42, 44, .45, 'blue', 'short', legs=False) + [heart(32, 48, .3, 'red')]),
    ('respite', 'Short break', ['respite', 'stay away', 'sleepover'],
     [r(10, 26, 30, 26, 'amber', 4), s('M18 26 v-6 h14 v6', 3), s('M10 38 h30', 2.5), c(48, 18, 8, 'yellow', 2.5), s('M44 40 h16 M48 48 h8', 3)]),
    ('town', 'Town', ['town centre', 'city', 'high street'],
     [r(4, 26, 16, 30, 'cream', 1), r(20, 14, 18, 42, 'lblue', 1), r(38, 30, 22, 26, 'amber', 1), s('M8 32 h8 M8 40 h8 M24 22 h10 M24 30 h10 M24 38 h10 M42 38 h14 M42 46 h14', 2.5)]),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('bus-stop', 'Bus stop', ['wait for the bus', 'bus shelter'], [s('M14 58 V10', 4), c(14, 12, 9, 'red'), c(14, 12, 4, 'white', 2), f('M28 22 h30 v6 H28 z', 'grey'), s('M30 28 v30 M56 28 v30', 3.5), r(32, 30, 22, 16, 'lblue', 1, 2.5), s('M30 50 h26', 3)]),
    ('train-station', 'Train station', ['station', 'platform', 'trains'], [f('M4 20 L32 6 L60 20 Z', 'grey'), s('M10 20 v14 M54 20 v14', 3.5), r(14, 26, 36, 18, 'red', 6), r(18, 30, 10, 8, 'lblue', 1, 2), r(32, 30, 14, 8, 'lblue', 1, 2), s('M4 50 h56 M10 54 h44', 3), s('M14 48 v8 M24 48 v8 M34 48 v8 M44 48 v8', 2)]),
    ('airport', 'Airport', ['plane', 'holiday', 'flight', 'travel'], [r(6, 36, 52, 20, 'grey', 2), r(10, 40, 44, 8, 'lblue', 1, 2), s('M6 56 h52', 3), f('M14 20 l40 -8 q4 0 2 4 l-36 12 -8 -2 z', 'white', 2.5), f('M32 15 l-4 -10 6 0 8 8 z', 'white', 2.5)]),
    ('soft-play', 'Soft play', ['play centre', 'ball pit', 'indoor play'], [r(6, 30, 52, 26, 'lblue', 4), c(14, 42, 5, 'red', 2.5), c(24, 46, 5, 'yellow', 2.5), c(34, 42, 5, 'green', 2.5), c(44, 46, 5, 'blue', 2.5), c(52, 40, 4, 'red', 2.5), f('M20 30 q0 -22 20 -22 h14 v8 h-14 q-12 0 -12 14 z', 'purple', 2.5)]),
    ('museum', 'Museum', ['gallery', 'exhibition', 'day out'], [f('M4 22 L32 6 L60 22 Z', 'cream'), r(6, 22, 52, 5, 'cream', 1), s('M14 28 v22 M26 28 v22 M38 28 v22 M50 28 v22', 5), r(6, 50, 52, 6, 'cream', 1)]),
    ('post-office', 'Post office', ['post', 'letter', 'parcel', 'post box'], [r(18, 16, 28, 42, 'red', 4), f('M18 22 q0 -14 14 -14 q14 0 14 14 z', 'red'), r(22, 24, 20, 4, 'black', 1, 0), r(24, 36, 16, 10, 'white', 1, 2)]),
    ('pharmacy', 'Pharmacy', ['chemist', 'medicine', 'prescription'], building('green', 'cream', [r(22, 14, 20, 20, 'white', 2, 2), s('M32 18 v12 M26 24 h12', 4, '#3f8f4f')], flat=True)),
    ('opticians', 'Opticians', ['eye test', 'glasses', 'eyes'], [c(18, 32, 12, 'lblue'), c(46, 32, 12, 'lblue'), s('M30 32 q2 -4 4 0 M6 30 l-2 -6 M58 30 l2 -6', 3.5)]),
    ('vets', 'Vets', ['vet', 'pet doctor', 'animal doctor'], [f('M10 56 V26 L32 10 l22 16 v30 z', 'lblue'), c(32, 38, 6, 'brown', 2.5), c(24, 28, 3.5, 'brown', 2.5), c(30, 25, 3.5, 'brown', 2.5), c(36, 25, 3.5, 'brown', 2.5), c(42, 28, 3.5, 'brown', 2.5)]),
    ('nursery', 'Nursery', ['preschool', 'playgroup', 'childcare'], building('yellow', 'cream', [r(20, 14, 8, 8, 'red', 1, 2), r(28, 14, 8, 8, 'blue', 1, 2), r(36, 14, 8, 8, 'green', 1, 2)], flat=True)),
    ('funfair', 'Funfair', ['fair', 'rides', 'theme park', 'big wheel'], [c(32, 28, 20, None, 3.5), s('M32 8 v40 M12 28 h40 M18 14 l28 28 M46 14 l-28 28', 2), c(32, 8, 4, 'red', 2), c(52, 28, 4, 'yellow', 2), c(32, 48, 4, 'blue', 2), c(12, 28, 4, 'green', 2), s('M32 28 L20 58 M32 28 L44 58 M14 58 h36', 3.5)]),
    ('car-park', 'Car park', ['parking', 'park the car'], [r(4, 8, 56, 50, 'dgrey', 4), s('M18 12 v42 M46 12 v42', 3, '#ffffff'), f('M22 50 v-24 q0 -6 10 -6 q10 0 10 6 v24 z', 'red', 2.5), r(25, 26, 14, 8, 'lblue', 1, 2)]),
]
