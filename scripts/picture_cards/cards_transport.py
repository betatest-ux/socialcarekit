from kit import *

CATEGORY = ('transport', 'Getting about')

CARDS = [
    ('car', 'Car', ['drive', 'lift', 'journey'], [f('M6 42 l4 -12 q2 -6 8 -6 h4 l6 -8 h14 l8 8 h6 q6 0 8 8 v10 z', 'red'), r(26, 18, 10, 8, 'lblue', 1, 2), r(38, 18, 8, 8, 'lblue', 1, 2), c(18, 44, 6, 'dgrey'), c(46, 44, 6, 'dgrey')]),
    ('bus', 'Bus', ['coach', 'school bus'], [r(8, 10, 48, 38, 'yellow', 6), s('M8 32 h48', 3), r(12, 14, 12, 12, 'lblue', 1, 2), r(26, 14, 12, 12, 'lblue', 1, 2), r(40, 14, 12, 12, 'lblue', 1, 2), c(18, 50, 5, 'dgrey'), c(46, 50, 5, 'dgrey')]),
    ('train', 'Train', ['railway', 'station'], [r(12, 6, 40, 42, 'blue', 8), r(18, 12, 28, 14, 'lblue', 2, 2.5), c(22, 38, 3, 'yellow', 2), c(42, 38, 3, 'yellow', 2), s('M18 48 l-6 10 M46 48 l6 10 M10 58 h44', 3)]),
    ('taxi', 'Taxi', ['cab'], [f('M6 42 l4 -12 q2 -6 8 -6 h4 l6 -8 h14 l8 8 h6 q6 0 8 8 v10 z', 'yellow'), r(26, 10, 12, 6, 'black', 1, 2), c(18, 44, 6, 'dgrey'), c(46, 44, 6, 'dgrey')]),
    ('bike', 'Bike', ['bicycle', 'cycle', 'cycling'], [c(16, 42, 11, None, 3.5), c(48, 42, 11, None, 3.5), s('M16 42 L28 22 H44 L48 42 M28 22 L34 42 L44 22 M24 16 h8 M44 22 l-2 -6 h6', 3.5)]),
    ('scooter', 'Scooter', ['kick scooter'], [s('M12 48 H44 L48 12 M42 12 h12', 4), c(12, 50, 6, 'grey'), c(48, 50, 6, 'grey'), r(14, 44, 30, 4, 'red', 1, 2)]),
    ('plane', 'Plane', ['aeroplane', 'airport', 'fly', 'holiday'], [f('M6 34 l18 -2 l14 -18 h6 l-6 18 h12 l6 -6 h4 l-2 10 2 10 h-4 l-6 -6 h-12 l6 18 h-6 l-14 -18 l-18 -2 z', 'lblue')]),
    ('boat', 'Boat', ['ferry', 'ship', 'sailing'], [f('M8 40 h48 l-8 12 H16 z', 'red'), s('M32 40 V8', 3.5), f('M34 10 l16 24 h-16 z', 'white'), s('M2 58 q6 -4 12 0 t12 0 t12 0 t12 0 t12 0', 3, '#6fa8dc')]),
    ('walk', 'Walk', ['walking', 'go for a walk', 'on foot'], [c(36, 10, 6, 'skin', 2.5), s('M34 18 L30 34 L38 42 L40 56 M30 34 L22 42 L20 56 M32 24 L22 30 M34 24 L44 30', 4)]),
    ('run', 'Run', ['running', 'jog'], [c(40, 10, 6, 'skin', 2.5), s('M38 18 L30 32 L40 40 L36 56 M30 32 L18 38 L12 50 M34 22 L22 22 L16 28 M36 24 L48 30', 4)]),
    ('seatbelt', 'Seatbelt', ['belt', 'buckle up', 'car safety'], [r(14, 8, 36, 48, 'grey', 8), s('M18 12 L46 50', 6, '#2b3a3c'), r(36, 36, 12, 10, 'dgrey', 2, 2)]),
    ('traffic-lights', 'Traffic lights', ['cross the road', 'road safety'], [r(22, 4, 20, 50, 'black', 4), c(32, 14, 5, 'red', 2), c(32, 29, 5, 'amber', 2), c(32, 44, 5, 'green', 2), s('M32 54 v8', 4)]),
    ('wait-cross', 'Cross the road', ['crossing', 'road', 'look both ways'], [r(0, 20, 64, 26, 'dgrey', 0, 0), r(6, 24, 8, 18, 'white', 1, 0), r(20, 24, 8, 18, 'white', 1, 0), r(34, 24, 8, 18, 'white', 1, 0), r(48, 24, 8, 18, 'white', 1, 0), f('M20 10 l-8 4 8 4 z M44 10 l8 4 -8 4 z', 'amber', 2)]),
    ('journey', 'Journey', ['trip', 'travel', 'outing', 'day out'], [c(12, 48, 6, 'green'), c(52, 14, 6, 'red'), s('M12 42 q0 -16 20 -16 q20 0 20 -6', 3.5, dash='4 6')]),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('tram', 'Tram', ['metro', 'Metrolink', 'light rail'], [s('M32 4 v8 M24 4 h16', 3), r(6, 12, 52, 34, 'purple', 6), r(10, 18, 12, 12, 'lblue', 1, 2), r(26, 18, 12, 12, 'lblue', 1, 2), r(42, 18, 12, 12, 'lblue', 1, 2), c(18, 50, 4, 'dgrey'), c(46, 50, 4, 'dgrey'), s('M2 56 h60', 3)]),
    ('lorry', 'Lorry', ['truck', 'van', 'delivery'], [r(4, 14, 36, 30, 'green', 2), f('M40 22 h12 l8 10 v12 H40 z', 'red'), r(44, 25, 7, 7, 'lblue', 1, 2), c(14, 46, 6, 'dgrey'), c(48, 46, 6, 'dgrey')]),
    ('ambulance', 'Ambulance', ['emergency', 'hospital', '999', 'paramedic'], [r(4, 18, 38, 28, 'white', 3), f('M42 26 h10 l8 10 v10 H42 z', 'white'), r(46, 28, 7, 7, 'lblue', 1, 2), s('M23 24 v16 M15 32 h16', 4, '#e4572e'), r(16, 12, 10, 6, 'blue', 2, 2.5), c(14, 48, 6, 'dgrey'), c(48, 48, 6, 'dgrey')]),
    ('fire-engine', 'Fire engine', ['fire', 'firefighters', '999'], [r(4, 20, 40, 24, 'red', 3), f('M44 24 h8 l8 10 v10 H44 z', 'red'), r(47, 27, 7, 7, 'lblue', 1, 2), s('M8 14 L40 6 M10 18 L42 10 M14 16 l-1 -5 M22 14 l-1 -5 M30 12 l-1 -5', 2.5), c(14, 46, 6, 'dgrey'), c(46, 46, 6, 'dgrey')]),
    ('police-car', 'Police car', ['police', '999'], [f('M4 44 v-10 l8 -10 h36 l10 10 v10 z', 'white'), fo('M5 34 h53 v5 H5 z', 'blue'), f('M4 44 v-10 l8 -10 h36 l10 10 v10 z', None), r(26, 16, 10, 7, 'blue', 2, 2.5), c(16, 46, 6, 'dgrey'), c(46, 46, 6, 'dgrey')]),
    ('tractor', 'Tractor', ['farm', 'farmer'], [r(8, 26, 30, 16, 'green', 2), f('M24 26 V10 h16 v16 z', 'green'), r(28, 14, 8, 8, 'lblue', 1, 2), c(16, 46, 10, 'dgrey'), c(16, 46, 4, 'yellow', 2), c(48, 48, 8, 'dgrey'), c(48, 48, 3, 'yellow', 2), r(38, 30, 18, 10, 'green', 2)]),
    ('helicopter', 'Helicopter', ['air ambulance', 'fly'], [s('M8 10 h48 M32 10 v8', 3.5), e(28, 30, 18, 12, 'yellow'), f('M12 28 q8 -8 14 0 v6 H14 z', 'lblue', 2.5), s('M44 28 h14 M58 22 v12', 3.5), s('M16 42 v6 M36 42 v6 M10 48 h32', 3)]),
]
