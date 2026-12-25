// Portraits and everything the family says.
const brows = { calm: ['M34 47q7-4 13 0', 'M63 47q7-4 13 0'], mad: ['M33 43l14 6', 'M77 43l-14 6'], up: ['M34 43q7-5 13-1', 'M63 42q7-4 13 1'], smug: ['M34 48h13', 'M63 43q7-5 13-1'] };
const mouths = { calm: 'M45 72q10 7 20 0', mad: 'M45 76q10-8 20 0', up: 'M44 70q11 14 22 0z', smug: 'M46 73q12 4 19-5' };
const mouth = (d, line = '#211f1c', fill = 'none', w = 3) => `<path d="${d}" stroke="${line}" stroke-width="${w}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`;
const GRIN = mouth('M41 69Q55 74 69 69Q65 81 55 81Q45 81 41 69z', '#8a4a3c', '#fff', 2);
const HAIR = '#3a2417';
// Middle part that sweeps off the forehead, over the ears and flicks out at the ends.
const flow = `<path d="M54 21Q50 31 41 36Q34 42 32 51L30 60Q24 53 24 42Q23 28 32 20Q43 11 54 16zM54 21Q59 30 69 35Q76 41 78 51L80 60Q86 53 86 42Q87 28 78 19Q66 11 54 16z" fill="${HAIR}"/><path d="M53 20Q51 31 45 41M55 20Q56 32 54 41M56 20Q63 30 66 42M58 20Q70 30 73 45" stroke="${HAIR}" stroke-width="1.600" fill="none" stroke-linecap="round"/><path d="M48 20Q38 27 30 40M61 19Q73 26 81 40" stroke="#5c3d2a" stroke-width="1.500" fill="none" stroke-linecap="round"/>`;
const long = `<path d="M55 21Q52 33 44 40Q36 46 32 50Q31 58 31 68Q24 66 21 58Q16 50 20 38Q22 21 36 14Q47 9 55 15zM55 21Q58 33 66 40Q74 46 78 50Q79 58 79 68Q86 66 89 58Q94 50 90 38Q88 21 74 14Q63 9 55 15z" fill="${HAIR}"/><path d="M52 19Q44 27 34 38Q27 45 26 56M58 19Q66 27 76 38Q83 45 84 56M46 17Q32 24 25 38M64 17Q78 24 85 38" stroke="#5c3d2a" stroke-width="1.400" fill="none" stroke-linecap="round"/>`;
const P = {
  mom: { bg: '#3f7d84', skin: '#dcae86', top: '#c0392f', hat: true,
    mouth: { calm: mouth('M47 72Q55 78 63 72', '#8a5540', 'none', 2.2), up: mouth('M46 71Q55 74 64 71Q61 79 55 79Q49 79 46 71z', '#8a5540', '#fff', 1.8), mad: mouth('M48 75Q55 71 62 75', '#8a5540', 'none', 2.2) },
    back: '<path d="M55 20Q20 20 21 54Q21 70 25 80Q38 84 55 80Q72 84 85 80Q89 70 89 54Q90 20 55 20z" fill="#3a241a"/>',
    front: '<path d="M29 66Q22 46 30 30L80 30Q88 46 81 66Q80 52 74 43Q58 45 46 35Q42 45 35 49Q31 55 29 66z" fill="#3a241a"/>' },
  alex: { bg: '#3d6fa8', skin: '#f3cfb0', top: '#c22b33', ry: 31, front: long,
    back: '<path d="M26 50Q24 74 32 84L42 80V50zM84 50Q86 74 78 84L68 80V50z" fill="#2c1a10"/>',
    collar: '<path d="M43 86q12 13 24 0" stroke="#98202a" stroke-width="3.500" fill="none"/>',
    under: '<path d="M55 20L38 46h34z" fill="#f3cfb0"/><path d="M45.500 71.500Q48.500 67.300 55 68Q61.500 67.300 64.500 71.500Q60 70.300 55 70.400Q50 70.300 45.500 71.500z" fill="#3a2417" opacity=".6"/><path d="M42 79Q48 83 51 81.500Q55 80.500 59 81.500Q62 83 68 79Q64 87 55 87.300Q46 87 42 79z" fill="#3a2417" opacity=".5"/>',
    mouth: { calm: mouth('M48 75Q55 79 62 75', '#a0604c', 'none', 2.2), smug: mouth('M48 76.500Q57 79 63 73.500', '#a0604c', 'none', 2.2), up: mouth('M46.500 73.500Q55 76 63.500 73.500Q61 80.500 55 80.500Q49 80.500 46.500 73.500z', '#a0604c', '#fff', 1.8), mad: mouth('M48 78Q55 74 62 78', '#a0604c', 'none', 2.2) } },
  nicky: { bg: '#d9772b', skin: '#f6d0b4', top: '#1b1d24', front: flow, back: '<ellipse cx="30" cy="61" rx="4.500" ry="7" fill="#eebb9c"/><ellipse cx="80" cy="61" rx="4.500" ry="7" fill="#eebb9c"/>',
    under: '<path d="M54 18L40 42h30z" fill="#f6d0b4"/>',
    mouth: { calm: GRIN, up: GRIN },
    collar: '<path d="M41 82q14 11 28 0l5 9q-7 9-19 10q-12-1-19-10z" fill="#272a33"/><path d="M55 92v20" stroke="#4a4e5a" stroke-width="2"/><rect x="53.500" y="93" width="3" height="6" rx="1" fill="#9a9fab"/>',
    extra: '<path d="M80 112V90h4v5h4v-5h5v5h4v-5h5v11l-4 3v8z" fill="#f4f1ec" stroke="#211f1c" stroke-width="2"/>' },
  dad: { bg: '#4b7a52', skin: '#f0c8aa', top: '#34506b', hat: true,
    front: '<path d="M29 54Q25 25 55 24Q85 25 81 54Q79 44 75 39Q55 33 35 39Q31 44 29 54z" fill="#a3a09c"/>',
    under: '<path d="M39 68q-3 4-2 8M71 68q3 4 2 8M34 62l4-1M76 62l-4-1" stroke="#0003" stroke-width="2" fill="none" stroke-linecap="round"/>',
    extra: '<path d="M46 87l9 8 9-8 5 5-9 9-5-6-5 6-9-9z" fill="#e8edf2"/>' }
};
const hat = '<g transform="translate(0 -7)"><path d="M26 34Q34 4 62 6q24 3 30 28 2 8-3 9-6-16-16-18l6 11z" fill="#c8372d"/><circle cx="90" cy="45" r="7" fill="#fff"/><rect x="22" y="29" width="62" height="11" rx="5.5" fill="#fff"/></g>';
export function face(id, mood = 'calm') {
  if (id === 'you') return '<svg viewBox="0 0 110 110" aria-hidden="true"><rect width="110" height="110" fill="#5b564f"/><circle cx="55" cy="44" r="20" fill="#d8d2c8"/><path d="M18 110q3-40 37-40t37 40z" fill="#d8d2c8"/></svg>';
  const p = P[id];
  return `<svg viewBox="0 0 110 110" role="img" aria-label="${id}"><rect width="110" height="110" fill="${p.bg}"/>${p.back || ''}
<path d="M10 112q4-26 45-26t45 26z" fill="${p.top}"/><path d="M46 76h18v14q-9 8-18 0z" fill="${p.skin}" style="filter:brightness(.88)"/>
${p.collar || ''}<ellipse cx="55" cy="56" rx="25" ry="${p.ry || 29}" fill="${p.skin}"/>${p.under || ''}${p.front}
<g fill="#211f1c"><circle cx="41.500" cy="56" r="3"/><circle cx="68.500" cy="56" r="3"/></g><path d="M55 57q4 7-1 8" stroke="#0004" stroke-width="2" fill="none"/>
<g stroke="#211f1c" stroke-width="${id === 'mom' ? 2 : 3}" stroke-linecap="round" fill="none"><path d="${brows[mood][0]}"/><path d="${brows[mood][1]}"/></g>${p.mouth?.[mood] || mouth(mouths[mood], '#211f1c', mood === 'up' ? '#fff' : 'none')}${p.extra || ''}${p.hat ? hat : ''}</svg>`;
}
export const gift = open => `<svg viewBox="0 0 110 110" aria-hidden="true"><rect width="110" height="110" fill="${open ? '#a82a22' : '#38342f'}"/>${open ? '<path d="M55 58L20 4h70z" fill="#f2c14e" opacity=".55"/>' : ''}<rect x="22" y="50" width="66" height="46" fill="${open ? '#fff' : '#c8372d'}"/><rect x="49" y="50" width="12" height="46" fill="#f2c14e"/><g ${open ? 'transform="rotate(-24 20 40) translate(-6 -14)"' : ''}><rect x="17" y="38" width="76" height="15" rx="2" fill="${open ? '#ebe5da' : '#a82a22'}"/><rect x="49" y="38" width="12" height="15" fill="#d9a531"/><path d="M55 38q-24-4-20-16 6-9 20 16 14-25 20-16 4 12-20 16z" fill="none" stroke="#f2c14e" stroke-width="5"/></g></svg>`;

