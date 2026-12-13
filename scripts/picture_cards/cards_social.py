from kit import *

CATEGORY = ('social', 'Safety, meetings & my care')


def doc(lines=3, color='white', x=12, y=8, w=40, h=48):
    out = [r(x, y, w, h, color, 3)]
    for i in range(lines):
        out.append(s(f'M{x + 7} {y + 12 + i * 8} h{w - 14}', 2.5))
    return out


CARDS = [
    ('safe', 'Safe', ['feel safe', 'protected', 'secure'], [f('M32 6 l22 8 v14 q0 18 -22 28 q-22 -10 -22 -28 V14 z', 'green'), tick(32, 30, .8, '#ffffff')]),
    ('not-safe', 'Not safe', ['unsafe', 'danger', 'dangerous', 'worried'], [f('M32 6 l22 8 v14 q0 18 -22 28 q-22 -10 -22 -28 V14 z', 'red'), cross(32, 30, .65, '#ffffff')]),
    ('danger', 'Danger', ['careful', 'hazard', 'warning'], [f('M32 6 L58 54 H6 Z', 'yellow'), s('M32 22 V38', 5), dot(32, 46, 3)]),
    ('tell-someone', 'Tell someone', ['tell', 'speak up', 'talk to a trusted adult'], person(18, 22, .75, 'amber', 'short') + [f('M32 8 h26 v18 H42 l-6 6 v-6 h-4 z', 'white', 2.5), dot(39, 17, 1.6), dot(45, 17, 1.6), dot(51, 17, 1.6)]),
    ('trusted-adult', 'Trusted adult', ['safe adult', 'someone I trust', 'trusted person'], bust(32, 22, 11, 'teal', 'short') + [f('M44 36 l10 4 v6 q0 8 -10 12 q-10 -4 -10 -12 v-6 z', 'green', 2.5), tick(44, 46, .35, '#ffffff')]),
    ('secret', 'Secret', ["don't tell", 'keep a secret'], [c(32, 32, 22, 'yellow'), dot(24, 26), dot(40, 26), s('M24 40 h16', 3), f('M30 32 h4 v20 h-4 z', 'skin', 2)]),
    ('surprise', 'Surprise', ['present', 'gift'], [r(12, 26, 40, 30, 'red', 2), r(8, 18, 48, 10, 'red', 2), s('M32 18 v38', 5, '#ffd166'), f('M32 18 q-12 -14 -14 -2 z M32 18 q12 -14 14 -2 z', 'yellow', 2.5)]),
    ('meeting', 'Meeting', ['review', 'LAC review', 'CLA review', 'planning meeting'], [e(32, 40, 24, 8, 'lbrown')] + person(12, 22, .45, 'blue', 'short', legs=False) + person(32, 18, .45, 'pink', 'long', legs=False) + person(52, 22, .45, 'green', 'short', legs=False)),
    ('my-plan', 'My plan', ['care plan', 'placement plan', 'pathway plan', 'plan'], doc(3, 'white') + [tick(42, 44, .35)]),
    ('my-views', 'My views', ['my voice', 'my wishes', 'have my say', 'opinion'], bust(24, 26, 10, 'amber', 'short') + [f('M36 6 h22 v18 H46 l-6 6 v-6 h-4 z', 'white', 2.5), heart(47, 14, .3)]),
    ('rules', 'Rules', ['house rules', 'boundaries', 'expectations'], doc(3, 'cream') + [r(10, 4, 44, 8, 'teal', 2, 2.5)]),
    ('consequence', 'Consequence', ['sanction', 'if then', 'choice and result'], [r(4, 20, 22, 24, 'amber', 4), arrow(28, 32, 38, 32), r(40, 20, 20, 24, 'lblue', 4), s('M10 28 h10 M10 34 h8 M45 28 h10 M45 34 h8', 2.5)]),
    ('reward', 'Reward', ['well done', 'praise', 'sticker', 'star chart'], [f('M32 4 l8 16 18 2 -13 12 4 18 -17 -9 -17 9 4 -18 -13 -12 18 -2 z', 'yellow')]),
    ('well-done', 'Well done', ['great job', 'thumbs up', 'good'], [f('M14 30 h8 v24 h-8 z', 'teal'), f('M22 30 l8 -16 q2 -4 6 -2 q4 2 2 8 l-2 8 h14 q6 0 5 6 l-3 16 q-1 4 -5 4 H22 z', 'skin')]),
    ('sorry', 'Sorry', ['apologise', 'my fault', 'make up'], [c(32, 28, 18, 'yellow'), s('M24 26 q2 2 4 0 M36 26 q2 2 4 0', 2.5), s('M26 36 q6 -4 12 0', 3), heart(52, 50, .4, 'pink')]),
    ('kind', 'Be kind', ['kindness', 'nice', 'friendly'], [heart(32, 30, 1.7, 'pink'), hand(32, 44, .6)[0]]),
    ('respect', 'Respect', ['polite', 'manners', 'listen to each other'], person(18, 18, .8, 'amber', 'short') + person(46, 18, .8, 'green', 'long') + [heart(32, 12, .35, 'red')]),
    ('fight', 'No fighting', ['fighting', 'hitting', 'hurting'], [c(32, 32, 24, 'white'), c(22, 30, 7, 'skin', 2.5), c(42, 30, 7, 'skin', 2.5), s('M12 12 L52 52', 5, '#b10e1e'), c(32, 32, 24, None, 4)]),
    ('no-phone', 'Phones away', ['no phones', 'put phone away'], [r(22, 8, 20, 40, 'black', 4), r(25, 13, 14, 28, 'lblue', 1, 2), c(32, 32, 24, None, 4), s('M15 15 L49 49', 5, '#b10e1e')]),
    ('appointment', 'Appointment', ['booked', 'visit', 'meeting'], [r(8, 12, 48, 44, 'white', 4), f('M8 16 q0 -4 4 -4 h40 q4 0 4 4 v8 H8 z', 'teal'), s('M20 6 v10 M44 6 v10', 4), c(32, 40, 9, 'white', 2.5), s('M32 35 v5 l4 2', 2.5)]),
    ('contact', 'Contact', ['family time', 'see my family', 'visit'], person(16, 18, .7, 'pink', 'long') + person(48, 18, .7, 'amber', 'short') + [heart(32, 34, .5)]),
    ('moving', 'Moving', ['move house', 'new placement', 'boxes'], [r(6, 30, 24, 24, 'lbrown', 2), s('M6 38 h24 M18 30 v8', 2.5), r(28, 18, 30, 36, 'lbrown', 2), s('M28 28 h30 M43 18 v10', 2.5)]),
    ('time-to-talk', 'Time to talk', ['chat', 'key work', 'one to one', '1:1'], person(16, 20, .7, 'teal', 'bun') + person(48, 20, .7, 'amber', 'short') + [f('M24 2 h16 v10 h-6 l-3 3 v-3 h-7 z', 'white', 2)]),
    ('worry', 'Worries', ['worry', 'worry box', 'problem'], [r(12, 26, 40, 30, 'purple', 4), r(24, 22, 16, 6, 'black', 2, 2), f('M26 4 h12 v14 h-12 z', 'white', 2.5), s('M29 9 q0 -3 3 -3 q3 0 3 3 q0 2 -3 3', 2), dot(32, 16, 1.2)]),
    ('complaint', 'Complaint', ['complain', 'not happy', 'make a complaint'], doc(3, 'white') + [c(46, 46, 10, 'red'), s('M46 40 v7', 3, '#ffffff'), dot(46, 51, 1.6, '#ffffff')]),
    ('rights', 'My rights', ['rights', 'entitled', 'UNCRC'], [f('M32 6 l22 8 v14 q0 18 -22 28 q-22 -10 -22 -28 V14 z', 'blue'), heart(32, 30, .6, 'white')]),
    ('privacy', 'Privacy', ['private', 'knock first', 'my space'], [r(16, 6, 32, 52, 'lbrown', 2), dot(42, 34, 2.5)] + hand(14, 40, .55)),
    ('knock', 'Knock first', ['knock', 'knock on the door'], [r(26, 6, 32, 52, 'lbrown', 2), dot(52, 34, 2.5), f('M8 22 h12 q4 0 4 4 v10 q0 4 -4 4 H8 z', 'skin'), s('M28 18 l4 -4 M30 28 h6 M28 38 l4 4', 2.5)]),
    ('online-safety', 'Online safety', ['internet safety', 'staying safe online', 'social media'], [r(6, 12, 40, 30, 'black', 3), r(10, 16, 32, 22, 'lblue', 1, 2), f('M42 30 l14 5 v8 q0 10 -14 16 q-14 -6 -14 -16 v-8 z', 'green', 2.5), tick(42, 42, .4, '#ffffff')]),
    ('emergency', 'Emergency', ['999', 'call for help', 'ambulance'], [r(4, 22, 44, 26, 'white', 4), f('M48 30 h8 l6 8 v10 H48 z', 'white'), c(16, 50, 6, 'dgrey'), c(48, 50, 6, 'dgrey'), s('M18 30 v12 M12 36 h12', 4, '#e4572e'), r(28, 14, 8, 8, 'blue', 2, 2)]),
    ('fire-drill', 'Fire drill', ['fire alarm', 'evacuate', 'fire exit'], [r(6, 10, 52, 44, 'dgreen', 4), c(20, 22, 5, 'white', 0), s('M20 28 l-2 10 6 6 M18 32 l-6 4 M20 30 l8 2 M18 38 l-6 8', 3.5, '#ffffff'), f('M34 18 h18 v30 H34 z', 'white', 2.5), arrow(36, 34, 48, 34, 3)]),
]

