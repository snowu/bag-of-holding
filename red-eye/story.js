// Red-Eye's whole story, as data. A night is eight chimes. Visiting somebody
// costs one. What you do is forgotten at the last chime; what you know is not.
//   st.known   facts, kept for ever          st.night  how many nights so far
//   st.t       chime, 1..8                   st.done   things true tonight only
export const CHIMES = 8
export const CLOCK = ['', '00:10', '00:50', '01:30', '02:10', '02:50', '03:30', '04:10', '04:50']
export const PEOPLE = {
  ines: { name: 'Ines', where: 'Seat 9F', color: '#ffb35c' },
  tamm: { name: 'Mr. Tamm', where: 'Seat 14C', color: '#c9a27a' },
  bram: { name: 'Bram', where: 'Seat 31D', color: '#7fb8ff' },
  odile: { name: 'Odile', where: 'Galley', color: '#ff8fa8' },
  captain: { name: 'Captain Sol', where: 'Flight deck', color: '#e8e2ff' },
  you: { name: 'You', where: 'Seat 23A', color: '#9fe8c9' },
}
export const FACTS = {
  loop: ['you', 'The night starts over. Only you seem to notice.'],
  magazine: ['you', 'The in-flight magazine has a page on rare clouds.'],
  sea: ['you', 'From the back window, at 02:50 and 03:30, the clouds look like the sea from underneath.'],
  asperitas: ['you', 'The cloud like an upside-down sea is called asperitas.'],
  coat: ['you', 'There is a coat on 23B, the seat beside yours. Nobody has claimed it.'],
  seat: ['you', 'You bought both seats yourself. 23B was for the coat.'],
  letter: ['you', 'The letter in the coat is from your sister. It says: come anyway.'],
  wish: ['you', 'At midnight you looked at the letter and said, “Not yet.”'],
  form: ['ines', 'Her father will be at the gate in a ridiculous yellow hat, so she cannot miss him.'],
  inesdad: ['ines', 'She is going to live with a father she has met four times.'],
  clouds: ['ines', 'She collects clouds in a notebook. One page is empty: she has never seen the sea one.'],
  tin: ['ines', 'She keeps a tin of lost things. There is a tiny brass key in it.'],
  watch: ['tamm', 'His pocket watch stopped at midnight. He has lost its winding key.'],
  shop: ['tamm', 'He is flying to sell his clock shop. He does not want to.'],
  juno: ['tamm', 'His apprentice, Juno, has been fixing clocks in secret, at night, better than he can.'],
  heard: ['tamm', 'At midnight he heard somebody a few rows back say, “Not yet.”'],
  audition: ['bram', 'He has an audition in the morning with a song that has no ending.'],
  grandma: ['bram', 'His grandmother sang him the song. She was cabin crew, long ago.'],
  ending: ['bram', 'Odile hums the missing ending when she thinks she is alone. 02:50 and 03:30.'],
  last: ['odile', 'This is her last flight, after thirty-four years.'],
  knock: ['odile', 'The flight deck opens to a knock: two, one, two.'],
  neverseen: ['odile', 'In thirty-four years she has never watched a sunrise from the air. She was always pouring coffee.'],
  tally: ['captain', 'The captain remembers too. Her logbook has two hundred and twelve marks in it.'],
  ahead: ['captain', 'Morning is dead ahead. It just never gets any closer.'],
  needs: ['captain', 'She will not land while anyone aboard still wants it to be night.'],
}
const k = (st, ...f) => f.every((x) => st.known.includes(x))
const d = (st, ...f) => f.every((x) => st.done.includes(x))
export const READY = ['ines', 'tamm', 'bram', 'odile', 'you']
export const ready = (st) => READY.filter((p) => d(st, p + '!'))