export const TALK = {
  mom: {
    title: 'Mom would like a quick game', rule: 'Checkmate Mom. House rules apply.', sub: '',
    intro: 'Come in, sit down. Are you hungry?',
    start: ['You go first, sweetie. I just need to finish this row.', 'I labeled the board storage bin. Please respect the bin.'],
    took: ['Oh, was that yours? I will put it somewhere safe.', 'I have a little jar for these.', 'That one was cluttering up your side anyway.'],
    lost: ['You take that one, honey. You look thin.', 'That is all right, I have lots of them.', 'Good for you! Less for me to dust.', 'I was saving that for a guest, but fine.'],
    check: ['Check! Is that the word? Check!'], checked: ['Goodness. No knocking first?'],
    chat: ['There is soup if you lose. There is also soup if you win.', 'I am knitting you a scarf. It is a rook.', 'You are doing so well. Alex cried by this point.', 'Take your time. The roast needs forty minutes.', 'We could play Scrabble after. I am very good at Scrabble.', 'You have lovely posture. Your bishop does not.'],
    steal: { q: ['I am borrowing your queen. She looked tired, sweetie.', 'Your queen is coming to help me in the kitchen.', 'Two queens is a lot for one table. I will take yours.'], r: ['I moved your castle to the donation pile. You were not using it.', 'This castle was blocking the light, so I took it.', 'I tidied up your corner. You are welcome, honey.'] },
    cheat: { n: ['The horse goes diagonally today. He has had a long week.', 'He used to jump. We talked about it.'], b: ['I like him better over there.', 'He looked lonely, so I moved him.'], r: ['It is quicker if she cuts the corner.', 'I turned the castle a little. It looks nicer there.'], p: ['He forgot his mittens, so he went back.', 'That is how your grandfather taught me.', 'He is just tidying up the row.'] },
    win: 'Oh! Did I win? I will put it on the fridge calendar.', lose: 'Wonderful! I am so proud of you. I let you, but I am still proud.', draw: 'A tie! How nice. Now do it again properly.', mercy: 'I will bend slightly fewer rules this time.'
  },
  alex: {
    title: 'Alex has a losing endgame and no doubts', rule: 'Win this endgame.', sub: '',
    intro: 'You start with an extra pawn, and I still think you will blow it. Beating Mom does not count as practice.',
    start: ['Go on. Show me the technique you definitely have.', 'I will be holding this. Get comfortable.'],
    took: ['Thanks. Mine now.', 'You just left that there? For me?', 'That is going in my highlights.'],
    lost: ['I was finished with that.', 'Fine. Did not need it.', 'Okay, that one stung. Do not write that down.'],
    check: ['Check. Run.', 'Check. Feel that?'], checked: ['Cute.', 'You think that scares me?'],
    chat: ['That is a move. I would not have called it a good one.', 'I can hear you thinking from here.', 'You are going to draw this and I am going to bring it up at every dinner.', 'My bishop sees the whole board. Your horse sees a corner.', 'Are you nervous? You should be nervous.', 'I already told Nicky I won.'],
    win: 'YES. Tell everyone. Actually, I will tell everyone.', lose: 'The mouse slipped. The sun was in my eyes. It is night, but still.', draw: 'A DRAW. From a winning position. I am getting this framed.', mercy: 'Back again? Same ending, same result.'
  },
  nicky: {
    title: "Survive Nicky's attack", rule: 'Survive the attack.', sub: '',
    rules: n => `<p>You have White. The fight has already started, and Nicky moves first.</p><ul><li><b>You win</b> if you last ${n} moves and are not behind on material.</li><li><b>You also win</b> with a checkmate or a draw.</li><li><b>You lose</b> if you get checkmated, or are behind on material after move ${n}.</li></ul>`,
    intro: 'I see a king and I run at it.',
    start: ['No plan B. Barely a plan A.', 'I hope your king has good shoes.'],
    took: ['CRUNCH.', 'You will not be needing that.', 'Thanks. I was hungry.', 'Put it on your tab.'],
    lost: ['Keep it. You will want a souvenir.', 'Cute. Now look at your king.', 'Fine. I have more.'],
    check: ['CHECK. Run.', 'Check. Pack a bag.', 'Check! Where are you going?'], checked: ['Rude.', 'Oh, now you want to attack?'],
    chat: ['I have seen better defense from a folding chair.', '2000 rated? On what site?', 'Take your time. It will not help.', 'Are you defending or decorating?', 'You play like you are asking for permission.', 'Your king should call someone.', 'Mom put up more of a fight than this.', 'Castling is just hiding with extra steps.', 'Dad says I should develop first. Dad is not here.', 'Everything I own is pointed at your king.'],
    sac: ['THE ROOKKKK!'], win: 'THE ROOKKKK! It was always going to end like this.', lose: 'You lived. Respect. I am still telling people I won.', draw: 'You wriggled out with a draw. That counts as surviving. Ugh.', mercy: 'Back for more? Good. I had another sacrifice saved up.'
  },
  dad: {
    title: 'Dad has pulled up a chair', rule: 'Beat Dad.', sub: 'A full game with no tricks.',
    intro: 'So, you got past everyone. Sit. I learned from old Soviet chess books. I could not read them, but the diagrams were very stern.',
    introSkipped: 'So, you came straight to me. Brave. Sit. I learned from old Soviet chess books. I could not read them, but the diagrams were very stern.',
    start: ['In the Soviet school, first you study endgames. Then you may have a snack.', 'Botvinnik prepared for months. I had a sandwich. Let us begin.'],
    took: ['Karpov would squeeze you slowly. I am hungry, so I just took it.', 'The Soviet school says a pawn is a pawn. This was better than a pawn.', 'Nothing personal. In Moscow this is how we say hello.'],
    lost: ['Tal gave away pieces all the time. He meant to, though.', 'I am not mad. I am just down material.', 'We will call that a Russian sacrifice. It sounds planned.'],
    check: ['Check. Kasparov would have slammed the piece. I have a nice table.', 'Check. Breathe, then look.'], checked: ['Check? Petrosian would have seen that ten moves ago.', 'A king who walks sees more of the country. Russia is a big country.'],
    chat: ['Tal took you into a deep dark forest. I take you to the hardware store. Same feeling.', 'Smyslov was a world champion and an opera singer. I also cannot sing.', 'Karpov wins by doing nothing, very well. I have been practicing on the couch.', 'The Russian Game is also called the Petroff. The dad game is also called a nap.', 'Spassky once stood up and applauded Fischer. If you play well, I may nod.', 'Botvinnik had a rival blow smoke at him in training. I have your mom\'s cooking timer.', 'Karpov and Kasparov played for five months once and did not finish. Dinner is at six.', 'I ordered a chess set from Prague. It was a Czech mate. Sorry. Wrong country.', 'A quiet move is still a move. Very Russian. Very cheap.'],
    win: 'Good game. The Soviet school wins again. I am a correspondence student.', lose: 'That was real chess. Tal would smile, and Botvinnik would make you analyze it. Go open your present.', draw: 'A draw. Karpov and Kasparov had forty in one match. We have time for one more.', mercy: 'Even Botvinnik was allowed rematches. Sit.'
  }
};
// Kept unreadable so a peek at the source does not spoil the ending.
export const PRIZE = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('eyJoIjogIllvdSB3b24gYSBjaGVzcy5jb20gbWVtYmVyc2hpcCEiLCAicCI6ICJZb3UgYmVhdCBhbGwgZm91ciBvZiB1cywgc28gbm93IHlvdSBjYW4gZ28gYmVhdCBldmVyeWJvZHkgZWxzZS4gTWVycnkgQ2hyaXN0bWFzLiBXZSBsb3ZlIHlvdSwgYW5kIHdlIHdhbnQgYSByZW1hdGNoLiIsICJzYXlzIjogeyJtb20iOiAiSSBrbml0dGVkIGl0IGEgbGl0dGxlIGNvdmVyLiIsICJhbGV4IjogIkJlc3Qgb2YgdGhyZWUuIiwgIm5pY2t5IjogIlRIRSBST09LS0tLISIsICJkYWQiOiAiV2VsbCBwbGF5ZWQuIEV2ZW4gQm90dmlubmlrIHdvdWxkIGhhdmUgcmVzaWduZWQuIn0sICJtYWlsIjogIkNvbWUgZmluZCB1cyBhbmQgd2UnbGwgc2V0IGl0IHVwLiJ9'), c => c.charCodeAt(0))));
