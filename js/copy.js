// Every line the shop shows along the bottom of the TV. Text only. {n} = a player's name, {m} = another one.
export const LIKELY = [
  'text their ex before 00:05', 'wake up next to a kebab and call it a relationship', 'fake a phone call to get out of a date', 'use the wrong name at the worst possible moment',
  'own something that has to be explained at airport security', 'get a tattoo tonight and a laser quote tomorrow', 'send it to the wrong group chat', 'kiss someone at midnight purely for logistics',
  'join a cult for the outfits', 'leave a voice note longer than the relationship', 'flirt their way out of a parking fine', 'have the loudest headboard on the street',
  'still have the handcuffs but not the key', 'bring up crypto in bed', 'announce Dry January and make it to lunch', 'own the most suspiciously heavy bedside drawer',
  'get back with the one we all agreed about', 'turn one drink into a passport problem', 'be on first-name terms with the pharmacist', 'say "five minutes away" from the shower',
  'cry in the taxi and tip beautifully', 'have a type, and the type is a problem', 'get thrown out of a place with no door policy', 'be the reason for a new house rule',
  'sleep with someone because of the accent', 'have a playlist for it. With a title', 'say "I love you" to a bartender tonight', 'be banned from a hotel, politely, in writing',
  'fall asleep in the middle of it', 'have already picked who they are kissing at midnight', 'have a second Instagram we do not know about', 'leave the party with less clothing than they came in',
  'call their boss "babe"', 'give a wedding speech that ends the wedding', 'get caught by their own mother. Again', 'peak tonight before eleven',
];
// t = real town, c = real cocktail, x = we made it up
export const FILTH = [
  ['Condom', 't', 'France. Yes, there is a sign. Yes, it gets stolen.'], ['Intercourse', 't', 'Pennsylvania. Amish country, too.'], ['Dildo', 't', 'Newfoundland, Canada. Lovely harbour.'], ['Climax', 't', 'Michigan. Quieter than you would think.'],
  ['Twatt', 't', 'Orkney, Scotland. Windy.'], ['Muff', 't', 'Ireland. It has a diving club.'], ['Penistone', 't', 'Yorkshire. Market on Thursdays.'], ['Shitterton', 't', 'Dorset. The sign is now a 1.5 tonne rock.'],
  ['Rectum', 't', 'The Netherlands. Goes in, comes out, nice canal.'], ['Bald Knob', 't', 'Arkansas. Known for strawberries.'], ['Middelfart', 't', 'Denmark. Excellent bridge.'], ['Blue Ball', 't', 'Pennsylvania. Not far from Intercourse.'],
  ['Tittybong', 't', 'Victoria, Australia. Population: not many.'], ['Cumming', 't', 'Georgia, USA. Has its own mayor.'], ['French Lick', 't', 'Indiana. Spa town, naturally.'], ['Petting', 't', 'Bavaria. Do not go too fast.'],
  ['Slippery Nipple', 'c', 'Sambuca and Irish cream.'], ['Screaming Orgasm', 'c', 'Vodka, Kahlua, amaretto, Irish cream.'], ["Angel's Tit", 'c', 'Prohibition-era. Cherry on top.'], ['Leg Spreader', 'c', 'Blue, green, and a mistake.'],
  ['Between the Sheets', 'c', 'Rum, cognac, triple sec. 1920s.'], ['Bend Over Shirley', 'c', 'Raspberry vodka and Sprite.'], ['Duck Fart', 'c', 'From Alaska. Of course it is.'], ['Monkey Gland', 'c', 'Gin and absinthe. Named after an actual surgery.'],
  ['Hanky Panky', 'c', 'The Savoy, London. Ada Coleman invented it.'], ["Satan's Whiskers", 'c', 'Gin, vermouth, orange. 1930.'], ['Buttery Nipple', 'c', 'Butterscotch schnapps. Regret.'], ['Corpse Reviver', 'c', 'You will want one tomorrow.'],
  ['Upper Fondling', 'x', 'We made it up. You wanted it to be real.'], ['Damp Widow', 'x', 'Made up. Sounds like gin, though.'], ['Throbbing-on-the-Wold', 'x', 'Made up. Would visit.'], ['The Unpaid Plumber', 'x', 'Made up. That is a film, not a drink.'],
  ['Great Gropington', 'x', 'Made up. Thankfully.'], ['Backdoor Mimosa', 'x', 'Made up. Please do not invent it tonight.'], ['Spankford St Mary', 'x', 'Made up. Very nice church, in our heads.'], ['Clammy Admiral', 'x', 'Made up. We have met him, though.'],
  ["Gland's End", 'x', 'Made up. So close.'], ['Sticky Bishop', 'x', 'Made up. The church has asked us to stop.'], ['Mount Awkward', 'x', 'Made up. That is a verb.'], ['The Lonely Hand', 'x', 'Made up. Served to one.'],
];
export const LINES = {
  welcome: ['Attention shoppers. The store is now closed. The fruit is not.', 'Attention shoppers. Tonight everything must go. Some of you sooner than others.'],
  join: ['{n} has been placed on the shelf.', '{n} is here. Lower your expectations.', 'Fresh delivery: {n}. Fresh is a strong word.', '{n} has arrived. Handle with care, or do not.', 'Please welcome {n}. Slightly bruised, priced accordingly.'],
  clap: ['Somebody has it. Nobody is saying who. It is {n}.', '{n} has tested positive. Do please mingle.'], clapout: ['The results are in. {n}: positive.', '{n} should make some phone calls.', '{n}. Two weeks of antibiotics.'],
  offout: ['{n} got off first. Classic.', '{n} has come off the table.', '{n} is down. Nobody is helping.', 'And {n} is in the punch.'],
  shame: ['Gary is a light sleeper. Gary is also a talker.', 'Shoes in hand. Dignity: not found.'], caught: ['{n}! Stay for breakfast!', 'Gary has seen {n}.', '{n}, you forgot your underwear.', 'Gary would like to talk about us, {n}.'],
  pull: ['Timing is everything. Ask your parents.', 'Do not be the one who said they would and did not.'], pullwin: ['{n} pulled out magnificently.', '{n}. What control.', 'Textbook from {n}.'], pullfail: ['{n} did not pull out. Congratulations to the family.', '{n} committed. Nobody asked for that.'],
  size: ['It is not the length. It is the length.', 'An honest measurement, please.'], sizewin: ['{n}. Suspiciously accurate.', '{n} knows exactly what that looks like.'], sizelose: ['{n} was off by {m} centimetres. Exaggerating again.'],
  cork: ['Firm grip. Steady rhythm. It is only a bottle.', 'Shake it like nobody is judging. Everybody is judging.'], corkearly: ['{n} went early. It happens.', '{n}. Already? Right.', 'It is fine, {n}. Really. It is fine.'], corkwin: ['{n} goes highest. Somebody mop the ceiling.'],
  cop: ['You have had two drinks? Two what, sir. Buckets?', 'Walk the line, please. The line, sir.'], copout: ['{n} is under arrest.', '{n} hugged the pavement.', '{n}. Horizontal.'],
  town: ['Three doors. One correct answer. No phones. Well.', 'Is it a town, a cocktail, or did we make it up?'], likely: ['Vote with your heart. Then deny it.', 'Anonymous voting. We will all know.'],
  bottom: ['{n} and {m}. You are the low hanging fruit.', '{n}. {m}. Reduced to clear.', 'Clearance on aisle two. {n} and {m}.'], duel: ['Two enter. One gets juiced.', 'Swords up. Standards down.', 'Mind the edge. And each other.'],
  hit: ['Ooh. That was the good side.', 'Juice on aisle three.', 'That will leave a mark, and a stain.'], clash: ['Swords crossed. Eyes met. Awkward.'], ringout: ['{n} fell off. Unassisted.'],
  dead: ['{n} is now a smoothie.', 'Clean-up on aisle four. It is {n}.', '{n} has been discontinued.', 'Would {n} please report to the blender.', '{n}. Best before: just now.'],
  revive: ['Attention shoppers. We found {n} at the back of the fridge.'], final: ['This is the final. {n}. {m}. One shelf.'], champ: ['{n} is the last fruit standing. Everyone else is a drink.'],
  rank: ['{n} takes it. Try to be happy for them.', '{n} wins. Smug, but fair.', 'First place, {n}. Insufferable already.', '{n} on top. Not for the first time, we hear.'], last: ['{n} came last. Or first, depending on the context.', 'And {n}, bless.', '{n} finished last, which some people consider polite.'],
  idle: ['Would the owner of the pineapple please stop turning it upside down.', 'A reminder that the melons are for display only.', 'Lost property has a single sock, a wedding ring, and someone called Kevin.', 'Staff announcement. We know what happened in the walk-in fridge.'],
};
export const line = (k, n = '', m = '') => { const a = LINES[k]; const s = a[Math.floor(Math.random() * a.length)]; return s.replaceAll('{n}', n).replaceAll('{m}', m); };
