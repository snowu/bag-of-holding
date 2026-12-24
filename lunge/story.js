// What the giant remembers. Each memory can be mended (costs a health, lengthens
// your thread, calms her) or torn out (a black graft, and she sleeps worse).
export const MEMORIES = [
  { id: 'winter', zone: 0, title: 'The first winter', text: 'A wind with teeth, and a village the size of a crumb. She lay down between them. “Just for tonight,” she said, and nobody was old enough to know how long her nights were.', mend: 'You close it with small stitches. Somewhere far off, her breathing slows.', tear: 'It comes out in one long strip, still cold. It will make a good blade.' },
  { id: 'hand', zone: 0, title: 'Children on her hand', text: 'She holds very still while eleven children climb her thumb. One of them falls. She catches him with the other hand, so gently that he laughs. She has been holding still ever since.', mend: 'The tear closes over the laughing. You can hear it after you leave.', tear: 'You pull the laughing out by its end. It stops.' },
  { id: 'promise', zone: 1, title: 'The promise', text: '“We will wake you in spring,” says somebody small, with their hand on her eyelid. Spring comes. The somebody is busy. Spring comes. The somebody is old. Spring comes.', mend: 'You sew the hand back to the eyelid. It is what a promise is, mostly: thread.', tear: 'You take the promise. No one was using it.' },
  { id: 'song', zone: 1, title: 'A song with a hole in it', text: 'They used to sing to her at harvest. The tune is all here, but the words have been worn through at the fold, where she has gone over it and over it in the dark.', mend: 'You do not know the words either. You darn it with your own, and she hums the new part twice.', tear: 'A song is only a long string, if you pull it.' },
  { id: 'field', zone: 2, title: 'A field you know', text: 'You were a child here. You lay on your back on the warm hill and felt it move, and you told everyone, and no one believed you. She remembers you. She had been trying not to breathe.', mend: 'You leave the child on the hill and sew the summer shut around them.', tear: 'You cut yourself out of it. It hurts less than you expected, which is the bad part.' },
  { id: 'name', zone: 2, title: 'Her name', text: 'It is in the middle of everything, and it is very small. Nobody has said it in a thousand years. She has started to think it is the name of the hill.', mend: 'You stitch it where she will find it first, when she wakes.', tear: 'It fits in your eye like thread. Now it is your name.' },
]
export const RIVAL = { title: 'The other needle', text: 'It lies on its side with the last of its black thread around it. Somebody sent it in before you. Its thread ran out down here, and it has been trying ever since to make a loop big enough to get home. “Is it spring?” it says.', mend: 'You cut a length of your own thread and tie it on. It follows the red line up and out, not looking back.', tear: 'You take the black thread and wind it over the red. It does not try to stop you.' }
// People who live in there. do: what it costs and gives, read by deal() in sim.js.
// need: a flag from an earlier meeting. Every act has its own.
export const STRANGERS = [
  { id: 'moth', zone: 0, who: 'The moth keeper', text: 'An old man sits in the hollow behind her ear with a lamp and four hundred moths. “They eat the holes,” he says. “I only point.” One lands on your thread and does not bite.', opts: [
    { label: 'Let the moths look you over', note: 'Lose 1 health, take a graft', do: 'pay:1 graft', out: 'They take what was loose. It turns out you did not need it.' },
    { label: 'Give him thread for his coat', note: 'Heal 1, and a friend for later', do: 'heal:1 flag:moth', out: 'He sews badly and happily. “I’ll tell them you’re coming,” he says. Them?' }] },
  { id: 'tax', zone: 0, who: 'A surveyor', text: 'She has a brass chain and a wet map. “Eleven years,” she says, “and I still get a different number for the left arm. It keeps breathing.” She would like you to hold the other end.', opts: [
    { label: 'Hold the chain', note: '3 focus, and she remembers', do: 'focus:3 flag:survey', out: 'The number is different again. She writes it down as though it were a joke between them.' },
    { label: 'Ask what the map is worth', note: 'A better graft, and she sleeps worse', do: 'dark torn', out: 'You take the piece with the valley on it. She does not stop you. She looks at the hole.' }] },
  { id: 'tooth', zone: 0, who: 'A milk tooth', text: 'It is as big as a barn and someone has put a door in it. Inside: a bed, a kettle, a letter that begins “Dear whoever is next.”', opts: [
    { label: 'Sleep here', note: 'Heal 3', do: 'heal:3', out: 'You dream you are very large and somebody is being careful with you.' },
    { label: 'Read the letter', note: 'Your thread grows 1 tile', do: 'mended', out: '“It isn’t a nightmare,” it says. “It’s the same dream with nobody in it.” You fold it back the way it was.' }] },
  { id: 'choir', zone: 1, who: 'The rib choir', text: 'Nine women on a scaffold between two ribs, singing one note to keep the breath even. The ninth is asleep on her feet. They cannot stop to ask, so they look at you.', opts: [
    { label: 'Take the ninth part', note: 'Lose 1 health, 2 more health for good', do: 'pay:1 max:2 flag:choir', out: 'You hold it till she wakes. Your chest is a slightly different shape afterwards.' },
    { label: 'Walk through quietly', note: '2 focus', do: 'focus:2', out: 'The note dips as you go, and comes back up without you.' }] },
  { id: 'moth2', zone: 1, need: 'moth', who: 'The moth keeper’s brother', text: 'Same coat, worse sewing. “He wrote about you,” says the brother, holding up a sheet with nothing on it but small, tidy holes. “He says pick anything.”', opts: [
    { label: 'Pick a graft', note: 'Two grafts', do: 'graft:2', out: '“He said you’d take that one,” says the brother, which he cannot have.' },
    { label: 'Pick the lamp', note: 'Heal 4', do: 'heal:4', out: 'It is warm for much longer than a lamp should be.' }] },
  { id: 'smith', zone: 1, who: 'The heart smith', text: 'He works between beats. Hammer, wait, hammer. “Give me what you’re holding,” he says, “and I’ll give you what you should be.”', opts: [
    { label: 'Trade a weapon', note: 'Swap one weapon for another', do: 'weapon', out: 'He is already hammering the old one into something for the next of you.' },
    { label: 'Pump the bellows', note: '1 more health for good', do: 'max:1', out: 'For an hour the heart is a little louder than it needs to be.' }] },
  { id: 'eater', zone: 1, who: 'Something polite', text: 'It has a napkin. “I only eat what people don’t want any more,” it says. “You would be surprised how little it leaves me.”', opts: [
    { label: 'Feed it a graft', note: 'Lose a graft at random, take a black one', do: 'lose dark', out: 'It says it was delicious. It says you will not remember which one. You do not.' },
    { label: 'Sit with it a while', note: 'Heal 2, and she sleeps easier', do: 'heal:2 mended', out: 'You both say what you had for breakfast. It goes away a bit less thin.' }] },
  { id: 'clerk', zone: 2, who: 'The clerk of dreams', text: 'Shelves up into the dark, every one labelled in a hand like yours. “Returns or withdrawals?” he says, not looking up.', opts: [
    { label: 'Return something', note: 'Lose a graft at random, heal fully', do: 'lose heal:9', out: 'He stamps it. Something in the ceiling sighs and turns over.' },
    { label: 'Withdraw something', note: 'A black graft, and she sleeps worse', do: 'dark torn', out: '“It’s overdue already,” he says, and stamps your hand.' }] },
  { id: 'survey2', zone: 2, need: 'survey', who: 'The surveyor, again', text: 'She has got here first and does not know how. The chain goes past her and on into the dark, humming. “I’ve worked it out,” she says. “It’s not a number. It’s a pulse. Hold this end?”', opts: [
    { label: 'Hold it', note: 'Your thread grows 1 tile, 3 focus', do: 'mended focus:3', out: 'You stand there, both ends held, and for a moment the whole valley is one length of brass.' },
    { label: 'Tell her to go home', note: 'Two grafts', do: 'graft:2', out: '“After this bit,” she says, and gives you everything in her pockets.' }] },
  { id: 'you', zone: 2, who: 'You', text: 'You are sitting on the step with your thread wound up neat beside you. “I got this far,” you say. “I thought I’d wait and see if anyone better came.”', opts: [
    { label: 'Take the thread', note: 'Two grafts, lose 2 health', do: 'graft:2 pay:2', out: 'You hand it over. You look relieved, both of you.' },
    { label: 'Sit down too', note: 'Heal 3, and she sleeps easier', do: 'heal:3 mended', out: 'When you get up there is one of you again.' }] },
]
export const strangerFor = (s, z) => { const ok = STRANGERS.filter((e) => e.zone === z && !s.met.includes(e.id) && (!e.need || s.flags.includes(e.need))); return ok.find((e) => e.need) || ok[s.seed % (ok.length || 1)] }
// m = mended, t = torn
export const ENDINGS = {
  spring: { name: 'Spring', text: 'The eye opens, and it is an ordinary eye, and it is wet. “I had such a long dream,” she says, too quietly to hurt you, “and somebody kept tidying it.” She sits up so slowly that not one roof slate falls. In the valley they come out of their doors. Someone starts the harvest song and gets the words wrong. She knows them.' },
  morning: { name: 'Morning', text: 'The eye finds you, and for the first time in a thousand years it blinks. Far above, the hills shift and settle. She thanks you, very quietly, so as not to break you. There are holes in what she remembers. She does not mention them, and neither do you.' },
  stranger: { name: 'A stranger’s house', text: 'She wakes. She looks at the valley on her side as you would look at a coat that is not yours. She lifts it off, quite carefully, and sets it down, and walks away north. It is a clear, cold morning. The wind finds the village by lunchtime.' },
  nightmare: { name: 'The new nightmare', text: 'The eye closes. You have so much thread now, all of it black, and there is so much of her left to unpick. After a while you stop thinking of it as going in. After a while somebody up there threads another needle.' },
}
export const endingOf = (m, t) => (t >= 3 ? 'nightmare' : t > m ? 'stranger' : m >= 3 && !t ? 'spring' : 'morning')
