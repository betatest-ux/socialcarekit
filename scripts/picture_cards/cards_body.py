from kit import *

CATEGORY = ('body', 'Body & health')


def hurt_lines(x, y):
    return s(f'M{x} {y - 8} l3 4 M{x + 8} {y - 6} l-1 5 M{x - 8} {y - 6} l1 5', 2.5, '#e4572e')


CARDS = [
    ('head', 'Head', ['face'], [c(32, 30, 20, 'skin'), dot(25, 28), dot(39, 28), s('M26 38 q6 4 12 0', 3), c(12, 30, 4, 'skin', 2.5), c(52, 30, 4, 'skin', 2.5)]),
    ('eyes', 'Eyes', ['eye', 'see', 'sight'], [f('M4 32 q14 -16 28 0 q-14 16 -28 0 z', 'white'), c(18, 32, 5, 'blue', 2), f('M32 32 q14 -16 28 0 q-14 16 -28 0 z', 'white'), c(46, 32, 5, 'blue', 2)]),
    ('ears', 'Ears', ['ear', 'hear', 'hearing'], [f('M24 54 q-12 -6 -12 -24 a18 18 0 0 1 36 0 q0 8 -6 12 q-6 4 -6 10 a8 8 0 0 1 -12 2', 'skin'), s('M24 30 a8 8 0 0 1 16 0 q0 4 -4 6', 3)]),
    ('nose', 'Nose', ['smell'], [f('M30 10 q-2 20 -12 30 q-4 8 6 10 q4 0 8 -2 q4 2 8 2 q10 -2 6 -10 q-10 -10 -12 -30 z', 'skin'), dot(26, 46, 2.2), dot(38, 46, 2.2)]),
    ('mouth', 'Mouth', ['lips', 'talk', 'eat'], [f('M8 30 q12 -10 24 -4 q12 -6 24 4 q-12 16 -24 16 q-12 0 -24 -16 z', 'pink'), s('M8 30 q24 6 48 0', 3)]),
    ('teeth', 'Teeth', ['tooth', 'dentist'], [f('M14 14 c8 -6 28 -6 36 0 c6 6 2 20 -2 30 c-2 6 -8 6 -9 0 l-3 -8 h-8 l-3 8 c-1 6 -7 6 -9 0 c-4 -10 -8 -24 -2 -30 z', 'white')]),
    ('hand', 'Hand', ['hands', 'fingers'], hand(32, 36)),
    ('foot', 'Foot', ['feet', 'toes'], [f('M18 58 q-8 0 -8 -10 q0 -14 4 -22 q6 -10 18 -8 q10 2 8 16 q-2 10 -6 16 q-6 8 -16 8 z', 'skin'), c(17, 14, 5, 'skin', 2.5), c(27, 10, 4, 'skin', 2.5), c(35, 10, 3.5, 'skin', 2.5), c(42, 13, 3, 'skin', 2.5), c(47, 18, 2.6, 'skin', 2.5)]),
    ('tummy', 'Tummy', ['stomach', 'belly'], [f('M14 58 V22 q0 -12 12 -12 h12 q12 0 12 12 V58 z', 'teal'), e(32, 40, 13, 11, 'skin'), dot(32, 42, 2)]),
    ('arm', 'Arm', ['arms', 'elbow'], [f('M8 50 l20 -6 l10 -20 q4 -6 10 -2 l6 4 q4 4 0 8 l-12 18 q-4 6 -10 6 l-22 2 z', 'skin')]),
    ('leg', 'Leg', ['legs', 'knee'], [f('M26 6 h14 l-2 26 l4 16 h8 q4 0 4 4 v4 H30 l-4 -24 z', 'skin')]),
    ('back', 'Back', ['back pain', 'spine'], [f('M16 58 V24 q0 -10 10 -10 h12 q10 0 10 10 v34 z', 'skin'), s('M32 18 V54', 3, dash='3 4'), c(32, 8, 6, 'skin', 2.5)]),
    ('headache', 'Headache', ['head hurts', 'migraine', 'pain'], [c(32, 34, 18, 'yellow'), s('M24 34 l4 -2 M40 34 l-4 -2', 3), s('M26 44 q6 -4 12 0', 3), s('M22 10 l4 6 -4 2 4 6 M42 10 l-4 6 4 2 -4 6', 3, '#e4572e')]),
    ('tummy-ache', 'Tummy ache', ['stomach ache', 'sick', 'pain', 'belly'], [f('M14 58 V22 q0 -12 12 -12 h12 q12 0 12 12 V58 z', 'teal'), e(32, 40, 13, 11, 'skin'), s('M24 36 l6 4 -4 4 6 4', 3, '#e4572e'), s('M40 36 l-4 4 4 4', 3, '#e4572e')]),
    ('toothache', 'Toothache', ['tooth hurts', 'dentist', 'pain'], [f('M16 18 c8 -6 24 -6 32 0 c6 6 2 18 -2 26 c-2 6 -7 6 -8 0 l-2 -6 h-8 l-2 6 c-1 6 -6 6 -8 0 c-4 -8 -8 -20 -2 -26 z', 'white'), hurt_lines(32, 10)]),
    ('earache', 'Earache', ['ear hurts', 'pain'], [f('M24 54 q-12 -6 -12 -24 a18 18 0 0 1 36 0 q0 8 -6 12 q-6 4 -6 10 a8 8 0 0 1 -12 2', 'skin'), s('M24 30 a8 8 0 0 1 16 0 q0 4 -4 6', 3), s('M52 14 l4 -4 M54 22 h6 M52 30 l4 4', 3, '#e4572e')]),
    ('sick', 'Sick', ['vomit', 'throw up', 'nauseous', 'poorly'], [c(26, 28, 18, 'green'), s('M18 24 h6 M30 24 h6', 3), e(26, 36, 4, 3, 'white', 2), f('M28 40 q8 6 14 4 q8 4 10 12 q-14 2 -22 -6 z', 'lgreen' if False else 'yellow', 2)]),
    ('temperature', 'Temperature', ['fever', 'hot', 'thermometer', 'poorly'], [r(26, 6, 12, 38, 'white', 6), c(32, 48, 9, 'red'), r(30, 20, 4, 24, 'red', 2, 0), s('M40 14 h6 M40 22 h6 M40 30 h6', 2.5)]),
    ('cough', 'Cough', ['cold', 'coughing', 'poorly'], [c(24, 32, 16, 'yellow'), s('M16 28 l4 2 M32 28 l-4 2', 3), e(30, 38, 4, 4, 'white', 2), s('M44 32 h12 M42 24 l10 -6 M42 40 l10 6', 3)]),
    ('tissue', 'Tissue', ['blow nose', 'runny nose', 'cold'], [r(10, 30, 44, 22, 'lblue', 3), f('M24 30 q-4 -14 6 -22 q4 8 10 4 q-2 10 -4 18 z', 'white', 2.5)]),
    ('inhaler', 'Inhaler', ['asthma', 'puffer'], [f('M24 6 h14 q4 0 4 4 v32 h-18 z', 'blue'), f('M24 40 h18 v12 h-30 q-2 0 -2 -2 v-6 q0 -4 4 -4 z', 'grey'), s('M4 46 h4 M2 40 l4 2 M2 52 l4 -2', 2.5)]),
    ('injection', 'Injection', ['jab', 'vaccine', 'needle'], [g([r(-22, -6, 34, 12, 'white', 2), r(-22, -6, 16, 12, 'lblue', 1, 0), r(-22, -6, 34, 12, None, 2), s('M12 0 h12 M-22 -10 v20 M-30 0 h8', 3)], 'translate(30 34) rotate(-35)')]),
    ('blood', 'Blood', ['bleeding', 'cut', 'nosebleed'], [f('M32 8 q-18 24 -18 34 a18 18 0 0 0 36 0 q0 -10 -18 -34 z', 'red'), s('M24 40 q0 8 8 10', 3, '#ffffff')]),
    ('bruise', 'Bruise', ['bump', 'mark', 'injury'], hand(32, 38, 1.0) + [e(26, 44, 6, 4, 'purple', 2)]),
    ('wheelchair', 'Wheelchair', ['disabled', 'accessible', 'mobility'], [c(26, 42, 14, None, 4), c(46, 52, 4, None, 3), s('M14 18 h6 l8 22 h16 l2 12', 4), c(24, 10, 4, 'skin', 2.5), s('M26 16 l2 16 h12', 4)]),
    ('first-aid', 'First aid', ['first aid kit', 'medical'], [r(8, 18, 48, 36, 'dgreen', 4), r(24, 10, 16, 8, 'none', 2), s('M32 26 v20 M22 36 h20', 6, '#ffffff')]),
    ('hospital-bed', 'Recovery', ['getting better', 'rest', 'recover', 'unwell'], [s('M6 50 V22 M6 38 H58 V50', 4), r(10, 30, 46, 8, 'white', 2), c(16, 28, 6, 'skin', 2.5), f('M22 26 h34 v12 H22 z', 'lblue', 2.5), heart(48, 14, .4, 'pink')]),
    ('weigh', 'Weigh', ['scales', 'weight'], [r(10, 34, 44, 18, 'grey', 4), c(32, 26, 12, 'white'), s('M32 26 l6 -6', 3)]),
    ('private-parts', 'Private parts', ['privates', 'pants rule', 'body safety', 'private'], [f('M10 18 h44 v10 q-10 4 -14 18 h-16 q-4 -14 -14 -18 z', 'lblue'), c(50, 14, 10, 'red'), s('M44 8 l12 12', 3.5, '#ffffff')]),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('thermometer', 'Thermometer', ['temperature', 'take temperature', 'hot'], [g([r(-6, -24, 12, 40, 'white', 6), c(0, 22, 9, 'red'), r(-2.5, -4, 5, 22, 'red', 2, 0)], 'translate(32 30) rotate(30)'), s('M44 10 h6 M46 18 h6', 2.5)]),
    ('cream', 'Cream', ['ointment', 'moisturiser', 'lotion', 'sun cream'], [g([f('M-22 -8 h36 l6 -4 v24 l-6 -4 h-36 z', 'white'), r(20, -6, 8, 12, 'blue', 2), s('M-14 -3 v14 M-18 -3 v14', 2)], 'translate(26 30) rotate(-20)'), f('M44 46 q-6 8 0 12 q6 -4 0 -12 z', 'white', 2.5)]),
    ('eye-drops', 'Eye drops', ['drops', 'eye medicine'], [r(10, 20, 14, 26, 'white', 3), f('M12 20 l5 -12 5 12 z', 'blue', 2.5), e(44, 36, 14, 8, 'white'), c(44, 36, 5, 'blue', 2.5), f('M44 14 q-4 6 0 8 q4 -2 0 -8 z', 'lblue', 2)]),
    ('blood-pressure', 'Blood pressure', ['BP', 'check-up', 'cuff'], [r(8, 14, 22, 32, 'lblue', 4), s('M12 24 q4 -4 7 2 t7 0', 2), r(12, 32, 14, 8, 'white', 1, 2), s('M30 30 q12 0 12 10', 3), r(36, 40, 24, 16, 'blue', 4)]),
    ('x-ray', 'X-ray', ['hospital', 'bones', 'scan'], [r(10, 6, 44, 52, 'black', 3), s('M32 14 v34 M24 20 q8 4 16 0 M22 28 q10 4 20 0 M22 36 q10 4 20 0 M24 44 q8 4 16 0', 3, '#ffffff')]),
    ('crutches', 'Crutches', ['broken leg', 'walking aid', 'injury'], [s('M20 10 L16 58 M28 10 L32 58 M20 10 h8 M17 36 h14', 3.5), s('M40 10 L36 58 M48 10 L52 58 M40 10 h8 M37 36 h14', 3.5)]),
    ('sling', 'Sling', ['broken arm', 'injury', 'arm sling'], person(32, 14, .9, 'teal', 'short', legs=True) + [f('M20 30 L40 44 h8 V36 L28 26 z', 'white', 2.5)]),
    ('check-up', 'Check-up', ['doctor check', 'listen to chest', 'stethoscope', 'appointment'], [s('M18 8 v14 a10 10 0 0 0 20 0 V8', 3.5), s('M28 32 v8 q0 14 14 14 q8 0 8 -10', 3.5), c(50, 40, 6, 'grey'), dot(18, 8, 2.6), dot(38, 8, 2.6)]),
]
