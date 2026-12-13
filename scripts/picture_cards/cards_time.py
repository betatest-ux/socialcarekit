from kit import *

CATEGORY = ('time', 'Time, days & weather')


def clock(h_angle_path, color='white'):
    return [c(32, 32, 24, color), s('M32 12 v4 M32 48 v4 M12 32 h4 M48 32 h4', 2.5), s(h_angle_path, 4), dot(32, 32, 2.6)]


def calendar(mark, color='red'):
    return [r(8, 12, 48, 44, 'white', 4), f('M8 16 q0 -4 4 -4 h40 q4 0 4 4 v8 H8 z', color), s('M20 6 v10 M44 6 v10', 4)] + mark


SUN = [c(32, 32, 12, 'yellow'), s('M32 8 v6 M32 50 v6 M8 32 h6 M50 32 h6 M15 15 l4 4 M45 45 l4 4 M15 49 l4 -4 M45 19 l4 -4', 3.5)]
CLOUD = 'M14 44 a10 10 0 0 1 2 -20 a14 14 0 0 1 26 -2 a11 11 0 0 1 8 22 z'

CARDS = [
    ('now', 'Now', ['right now', 'this'], [r(8, 10, 48, 44, 'green', 6), s('M18 42 V22 l12 20 V22 M38 32 a6 8 0 1 0 0.1 0', 0), f('M24 22 l16 10 -16 10 z', 'white', 2.5)]),
    ('next', 'Next', ['after', 'then'], [r(8, 10, 48, 44, 'amber', 6), f('M18 22 l12 10 -12 10 z', 'white', 2.5), f('M32 22 l12 10 -12 10 z', 'white', 2.5)]),
    ('later', 'Later', ['after a while', 'not now'], clock('M32 32 V18 M32 32 l12 6') + [f('M48 8 l8 6 -8 6 z', 'amber', 2)]),
    ('morning', 'Morning', ['am', 'breakfast time'], [c(32, 40, 13, 'yellow'), s('M32 18 V12 M14 40 H8 M56 40 h-6 M19 26 l-4 -4 M45 26 l4 -4', 3.5), r(0, 46, 64, 18, 'lblue', 0, 0), s('M0 46 H64', 3)]),
    ('afternoon', 'Afternoon', ['pm', 'after lunch'], SUN),
    ('evening', 'Evening', ['teatime', 'dusk'], [r(0, 0, 64, 64, 'purple', 0, 0), c(32, 46, 12, 'orange'), r(0, 46, 64, 18, 'dgreen', 0, 0), s('M0 46 H64', 3)]),
    ('night', 'Night', ['night time', 'bedtime', 'dark'], [r(0, 0, 64, 64, '#22414a', 0, 0), f('M40 10 a20 20 0 1 0 14 30 a16 16 0 0 1 -14 -30 z', 'yellow', 2.5), f('M14 14 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1 z', 'white', 1.5)]),
    ('today', 'Today', ['this day'], calendar([r(24, 30, 16, 16, 'amber', 2), tick(32, 38, .35)])),
    ('tomorrow', 'Tomorrow', ['next day'], calendar([r(14, 30, 12, 12, 'grey', 2, 2), r(36, 30, 14, 14, 'amber', 2, 2.5), arrow(26, 50, 38, 50, 2.5)])),
    ('yesterday', 'Yesterday', ['day before', 'last day'], calendar([r(14, 30, 14, 14, 'amber', 2, 2.5), r(38, 30, 12, 12, 'grey', 2, 2), arrow(38, 50, 26, 50, 2.5)])),
    ('weekend', 'Weekend', ['Saturday', 'Sunday'], calendar([r(16, 32, 14, 14, 'green', 2, 2.5), r(34, 32, 14, 14, 'green', 2, 2.5)], 'green')),
    ('week', 'Week', ['this week', 'calendar'], calendar([s('M14 32 h36 M14 40 h36 M14 48 h36 M23 28 v24 M32 28 v24 M41 28 v24', 2)], 'blue')),
    ('clock', 'Time', ['clock', "what time", 'o clock'], clock('M32 32 V16 M32 32 h10')),
    ('wait-minutes', '5 minutes', ['five minutes', 'minutes', 'timer'], [c(32, 34, 22, 'white'), fo('M32 34 V12 A22 22 0 0 1 51 23 Z', 'amber'), c(32, 34, 22, None), r(28, 4, 8, 6, 'grey', 1, 2.5)]),
    ('timer', 'Timer', ['countdown', 'egg timer', 'sand timer'], [s('M16 8 h32 M16 56 h32', 4), f('M20 8 h24 q0 14 -10 24 q10 10 10 24 H20 q0 -14 10 -24 q-10 -10 -10 -24 z', 'white'), f('M24 48 q8 -6 16 0 v4 H24 z', 'amber', 2), f('M24 14 h16 q-2 6 -8 10 q-6 -4 -8 -10 z', 'amber', 2)]),
    ('birthday', 'Birthday', ['birthday cake', 'party', 'celebrate'], [r(10, 32, 44, 22, 'pink', 3), f('M10 38 q6 6 11 0 q6 6 11 0 q6 6 11 0 q6 6 11 0 V34 q0 -2 -3 -2 H13 q-3 0 -3 2 z', 'white', 2), r(20, 18, 4, 14, 'blue', 1, 2), r(30, 18, 4, 14, 'yellow', 1, 2), r(40, 18, 4, 14, 'green', 1, 2), f('M22 8 q-3 4 0 7 q3 -3 0 -7 z M32 8 q-3 4 0 7 q3 -3 0 -7 z M42 8 q-3 4 0 7 q3 -3 0 -7 z', 'orange', 1.5)]),
    ('holiday', 'Holiday', ['holidays', 'vacation', 'trip away'], [r(12, 22, 40, 32, 'amber', 5), s('M24 22 v-6 h16 v6', 3.5), s('M12 34 h40', 2.5), c(20, 54, 3, 'dgrey', 2), c(44, 54, 3, 'dgrey', 2)]),
    ('celebration', 'Celebration', ['festival', 'special day', 'party'], [f('M8 56 L22 22 L42 42 Z', 'purple'), s('M28 16 l4 -8 M38 22 l8 -6 M44 32 l8 0 M34 10 l2 2', 3), c(48, 12, 3, 'red', 2), c(54, 24, 3, 'yellow', 2), c(22, 10, 3, 'green', 2)]),
    ('sunny', 'Sunny', ['sun', 'hot', 'nice weather'], SUN),
    ('cloudy', 'Cloudy', ['clouds', 'grey'], [f(CLOUD, 'white'), f('M30 34 a8 8 0 0 1 2 -14 a10 10 0 0 1 18 -1 a8 8 0 0 1 4 15 z', 'grey', 2.5)]),
    ('rainy', 'Rainy', ['rain', 'wet', 'umbrella'], [f('M14 34 a10 10 0 0 1 2 -20 a14 14 0 0 1 26 -2 a11 11 0 0 1 8 22 z', 'grey'), s('M18 42 l-3 8 M30 42 l-3 8 M42 42 l-3 8 M24 52 l-2 6 M36 52 l-2 6', 3, '#6fa8dc')]),
    ('snow', 'Snow', ['snowy', 'cold', 'winter'], [s('M32 6 V58 M9 19 L55 45 M9 45 L55 19', 4, '#6fa8dc'), s('M26 10 l6 6 6 -6 M26 54 l6 -6 6 6', 3, '#6fa8dc')]),
    ('windy', 'Windy', ['wind', 'breezy'], [s('M6 22 h32 a6 6 0 1 0 -6 -6 M6 34 h44 a6 6 0 1 1 -6 6 M6 46 h24', 4)]),
    ('stormy', 'Storm', ['thunder', 'lightning'], [f('M14 34 a10 10 0 0 1 2 -20 a14 14 0 0 1 26 -2 a11 11 0 0 1 8 22 z', 'dgrey'), f('M32 34 l-8 14 h8 l-4 12 12 -16 h-8 l4 -10 z', 'yellow', 2.5)]),
    ('umbrella', 'Umbrella', ['rain'], [f('M6 32 a26 22 0 0 1 52 0 q-6 -4 -13 0 q-6 -4 -13 0 q-6 -4 -13 0 q-7 -4 -13 0 z', 'red'), s('M32 32 v20 a5 5 0 0 1 -10 0', 3.5)]),
    ('rainbow', 'Rainbow', ['weather', 'colours'], [s('M8 48 a24 24 0 0 1 48 0', 5, '#e4572e'), s('M14 48 a18 18 0 0 1 36 0', 5, '#ffd166'), s('M20 48 a12 12 0 0 1 24 0', 5, '#7bb662'), s('M26 48 a6 6 0 0 1 12 0', 5, '#6fa8dc')]),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('calendar', 'Calendar', ['date', 'month', 'plan', 'diary'], calendar([dot(18, 32), dot(28, 32), dot(38, 32), dot(48, 32), dot(18, 42), dot(28, 42), c(38, 42, 4.5, 'amber', 2.5), dot(48, 42), dot(18, 50), dot(28, 50)], 'blue')),
    ('spring', 'Spring', ['season', 'flowers', 'March April May'], [s('M20 58 V34 M44 58 V30', 3.5, '#3f8f4f'), c(20, 28, 7, 'pink'), c(20, 28, 3, 'yellow', 2), c(44, 24, 7, 'yellow'), c(44, 24, 3, 'orange', 2), f('M20 46 q-10 -2 -10 -10 q10 0 10 10 z M44 44 q10 -2 10 -10 q-10 0 -10 10 z', 'green', 2.5), s('M4 58 h56', 3)]),
    ('summer', 'Summer', ['season', 'hot', 'sunshine', 'June July August'], SUN + [f('M10 58 q22 -10 44 0 z', 'cream', 2.5)]),
    ('autumn', 'Autumn', ['season', 'leaves', 'fall', 'September October November'], [f('M32 6 q20 10 14 34 q-6 10 -14 10 q-8 0 -14 -10 q-6 -24 14 -34 z', 'orange'), s('M32 12 V58 M32 26 l-8 -6 M32 26 l8 -6 M32 38 l-10 -6 M32 38 l10 -6', 3)]),
    ('winter', 'Winter', ['season', 'cold', 'snowman', 'December January February'], [c(32, 44, 14, 'white'), c(32, 20, 10, 'white'), dot(28, 18, 1.8), dot(36, 18, 1.8), f('M32 22 l8 2 -8 2 z', 'orange', 1.5), r(18, 28, 28, 5, 'red', 2, 2.5), dot(32, 40, 2), dot(32, 48, 2), f('M22 10 h20 v-2 h-4 V2 h-12 v6 h-4 z', 'black', 2)]),
    ('hot-day', 'Hot', ['hot weather', 'heat', 'sun cream'], SUN + [f('M48 46 q-4 6 0 10 q4 -4 0 -10 z', 'lblue', 2), f('M54 38 q-3 5 0 8 q3 -3 0 -8 z', 'lblue', 2)]),
    ('foggy', 'Foggy', ['fog', 'mist', 'weather'], [s('M8 18 h40 M16 28 h40 M8 38 h40 M16 48 h40', 4, '#7d8b8c')]),
    ('school-day', 'School day', ['go to school', 'weekday'], calendar([g([f('M0 12 L16 0 L32 12 Z', 'red'), r(4, 12, 24, 16, 'cream', 0), r(13, 18, 6, 10, 'amber', 1, 2)], 'translate(16 26)')], 'blue')),
    ('no-school', 'No school today', ['day off', 'holiday', 'inset day', 'weekend'], calendar([g([f('M0 12 L16 0 L32 12 Z', 'red'), r(4, 12, 24, 16, 'cream', 0), r(13, 18, 6, 10, 'amber', 1, 2)], 'translate(16 26)'), cross(32, 40, .7)], 'green')),
]