// Where everybody is, by chime.
export const at = {
  ines: (t) => (t <= 4 ? 'front' : t <= 6 ? 'back' : 'front'),
  tamm: () => 'middle', bram: (t) => (t === 3 ? 'galley' : 'rear'), odile: (t) => (t === 3 || t === 4 ? 'middle' : 'galley'), captain: () => 'deck', you: () => 'seat',
}
export const PLACES = {
  seat: { name: 'Your seat', sub: '23A, by the window' }, front: { name: 'Row 9', sub: 'towards the front' }, middle: { name: 'Row 14', sub: 'over the wing' },
  rear: { name: 'Row 31', sub: 'where the engines hum' }, galley: { name: 'The galley', sub: 'a curtain, a warm light' }, back: { name: 'The back window', sub: 'by the last door' }, deck: { name: 'The flight deck', sub: 'a closed door' },
}
// Topics: q the line you pick, a what happens. learn → facts, do → tonight only,
// if → when offered, end → closes the visit.
const T = (q, a, o = {}) => ({ q, a, ...o })
export const SCENES = {
  seat(st) {
    const topics = [
      T('Look out of the window', st.t >= 5 && st.t <= 6 ? 'Cloud, all the way down, lit from above. From here the wing hides most of it. The people at the back must have a wonderful view.' : 'The wing light blinks. Below it, nothing. Above it, more stars than seem strictly necessary. The moon has been in the same corner of the window for a long time now.'),
      T('Read the in-flight magazine', k(st, 'sea') ? 'Page 40: “Ten Clouds You Will Probably Never See.” Number seven is a photograph of exactly the thing you saw from the back window. Asperitas, it says. From the Latin for roughness. It looks like the sea seen from underneath.' : 'Page 40: “Ten Clouds You Will Probably Never See.” You read all ten. None of them mean anything to you yet, and by the time you reach the crossword you have forgotten the names.', { learn: k(st, 'sea') ? ['magazine', 'asperitas'] : ['magazine'], hideIf: 'asperitas' }),
      T('Look at the coat on 23B', 'Grey wool, good buttons, folded with care. It has had the seat to itself all night. It smells faintly of a house you used to know. You do not touch it. It must belong to someone.', { learn: ['coat'], hideIf: 'coat' }),
      T('Put your hand in the pocket of your own coat', 'An envelope, opened and refolded so many times that the creases have gone soft.\n\n“I know what I said at the funeral. I know what you said too. The baby is due on the ninth and I have painted the spare room twice. Come anyway. — M.”\n\nSix years. You bought a seat for the coat because it was Mum’s, and you could not put it in the hold.', { learn: ['letter'], if: k(st, 'seat'), hideIf: 'letter' }),
      T('Remember what you did at midnight', 'You had the letter in your lap. The cabin lights went down, and the little plane on the screen crossed the date line. You thought about the arrivals gate. You thought about her face.\n\n“Not yet,” you said. Just that. Out loud, to nobody.\n\nThen a chime.\n\nOh.', { learn: ['wish'], if: k(st, 'letter', 'heard'), hideIf: 'wish' }),
      T('Write back to your sister', '“I land at seven. I have Mum’s coat. I think it should be yours. I am frightened, and I am coming anyway.”\n\nYou read it once and do not change a word. The moon, in the corner of the window, moves by about the width of a fingernail.', { do: ['you!'], if: k(st, 'wish') && !d(st, 'you!'), gold: true }),
    ]
    return { who: 'you', open: st.t === 1 ? (st.night === 1 ? 'You wake with your forehead against the cold window. Seat 23A. The cabin is dark and everyone near you is asleep. A soft chime has just sounded, and you have the feeling it is not the first.' : pick(st, ['A chime. The cold window against your forehead. 23A. Again.', 'You open your eyes a moment before the chime this time.', 'Chime. Window. Moon. Your mouth still tastes of the chocolate you drank last night, which was also tonight.', 'You wake, and somewhere ahead in the dark a small girl turns a page. Right on time.'])) : 'Your seat has kept your shape. The blanket is still warm.', topics }
  },
  front(st) {
    if (st.t >= 7) return { who: 'ines', open: 'Ines has fallen asleep sitting up, pencil in hand, with her notebook open on the tray. The tin rattles gently with the engines.', asleep: true, topics: [T('Read the open page', 'Forty-one clouds, drawn with great seriousness and coloured in. Cirrus, “like hair”. Cumulus, “like a boring sheep”. The last page has a title, underlined twice, and nothing beneath it: THE SEA ONE.', { learn: ['clouds'] }), T('Pull the blanket up to her chin', 'She says “stratus” very clearly, and does not wake.')] }
    if (at.ines(st.t) !== 'front') return { who: null, open: 'Seat 9F is empty. A blanket, a pencil and a biscuit with one precise bite out of it. She has gone to look out of somebody else’s window.', topics: [] }
    if (d(st, 'ines!')) return { who: 'ines', open: 'Ines is drawing a man in an enormous hat. She has given him forty-two clouds to stand under.', topics: [T('Tell her it is a good likeness', '“You haven’t seen him either,” she says. “But thank you.”')] }
    return { who: 'ines', open: st.known.includes('clouds') ? 'Ines is nine, travelling alone, and wide awake. She looks up from her notebook as if you had an appointment.' : 'A girl of about nine is drawing by the light of her tray table. A label round her neck says UNACCOMPANIED MINOR, and someone, probably her, has crossed out MINOR.', topics: [
      T('Ask what she is drawing', '“Clouds. I’ve got forty-one.” She turns the pages for you, quickly, as if you might not deserve them. “There’s one I haven’t got. It looks like the sea if you were underneath it. I saw it in a book but the book didn’t say the name. You can’t draw it properly if you don’t know its name.”', { learn: ['clouds'], hideIf: 'clouds' }),
      T('Ask who is meeting her', 'She draws for a while before she answers. “My dad. I’ve met him four times. He’s all right. He sends postcards.” The pencil stops. “What if I don’t know which one he is?”', { learn: ['inesdad'], hideIf: 'inesdad' }),
      T('Ask what is in the tin', '“Lost things. People drop them. I’m looking after them.” A button, a foreign coin, an earring, a tiny brass key no longer than your thumbnail. “You can’t have one for nothing. That’s not how lost things work.”', { learn: ['tin'], hideIf: 'tin' }),
      T('“It’s called asperitas.”', 'She goes very still. She writes it at the top of the empty page, checking the spelling with you letter by letter, and then she looks at it for a long time.\n\n“Okay,” she says, and opens the tin. “You can have one thing.”\n\nYou take the little brass key.', { if: k(st, 'asperitas', 'clouds') && !d(st, 'key'), do: ['key'], gold: true }),
      T('Tell her about the yellow hat', '“He wrote it on your form. He’ll be at the gate in a ridiculous yellow hat, so you can’t miss him. He underlined ridiculous.”\n\nShe thinks about this with her whole face.\n\n“He was worried about it too,” she says slowly. And then: “I hope it’s really bad.” She turns to a clean page. For the first time tonight she looks toward the front of the plane, where the morning would be.', { if: k(st, 'form', 'inesdad'), do: ['ines!'], gold: true }),
    ] }
  },
  middle(st) {
    const od = at.odile(st.t) === 'middle'
    const o = od ? [
      T('Ask Odile, passing with the trolley, for something warm', '“For you? At this hour?” She has a voice like a lamp being turned on. She makes you a chocolate without measuring anything. “Thirty-four years. If I spill one tonight, of all nights, I’ll scream.” She taps her badge. “Last flight. Don’t tell the others. They’ll be nice about it.”', { who: 'odile', learn: ['last'] }),
    ] : []
    if (st.t <= 3 || st.t === 8) return { who: od ? 'odile' : 'tamm', open: `The old man in 14C is asleep with his chin on his chest, one hand closed round a pocket watch.${od ? ' Odile, the flight attendant, is steering a trolley past him with great delicacy.' : ''}`, asleep: true, topics: [T('Look at the watch', 'A lovely thing, older than he is. It says midnight. The second hand is not moving. On the back is a square hole where a winding key should go.', { learn: ['watch'], hideIf: 'watch' }), ...o] }
    const midnight = T('Ask if he noticed anything at midnight', '“I notice every midnight. It’s my trade.” He tilts his head. “Somebody spoke. Behind me, eight or nine rows. Quite softly. They said, ‘Not yet.’ And then this stopped.” He looks at you over his glasses. “Whoever it was, I thought: yes, quite right.”', { learn: ['heard'], if: k(st, 'watch', 'loop'), hideIf: 'heard' })
    if (d(st, 'tamm!')) return { who: 'tamm', open: 'Mr. Tamm is writing a letter on the back of a sick bag, in beautiful handwriting. The watch lies ticking at his elbow. It is the loudest thing on the plane.', topics: [T('Ask who it is to', '“Juno. I am telling her where I hid the good screwdrivers.”'), midnight, ...o] }
    return { who: 'tamm', open: 'Mr. Tamm is awake, polishing a pocket watch that is not going. He nods at the seat beside him as if it were a workbench.', topics: [
      T('Ask about the watch', '“Stopped at midnight. Sixty years, not once, and tonight it stops.” He shows you the square hole in the back. “I had the key when I sat down. Little brass thing. Somebody will have picked it up. People do.”', { learn: ['watch'], hideIf: 'watch' }),
      T('Ask where he is going', '“To sign a paper.” He breathes on the glass and wipes it. “I have a clock shop. In the morning I’ll have sold it to a man who wants to put a phone shop there. A perfectly nice man.” He wipes it again.', { learn: ['shop'], hideIf: 'shop' }),
      T('Ask if there is nobody to take it on', '“There’s Juno. My apprentice. She thinks I don’t know she comes back at night and redoes my repairs.” He smiles at the watch. “They’re better, too. I never said. You always think there’ll be a day for saying.”', { learn: ['juno'], if: k(st, 'shop'), hideIf: 'juno' }),
      midnight,
      T('Give him the brass key', d(st, 'key') && k(st, 'juno') ? 'He does not ask where you found it. He fits it, gives it eleven careful turns, and the watch begins to tick so loudly that a man across the aisle opens one eye.\n\n“Give her the shop,” you say. “Juno. Don’t sell it. Tell her you know.”\n\nHe listens to the watch for a while. “She’ll be unbearable,” he says, and he looks forty years younger. “What time do we land?”' : 'He fits it, turns it eleven times, and the watch ticks. He listens, smiling. Then, slowly, the smile goes, and a moment later so does the tick.\n\n“It isn’t the spring, then,” he says. “It’s me. I’m in no hurry for it to be tomorrow.”', { if: d(st, 'key') && !d(st, 'wound'), do: k(st, 'juno') ? ['tamm!', 'wound'] : ['wound'], learn: k(st, 'juno') ? [] : ['shop'], gold: true }),
      ...o,
    ] }
  },
  rear(st) {
    if (at.bram(st.t) !== 'rear') return { who: null, open: 'Row 31. In 31E, wearing a seat belt, sits an enormous double bass in a soft black case. 31D is empty. He has gone to beg the galley for tea.', topics: [T('Say good evening to the bass', 'It hums very slightly, in time with the engines. A low E, or close to it.')] }
    if (d(st, 'bram!')) return { who: 'bram', open: 'Bram is playing with his eyes closed, so quietly that you feel it in the floor more than hear it. All along the plane, people are breathing in time.', topics: [T('Stay for the ending', 'Four notes, and then a fifth that opens like a door. He plays it again. He is going to play it perfectly in the morning.')] }
    return { who: 'bram', open: st.known.includes('audition') ? 'Bram’s left hand is walking up and down the neck of a bass that is not there. It stops, as always, in the same place.' : 'A big, worried young man is fingering an invisible instrument. The real one is strapped into the seat beside him. It has its own blanket.', topics: [
      T('Ask why the bass gets a seat', '“She’s seventy years older than me and she’s got the audition. I’m just carrying her.” He laughs, not very well. “Nine o’clock tomorrow. I’ve got one song that’s really mine, and it hasn’t got an ending. I’ve been stopping on the same note since I was twelve.”', { learn: ['audition'], hideIf: 'audition' }),
      T('Ask where the song comes from', '“My gran. She used to sing it when I couldn’t sleep. I always was asleep before the end, wasn’t I? That was the point.” He looks up at the luggage racks. “She flew, you know. Cabin crew. Used to say all the girls sang it, on the night routes.”', { learn: ['grandma'], if: k(st, 'audition'), hideIf: 'grandma' }),
      T('Hum him the ending', 'You are not a singer. You hum it anyway: down, down, up, and hold.\n\nHis hand finds the notes in the air. He goes white, then pink. Then he turns round and, very gently, starts undoing the case.\n\n“Nobody will mind,” he says. “Will they?”\n\nNobody minds.', { if: k(st, 'ending', 'audition'), do: ['bram!'], gold: true }),
      ...(k(st, 'grandma') && !k(st, 'ending') ? [T('Ask if any of the crew would still know it', '“From back then? They’d have to have been flying thirty years.” He shrugs. “And you’d have to catch them singing.”')] : []),
    ] }
  },
  galley(st) {
    const br = at.bram(st.t) === 'galley'
    if (at.odile(st.t) !== 'galley') return { who: br ? 'bram' : null, open: `The galley is lit and empty. A clipboard hangs from a hook. The urn ticks as it cools.${br ? ' A big young man is trying to make tea without touching anything.' : ''}`, topics: [
      T('Read the clipboard', 'The passenger list. 23A, your name. 23B, your name again, and a note in someone’s neat hand: “seat bought for coat”.\n\nYou read it twice. Your coat.', { learn: k(st, 'coat') ? ['seat'] : [], hideIf: 'seat' }),
      T('Read the form pinned behind it', 'UNACCOMPANIED MINOR: INES, 9F. Person meeting: father. Under “how will the child recognise you?” he has written: “I will wear a RIDICULOUS yellow hat. Please tell her. I am very nervous.”', { learn: ['form'], hideIf: 'form' }),
      ...(br ? [T('Help him with the tea', '“Thanks. Do you think anyone would mind if I practised? No. They would. Never mind.” He carries the cup away in both hands. “Nine o’clock,” he tells it.', { who: 'bram', learn: ['audition'] })] : []),
    ] }
    const alone = st.t === 5 || st.t === 6
    const listen = T('Listen until she finishes', alone ? 'It is the kind of tune that knows where it is going. She reaches the end and starts wiping the same spot again. “Oh! You’ll give me a heart attack,” she says, seeing you. “That? We all used to sing it, on the night routes. It’s only for getting people to sleep.”' : '', { learn: ['ending'], if: alone, hideIf: 'ending' })
    if (d(st, 'odile!')) return { who: 'odile', open: `Odile has taken off her apron and folded it into a perfect square. She keeps smoothing it${alone && !k(st, 'ending') ? ', and humming to herself: down, down, up, and hold' : ''}.`, topics: [listen, T('Ask if she is all right', '“I’m having the time of my life,” she says crossly, and blows her nose.')] }
    return { who: 'odile', open: alone && !k(st, 'ending') ? 'You stop with your hand on the curtain. Odile is wiping down the counter and humming to herself: an old tune, a night-time one. Down, down, up, and hold.' : 'Odile is putting the galley in order. It was already in order.', topics: [
      listen,
      T('Ask how long she has been flying', '“Thirty-four years. Until about seven o’clock this morning.” She straightens a stack of cups. “People ask what I’ll do. As if it were a question.”', { learn: ['last'], hideIf: 'last' }),
      T('Ask what the sunrises are like', '“Do you know, I couldn’t tell you? That’s breakfast. I’ve been pouring coffee through every one of them.” She laughs, and it catches on something. “Eleven thousand sunrises. I’ve seen the backs of a lot of heads.”', { learn: ['neverseen'], if: k(st, 'last'), hideIf: 'neverseen' }),
      T('Ask how you would talk to the captain', '“You wouldn’t, love.” She considers you. Perhaps you look tired. “Two knocks, one, two. She likes a chocolate at about this time. If anyone asks, I never said.”', { learn: ['knock'], if: k(st, 'loop'), hideIf: 'knock' }),
      T('“The captain is keeping a seat for you. For the sunrise.”', 'She puts down the cup she is holding. She picks it up again. She puts it down.\n\n“But who’ll do the coffee?”\n\n“We will,” says somebody behind you; it turns out half of row 12 is awake.\n\nOdile takes off her apron. “Well,” she says. “Well, then. It had better be a good one.”', { if: d(st, 'invite') && k(st, 'neverseen'), do: ['odile!'], gold: true }),
    ] }
  },
  back(st) {
    const sea = st.t === 5 || st.t === 6, ines = at.ines(st.t) === 'back'
    return { who: ines ? 'ines' : null, open: sea ? `The last window on the left. You lean in, and stop breathing for a moment. The clouds below have turned to water: long slow waves, hollow and shining, as though you were lying on the bottom of the sea and looking up.${ines ? ' Ines is already there, nose to the glass, not drawing.' : ''}` : 'The last window on the left. Dark, and a flat grey floor of cloud. Somebody has left a small nose-print on the glass.', topics: [
      ...(sea ? [T('Fix it in your memory', 'You look until you are sure you would know it again. There is a name for this. There is a name for everything; you saw a whole page of them somewhere.', { learn: ['sea'], hideIf: 'sea' })] : []),
      ...(ines && !d(st, 'ines!') ? [T('Ask why she isn’t drawing it', '“I told you. I don’t know what it’s called.” Her breath fogs the glass. “It’s only here for a bit. It’ll be gone when I find out. That’s always what happens.”', { learn: ['clouds'] })] : []),
      ...(!sea ? [T('Wait a little', 'Nothing changes. The nose-print fades. She must come here later in the night.')] : []),
    ] }
  },
  deck(st) {
    if (!k(st, 'knock') && st.t < 8) return { who: null, open: 'A plain grey door with a small round eye in it. You knock. Nothing. You knock again, more politely. The eye considers you. Still nothing. There must be a trick to it.', topics: [] }
    const n = ready(st).length, all = n === READY.length
    const open = !k(st, 'tally') ? 'The door opens. Beyond it: a hundred small lights, and a woman with silver hair and her shoes off.\n\n“23A,” says Captain Sol. “You took your time.”' : all ? 'The captain is already standing. Her shoes are on. The first grey line of morning lies along the bottom of the glass, and for once it is getting wider.\n\n“Listen to them,” she says. Behind you, the whole plane is awake.' : 'Two, one, two. “Come in, 23A,” says Captain Sol, without turning round.'
    return { who: 'captain', open, topics: [
      T('“You remember?”', 'She holds up the logbook. Neat bundles of five, page after page. “Two hundred and twelve nights. The fuel doesn’t drop. The coffee doesn’t run out. I thought I was the only one.” She offers you the co-pilot’s chair. “It’s peaceful, isn’t it? That’s the trouble with it.”', { learn: ['tally'], hideIf: 'tally' }),
      T('Ask why we don’t land', '“Morning’s right there.” She points along the nose. “Has been all night. I fly towards it and it keeps its distance, like a cat.”', { learn: ['ahead'], if: k(st, 'tally'), hideIf: 'ahead' }),
      T('Ask what would bring it closer', '“I’ve had time to think about that. I’d say somebody made a wish, and it was a wish a lot of people were ready to sign.” She counts on her fingers. “The girl in nine. The old gentleman. The lad with the bass. Odile. And somebody in row 23.” A look. “I’ll not land on people who still want it to be night. But if they were ready, all of them, on the same night… come and tell me.”', { learn: ['needs'], if: k(st, 'ahead'), hideIf: 'needs' }),
      T('Tell her Odile has never seen a sunrise', '“Never—?” She turns all the way round for the first time. “Thirty-four years, and I’ve been up here with the best seat in the house.” She clears a sandwich box off the jump seat. “You tell her this one’s hers. Tell her it’s an order.”', { if: k(st, 'neverseen', 'tally') && !d(st, 'invite') && !d(st, 'odile!'), do: ['invite'], gold: true }),
      T('“They’re ready. Take us down.”', '', { if: all, ending: 'arrivals', gold: true }),
      T('Ask how many are ready', `“By my count? ${['Nobody yet', 'One', 'Two', 'Three', 'Four'][n]}.” ${n >= 3 ? 'She has started putting her shoes on.' : 'She pats the logbook. “No hurry. That’s rather the point.”'}`, { if: k(st, 'needs') && !all }),
      T('“Just me, then. I’m ready to go.”', '', { if: d(st, 'you!') && k(st, 'needs') && !all, ending: 'alone', confirm: true }),
      T('“What if we just stayed?”', '', { if: k(st, 'needs') && st.night >= 3, ending: 'stay', confirm: true }),
    ] }
  },
}
const pick = (st, l) => l[(st.night * 7 + 3) % l.length]
export const ENDINGS = {
  arrivals: { name: 'Arrivals', text: ['“Ladies and gentlemen,” says the captain, “this is your morning.”', 'It comes up all at once, the way they do: a thin red wire, then gold, then everything. In the jump seat Odile says “Oh,” and nothing else for eleven minutes. Behind her somebody spills the coffee and nobody minds.', 'Bram plays the whole descent. The wheels touch on the last note, the one that opens like a door.', 'At the gate there is a man in the worst yellow hat you have ever seen. Ines looks him up and down. “It’s asperitas,” she tells him, and opens her notebook. “I’ll show you.”', 'Mr. Tamm sets his watch by the airport clock, then, on reflection, sets the airport clock by his watch.', 'You are the last one off. You have your mother’s coat over your arm. There is a woman by the barrier with paint on her sleeve and a hand on her enormous belly, looking for you in every face, and for a moment you think: not yet.', 'Then she sees you.', 'Now.'] },
  alone: { name: 'Only You', text: ['“I can’t land them,” says the captain. “But I expect I can land you.”', 'She presses something that is not on any diagram. A chime. You wake with your forehead against a cold window, and the window is a taxi’s, and it is morning, and it is raining.', 'You go to the house with the twice-painted room. The door opens before you knock. It is hard, and then it is easier, and then somebody puts the kettle on.', 'But some nights, late, you hear an engine go over, very high up. You think of a girl with an empty page. You think: I knew the name of it. I could have told her.', 'It is not too late. It is never too late, up there.'] },
  stay: { name: 'Holding Pattern', text: ['The captain looks at you for a long moment, then nods, and slips her shoes back off.', 'So you stay. You learn all their stories, and they tell them to you fresh every night. You learn to make the chocolate. You find the forty-second cloud, and the forty-third.', 'There are two hundred and thirteen marks in the logbook, and then five hundred, and then she starts a new book.', 'Nobody aboard is ever sad for longer than a night. Nobody is ever met at a gate.', 'A chime. The moon, in the corner of the window. Outside, dead ahead, patient as a cat, the morning waits for you to change your mind.'] },
  sleep: { name: 'Eight Hours', text: ['You close your eyes at the first chime and do not open them.', 'You sleep through the trolley, and the tune, and the sea in the sky. You sleep the way you slept as a child in the back of the car, sure that someone else knew the way.', 'It is the best night’s sleep you have had in six years. You wake up exactly where you started, and extremely well rested.'] },
}
export const NIGHTFALL = ['The last chime. The edge of the sky is almost grey. You see it, you are sure you see it, and then', 'Along the nose of the plane there is a line of light as thin as a hair. Everyone is about to wake up. And then', 'You hold on to the armrests and try to stay. You nearly do it this time. And then', 'The engines change their note, the way they do when a plane is thinking of coming down. And then']

export const newGame = () => ({ v: 1, night: 1, t: 1, known: [], done: [], seen: [], visits: 0, ends: [] })
export function scene(st, place) { const s = SCENES[place](st); s.topics = s.topics.filter((t) => (t.if === undefined || t.if) && !(t.hideIf && k(st, t.hideIf))); return s }
// Worth picking: never said, or it would tell you something new now.
export const fresh = (st, t) => !st.seen.includes(t.q) || (t.learn || []).some((f) => !st.known.includes(f))
export function choose(st, t) { const fresh = (t.learn || []).filter((f) => !st.known.includes(f)); st.known.push(...fresh); for (const x of t.do || []) if (!st.done.includes(x)) st.done.push(x); if (!st.seen.includes(t.q)) st.seen.push(t.q); return fresh }
// Leave where you are: a chime passes. Returns true when the night ends.
export function pass(st, visited = true) { if (visited) st.visits++; st.t++; return st.t > CHIMES }
export function dawn(st) { const slept = st.visits === 0; st.night++; st.t = 1; st.done = []; st.visits = 0; if (!st.known.includes('loop')) st.known.push('loop'); return slept }