# ---- Added for the Now/Next board ----
CARDS += [
    ('thumbs-up', 'Good', ['thumbs up', 'yes', 'like', 'okay', 'great'], [f('M14 30 h10 v26 H14 z', 'blue'), f('M24 32 l8 -14 q2 -10 8 -8 q4 2 2 12 l-2 6 h12 q6 0 5 6 l-3 18 q-1 4 -6 4 H24 z', 'skin')]),
    ('thumbs-down', 'Not good', ['thumbs down', 'no', 'dislike', 'not okay'], [g([f('M14 30 h10 v26 H14 z', 'blue'), f('M24 32 l8 -14 q2 -10 8 -8 q4 2 2 12 l-2 6 h12 q6 0 5 6 l-3 18 q-1 4 -6 4 H24 z', 'skin')], 'translate(0 64) scale(1 -1)')]),
    ('high-five', 'High five', ['well done', 'great job', 'celebrate'], hand(22, 36, .85) + [g(hand(0, 0, .85), 'translate(42 36) scale(-1 1)'), s('M32 6 v6 M24 8 l2 4 M40 8 l-2 4', 2.5)]),
    ('quiet-voice', 'Quiet voice', ['inside voice', 'whisper', 'talk quietly'], [c(28, 32, 22, 'yellow'), dot(20, 28, 2.4), dot(36, 28, 2.4), e(28, 42, 3, 2.5, 'white', 2), s('M52 22 q4 4 0 8 M56 18 q8 8 0 16', 2.5, '#c9d3d3')]),
    ('listen-to-adult', 'Listen to the adult', ['listen', 'good listening', 'pay attention'], bust(20, 22, 10, 'purple', 'long', 'open') + [s('M36 16 q4 6 0 12 M41 12 q7 10 0 20', 2.5)] + person(52, 30, .55, 'teal', 'short')),
    ('good-choice', 'Good choice', ['right choice', 'well chosen', 'safe choice'], [r(6, 18, 22, 28, 'green', 3), tick(17, 32, .5, '#ffffff'), r(36, 18, 22, 28, 'grey', 3), s('M24 54 q8 6 16 0', 3), arrow(32, 58, 18, 50, 3)]),
]
