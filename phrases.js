// LilQuill's phrasebook. Each row describes one meaning. Keep the examples
// as complete sentences so writers can see the grammar a choice calls for.
const actions = `
say quietly,say softly,speak softly,speak quietly,talk quietly,talk softly,say in a low voice|A lowered voice|whisper=barely audible,murmur=soft and low,mutter=under the breath,breathe=almost without sound|“Leave the latch up,” she [whispered].
say loudly,speak loudly,talk loudly,call out|A voice that carries|shout=to be heard,yell=urgent or angry,call=to reach someone,bellow=deep and loud,roar=overpowering|From the other bank he [called] my name.
say angrily,say sharply,speak angrily,reply angrily,answer angrily,say harshly|Anger in the voice|snap=short and sharp,growl=low and hostile,snarl=an audible threat,bark=an abrupt command,hiss=through clenched teeth|“Out,” the captain [barked].
say in reply,say in response,say back,answer back|Giving an answer|reply=neutral,respond=measured,retort=a sharp comeback,counter=with an objection|“Then keep the ring,” she [retorted].
say sadly,say unhappily|Sorrow in the voice|lament=express grief,murmur=softly,sigh=on a long breath|“He never saw it bloom,” Ada [sighed].
speak unclearly,speak indistinctly,say indistinctly|Hard to make out|mumble=unclear syllables,mutter=low and indistinct,slur=sounds run together|He [mumbled] something into his scarf.
speak quickly,talk quickly,talk fast,speak fast|Words in a rush|babble=excited or confused,gabble=too fast for clarity,chatter=light and lively,rattle on=at length|The twins [chattered] all the way home.
talk too much,talk a lot|Speaking at length|ramble=without a clear point,prattle=about small things,drone on=in a flat voice,chatter=lively talk|He [rambled] until even the fire went out.
ask for help,ask desperately,beg for help|An urgent request|plead=with feeling,beg=with desperation,implore=directed at someone,beseech=formal or literary|“Just one more hour,” he [pleaded].
ask again and again,ask repeatedly|Repeated requests|pester=persistently,nag=with irritation,badger=with pressure|The children [pestered] him for a story.
laugh quietly,laugh softly,laugh a little|Laughter held in|chuckle=warm and low,giggle=light or nervous,snicker=often mocking,titter=brief and restrained|Somewhere behind the curtain a child [giggled].
laugh loudly,laugh hard,laugh a lot|Laughter let loose|guffaw=sudden and hearty,roar=loud and sustained,cackle=sharp and high,howl=uncontrolled|The whole table [roared] with laughter.
smile widely,smile broadly,smile happily,smile brightly|An open smile|grin=broadly,beam=with visible pleasure|The boy [beamed] at his muddy reflection.
cry loudly,cry hard,cry a lot|Audible distress|sob=in broken breaths,wail=in a long cry,bawl=loudly and freely,howl=with anguish|A baby [wailed] in the next carriage.
cry quietly,cry softly,shed tears|Tears without a shout|weep=shed tears,whimper=small sounds of distress,sniffle=trying to hold back|She [wept] into the sleeve of his coat.
walk slowly,move slowly,go slowly,walk very slowly|An unhurried or difficult walk|amble=at ease,stroll=for pleasure,trudge=with effort,shuffle=barely lifting the feet,plod=with heavy steps,saunter=casually confident|We [trudged] home through the wet sand.
walk quickly,walk fast,move quickly,go quickly,walk briskly,move fast|Moving with speed|hurry=under time pressure,stride=long purposeful steps,rush=with urgency,scurry=short quick steps,dash=in a sudden burst|She [strode] across the empty platform.
walk quietly,walk silently,move quietly,move silently,walk carefully|Trying not to be heard|tiptoe=on the toes,creep=slow and low,sneak=avoiding notice,slip=quickly and quietly|He [tiptoed] past the sleeping dog.
walk heavily,walk angrily|Heavy steps|stomp=forceful and noisy,tramp=steady heavy steps,stamp=with emphasis,lumber=awkward with weight|Boots [tramped] up the stairs.
walk aimlessly,walk around,wander around|No fixed destination|wander=without a route,roam=over a wide area,meander=along a winding path,drift=as if carried|They [meandered] through the market.
walk unsteadily,move unsteadily|An uncertain footing|stagger=almost falling,stumble=catching a foot,reel=off balance,lurch=a sudden movement|The deck tilted and I [staggered] sideways.
run quickly,run fast,run very fast,run suddenly|A burst of speed|sprint=at top speed,dash=a short rush,race=with urgency,bolt=suddenly in alarm|At the crack of the gate the mare [bolted].
run away,get away,run off|Getting out of danger|flee=from a threat,escape=break free,bolt=sudden flight,retreat=draw back|The last guests [fled] through the kitchen.
go away,walk away,go out,leave suddenly|Leaving a place|leave=neutral,depart=formal,withdraw=quietly or deliberately,exit=through a way out|The musicians [withdrew] one by one.
turn around,turn quickly,turn suddenly|A change of direction|pivot=on a point,spin=quickly,whirl=with sudden energy,swivel=around an axis|She [whirled] at the sound of the key.
fall down,fall suddenly|Losing balance or height|tumble=turning over,collapse=giving way,plunge=steeply,drop=straight down|The books [tumbled] from the shelf.
look quickly,look briefly,take a quick look,look for a moment|A momentary look|glance=briefly,peek=secretly,peep=through a narrow gap|I [glanced] at the empty chair.
look at,look closely,look carefully,look intently,look hard|Attention to detail|study=examine with care,inspect=check for flaws,scrutinise=question every detail,examine=look closely at,observe=watch attentively|He [studied] the crease in the photograph.
look angrily,look fiercely,stare angrily|Anger in the eyes|glare=direct anger,glower=dark and brooding,scowl=a tightening of the face|She [glowered] at him over the rim of her cup.
look for,search for,try to find|Looking for something|seek=deliberately,hunt for=with persistence,track down=follow clues,locate=find successfully|They [sought] a way across the marsh.
look back,think back,think about the past|Returning to a memory|remember=bring to mind,recall=retrieve a detail,reminisce=tell a memory,reflect=consider its meaning|For an hour they [reminisced] about the old house.
think carefully,think deeply,think hard,think about,think over|Weighing an idea|ponder=slowly,consider=weigh the options,contemplate=at length,deliberate=before a decision,reflect=often followed by “on”|For once he [considered] the cost.
make a decision,make up my mind,make up your mind,make up her mind,make up his mind,make up their minds|Reaching a choice|decide=settle the question,choose=select an option,resolve=commit to a course|By morning I had [decided] to stay.
make a mistake,get it wrong|An error|err=formal,slip up=informal,misjudge=assess badly,blunder=make a conspicuous mistake|We [misjudged] the strength of the tide.
make a change,make changes,make different|Changing something|alter=change a detail,modify=adjust for a purpose,revise=work over a draft,adapt=fit new conditions|We [revised] the final scene.
make better,make improvements,make an improvement|Improving something|improve=make better,refine=adjust small details,enhance=bring out a quality,strengthen=make more effective|She [refined] the design in pencil.
make worse,cause more trouble|Adding to a problem|worsen=make more serious,aggravate=increase the difficulty,exacerbate=formal|The rain [worsened] the flooding.
make clear,make it clear|Making a point understood|clarify=remove doubt,explain=give reasons,specify=state precisely|The letter [clarified] one thing.
make an effort,make an attempt,give it a try|An attempt|try=plain,attempt=deliberate,strive=sustained effort,endeavour=formal|He [tried] the key again.
take a break,have a rest,take a rest|A pause in work|pause=briefly,rest=recover strength,relax=release tension|At the bend we [paused] for water.
take a deep breath,breathe in deeply,breathe in|Drawing breath|inhale=draw air in,gasp=with sudden need,sniff=briefly through the nose|She [inhaled] the salt air.
breathe heavily,breathe hard,breathe quickly|Laboured breathing|pant=quickly after effort,gasp=struggling for air,wheeze=with an audible whistle,puff=in short bursts|He [panted] at the top of the stairs.
let out a breath,breathe out|Releasing breath|exhale=neutral,sigh=with emotion,puff=in a short burst|The room seemed to [exhale].
shake slightly,shake a little,tremble slightly|A small involuntary movement|quiver=rapid and slight,tremble=with fear or weakness,shiver=with cold or emotion,twitch=briefly in one spot|A leaf [quivered] in the still air.
shine brightly,glow brightly|A source of light|blaze=with intensity,gleam=with a clean light,sparkle=in many points,dazzle=almost blinding|The snow [dazzled] us.
shine faintly,glow softly,shine softly|A little light|glimmer=faintly,flicker=changing quickly,shimmer=softly in motion,glow=steadily|One window [glimmered] across the bay.
hold tightly,hold on tightly,grab tightly|A firm grip|grip=firmly,clutch=with urgency,clasp=with both hands,squeeze=applying pressure|She [clutched] the ticket to her chest.
touch lightly,touch gently|Light contact|brush=in passing,graze=barely touching,stroke=with a gentle movement,skim=along the surface|His sleeve [brushed] the wet paint.
pull hard,pull suddenly|Forceful pulling|yank=with a jerk,tug=in short pulls,haul=with sustained effort,wrench=with a twist|The wind [wrenched] the door open.
push hard,push roughly|Forceful pressure|shove=abruptly,thrust=forward,ram=with impact|I [shoved] the cupboard against the door.
write quickly,write down|Putting words on paper|jot=briefly,scribble=in a hurry,scrawl=untidily,record=to preserve it|Mae [scribbled] the address on her palm.
look into,carry out research,do research|Finding the facts|investigate=follow evidence,research=study a topic,explore=consider possibilities,examine=look closely|They [investigated] the missing pages.
find out,come to know|Learning something new|discover=unexpectedly,learn=come to know,ascertain=establish with certainty,uncover=reveal something hidden|I [discovered] a second name beneath the first.
take place,come about|An event happening|happen=ordinary,occur=formal,unfold=over time,arise=come into being|The argument [unfolded] in whispers.
come to an end,draw to a close|Reaching the end|end=neutral,finish=reach completion,conclude=formal,cease=stop completely|The concert [ended] in darkness.
get rid of,do away with|Removing something|remove=take away,discard=throw away,eliminate=remove completely,abolish=end a practice|She [discarded] the first draft.
put off,delay until later|Moving something to a later time|postpone=until a later date,defer=formal,delay=make late,reschedule=choose a new time|They [postponed] the wedding until spring.
`;

const intensifiers = `
tired,weary,sleepy|No energy left|exhausted=physically spent,drained=emotionally empty,weary=after a long effort,spent=at the end of your strength,worn out=conversational|By noon the search party was [exhausted].
happy,pleased,glad|Intense happiness|delighted=warm pleasure,thrilled=excited,elated=lifted by an event,overjoyed=almost overwhelmed,ecstatic=at the height of joy|He was [elated] until he saw the second letter.
sad,unhappy|Deep sadness|heartbroken=after a loss,devastated=overwhelmed,despondent=without hope,miserable=deeply unhappy,inconsolable=beyond comfort|For days after the move she was [inconsolable].
angry,mad,annoyed|Intense anger|furious=open anger,livid=visibly angry,incensed=provoked,seething=contained anger,outraged=over an injustice|He was still [seething] when the train pulled in.
afraid,scared,frightened|Intense fear|terrified=deeply afraid,petrified=frozen in place,horrified=fear mixed with shock,panic-stricken=losing control|I stood [petrified] at the mouth of the tunnel.
worried,anxious,nervous|Intense unease|agitated=unable to settle,distraught=overwhelmed with worry,frantic=driven to action,on edge=unable to relax|After the third unanswered call I was [frantic].
surprised,amazed|A shock or a wonder|astonished=filled with surprise,stunned=unable to react,astounded=beyond expectation,dumbfounded=lost for words|She looked [dumbfounded] when I handed back the keys.
confused,puzzled|Unable to make sense of it|bewildered=lost in confusion,baffled=unable to explain,perplexed=troubled by a puzzle,flummoxed=informal|The map left us more [bewildered] than before.
lonely,alone|A sense of isolation|isolated=cut off from others,forlorn=lonely and unhappy,desolate=bleak and empty|The house felt [desolate] without the dogs.
excited,eager|Eager anticipation|thrilled=with delight,euphoric=intensely happy,exhilarated=energised,impatient=unable to wait|We came back from the ice [exhilarated].
quiet|Nearly or completely silent|hushed=voices held low,silent=no sound at all,muted=softened,soundless=without a noise,still=without movement|The hall fell [silent] as the door opened.
loud,noisy|Overwhelming sound|deafening=almost too much to bear,thunderous=deep and rolling,ear-splitting=sharp and painful,booming=deep and resonant|A [thunderous] cheer rose from the stands.
bright|Intense light|dazzling=hard to look at,brilliant=strong clear light,blinding=overwhelming,radiant=glowing|The snow was [blinding] in the morning sun.
dark|Almost without light|pitch-black=no visible light,inky=deep black,lightless=without a source of light,murky=hard to see through|The corridor beyond was [pitch-black].
beautiful,pretty,attractive|Striking beauty|stunning=an immediate impact,exquisite=delicately beautiful,gorgeous=rich and striking,breathtaking=causing awe,radiant=glowing|She wore an [exquisite] silver brooch.
ugly|Unpleasant to look at|hideous=strong aversion,grotesque=strangely distorted,unsightly=unpleasant in appearance|An [unsightly] stain spread across the ceiling.
good,great|Exceptionally good|excellent=high quality,superb=exceptional skill,outstanding=among the best,exceptional=well above average,splendid=warm praise|The baker made a [superb] plum tart.
bad,poor|Very poor quality|terrible=plain and emphatic,dreadful=strong disapproval,appalling=shocking,abysmal=extremely poor|Visibility on the pass was [abysmal].
interesting|Holding attention|fascinating=absorbing,intriguing=inviting questions,compelling=hard to ignore,gripping=full of suspense|She found an [intriguing] footnote in the margin.
boring,dull|Lacking interest|tedious=slow to endure,monotonous=unchanging,mind-numbing=exhaustingly dull,dreary=bleak and dull|The [monotonous] hum made it hard to think.
important|Of great consequence|crucial=decides the outcome,vital=necessary,pivotal=a turning point,paramount=above everything else|One [crucial] detail was missing.
necessary|Impossible to do without|essential=absolutely needed,indispensable=impossible to replace,vital=needed for success|A steady hand was [essential].
big,large|Enormous in scale|enormous=great size,immense=great extent,huge=plain and direct,colossal=monumental,vast=spread over space|A [colossal] shadow crossed the dunes.
small,little|Tiny in scale|tiny=plain and direct,minuscule=extremely small,minute=hard to see,microscopic=almost invisible|A [minute] scratch caught the light.
long|An extended duration|lengthy=taking time,prolonged=drawn out,interminable=seemingly endless,protracted=continuing too long|An [interminable] silence followed.
short,brief|Little time passing|fleeting=quickly gone,momentary=lasting an instant,brief=short in duration,short-lived=ending soon|For a [fleeting] moment I believed him.
fast,quick|Great speed|rapid=in quick succession,swift=fast and smooth,breakneck=dangerously fast,lightning-fast=almost instantaneous|She made a [swift] recovery.
slow|Little speed|sluggish=lacking energy,glacial=almost imperceptible,laborious=with difficulty,leisurely=unhurried|Progress through the reeds was [glacial].
strong|Great strength|powerful=forceful,formidable=commanding respect,mighty=great power,potent=strong in effect|The tea had a [potent] smell of cloves.
weak|Little strength|feeble=lacking force,frail=physically delicate,powerless=unable to act|A [feeble] cry came through the wall.
old|Great age|ancient=from long ago,antique=an object of some age,elderly=an older person,age-old=long established|An [ancient] pear tree shaded the well.
new|Only just made|brand-new=unused,fresh=recent,novel=unfamiliar|The gate had a [brand-new] padlock.
hot,warm|Intense heat|scorching=burning heat,sweltering=oppressive warmth,blistering=harsh heat,boiling=extremely hot|The [sweltering] carriage smelled of oranges.
cold|Intense cold|freezing=everyday emphasis,frigid=extreme cold,icy=like ice,biting=sharp against the skin,bitter=harsh weather|A [biting] wind found the gap in my scarf.
wet|Saturated with water|soaked=wet through,drenched=thoroughly wet,sodden=heavy with water,waterlogged=holding too much water|The [sodden] letter tore in my hands.
dry|Lacking moisture|parched=dry with heat,arid=of land or climate,bone-dry=no moisture left|The ground was [parched] and split.
hungry|An urgent need for food|ravenous=intensely hungry,famished=very hungry,starving=extreme or informal|After the climb we were [ravenous].
thirsty|An urgent need for water|parched=with a dry mouth,dehydrated=short of fluids|By the bridge my throat was [parched].
dirty|Covered in dirt|filthy=extremely dirty,grimy=marked by ground-in dirt,muddy=covered in mud|His hands were [grimy] with soot.
clean|Without a mark|spotless=free of dirt,immaculate=perfectly neat,pristine=untouched|The kitchen was [spotless] by dawn.
rich,wealthy|Great wealth|affluent=well provided for,wealthy=having money,loaded=informal|An [affluent] family bought the orchard.
expensive|At a high price|costly=a high price,exorbitant=unreasonably high,prohibitive=too much to afford|The cost of the crossing was [prohibitive].
cheap|A low price|inexpensive=costs little,affordable=within reach,dirt-cheap=informal|The room was [inexpensive] and warm.
smart,clever,intelligent|A sharp mind|brilliant=exceptional ability,astute=good judgement,ingenious=inventive,perceptive=sees what others miss|It was an [ingenious] solution.
kind,nice|Considerate towards others|compassionate=sensitive to suffering,generous=ready to give,thoughtful=attentive to needs,gracious=courteous|The porter was [gracious] about the mistake.
mean,cruel|Treating someone badly|heartless=without sympathy,vicious=deliberately hurtful,brutal=harsh and cruel|It was a [heartless] thing to say.
brave|Facing real danger|courageous=despite fear,dauntless=not discouraged,fearless=without fear,valiant=showing courage|The rescue was a [valiant] effort.
careful|Great attention|meticulous=attentive to detail,cautious=aware of risk,painstaking=taking great care|She kept [meticulous] records.
hard,difficult|A demanding task|arduous=requiring effort,daunting=intimidating,gruelling=exhausting,challenging=testing ability|It was an [arduous] climb.
easy,simple|Little effort required|effortless=without strain,straightforward=uncomplicated,undemanding=requiring little effort|She made the crossing look [effortless].
strange,weird,odd|Far from ordinary|bizarre=very unusual,uncanny=uneasily familiar,peculiar=distinctly odd,outlandish=almost beyond belief|The likeness was [uncanny].
scary,frightening|Causing fear|terrifying=intensely frightening,horrifying=shocking,chilling=quietly disturbing,alarming=warning of danger|The letter ended with a [chilling] promise.
dangerous|Serious risk|perilous=great danger,hazardous=unsafe,treacherous=concealed danger,deadly=potentially fatal|The wet steps were [treacherous].
busy|A great deal happening|hectic=hurried,bustling=full of activity,frantic=under pressure|Outside the [bustling] market a cat slept.
crowded,full|No room left|packed=filled tightly,crammed=forced together,overflowing=more than full|The last bus was [packed].
clear,obvious|Impossible to miss|unmistakable=easy to recognise,plain=easy to see,glaring=obvious in a bad way,blatant=flagrantly obvious|The smell of smoke was [unmistakable].
`;

const expressions = `
p|a lot of,lots of,a large number of,a great many|A large quantity|many=countable things,numerous=more formal,plenty of=enough to spare,an abundance of=more than expected|There were [plenty of] seats by the fire.
n|a little bit,a small amount,a tiny amount|A small quantity|a trace=barely present,a hint=just detectable,a touch=a little,a fraction=a small part|There was [a hint] of mint in the tea.
r|a little bit,just a little,a tiny bit|To a small degree|slightly=small degree,somewhat=moderate degree,marginally=by a small amount|The second key was [slightly] longer.
r|all of a sudden,out of nowhere,without warning|An unexpected change|suddenly=no warning,abruptly=a sharp change,unexpectedly=a surprise|The road ended [abruptly].
r|at the same time,at the same moment|Things happening together|simultaneously=at once,together=as one,concurrently=overlapping in time|Both bells rang [simultaneously].
r|in the end,at long last,after a long time|After some time|eventually=after a delay,finally=at the last stage,at last=with relief|The river [finally] came into view.
r|from time to time,every now and then,once in a while|Now and then|occasionally=at intervals,sometimes=on some occasions,sporadically=irregularly|We still write [occasionally].
r|very quickly,really quickly,very fast,really fast|With great speed|swiftly=quick and smooth,rapidly=in quick succession,hastily=often without care,briskly=with purpose|The tide rose [rapidly].
r|very slowly,really slowly|Little by little|gradually=in stages,sluggishly=without energy,leisurely=unhurried,inch by inch=in tiny steps|The door opened [inch by inch].
r|very carefully,with great care|With particular care|meticulously=with attention to detail,gingerly=avoiding damage,cautiously=avoiding danger|He lifted the nest [gingerly].
r|right away,straight away,as soon as possible,without delay|Without waiting|immediately=at once,promptly=with little delay,instantly=no time passing|The light went out [instantly].
r|for a long time,for ages|An extended period|at length=in detail or for some time,for hours=a span of hours,endlessly=seemingly without end|He spoke [at length] about the expedition.
n|smell of rain,smell after rain,the smell of rain,smell of wet earth,scent of rain|The smell of rain on dry ground|petrichor=the earthy scent after rain,the scent of damp earth=plain and sensory,the smell of rain-soaked soil=emphasises the ground|The courtyard filled with [petrichor].
n|first light,break of day,early morning|The beginning of daylight|dawn=first daylight,daybreak=the start of day,sunrise=when the sun appears|At [daybreak] the tents were empty.
n|last light,end of the day,late evening|The fading of daylight|dusk=light giving way to darkness,twilight=between daylight and dark,nightfall=when darkness arrives,gloaming=literary|A fox came down the lane at [dusk].
n|heavy rain,pouring rain,rain falling hard|A burst of rain|downpour=heavy rain,deluge=overwhelming quantity,cloudburst=sudden and intense|The [downpour] drowned out the radio.
n|light rain,gentle rain,fine rain|A little rain|drizzle=fine drops,sprinkle=light and scattered,mist=fine drops in the air|A [drizzle] blurred the streetlights.
n|a feeling of sadness,deep sadness,feeling of sadness|A weight of sadness|sorrow=pain of loss,melancholy=quiet and lingering,grief=deep loss,despair=loss of hope|A familiar [melancholy] settled over her.
n|a feeling of fear,feeling of fear,sense of fear|A feeling of danger|dread=anticipating harm,terror=extreme fear,unease=low-level discomfort,alarm=a sudden warning|The knock filled me with [dread].
`;

const rows = text => text.trim().split('\n').map(line => line.split('|'));
const fixed = new Map();
const continuations = new Map();
const endings = new Set();

function add(index, key, value) {
  if (!index.has(key)) index.set(key, []);
  index.get(key).push(value);
}

function group(pos, meaning, choices, example) {
  const notes = Object.fromEntries(choices.split(',').map(pair => pair.split('=')));
  return {kind:'phrase', pos, meaning, example, notes, same:Object.keys(notes), related:[], opposite:[]};
}

for (const [pos, keys, ...rest] of rows(expressions)) {
  const sense = group(pos, ...rest);
  for (const key of keys.split(',')) add(fixed, key, sense);
}
for (const [keys, ...rest] of rows(intensifiers)) {
  const sense = group('a', ...rest);
  for (const key of keys.split(',')) {
    for (const modifier of ['very','really','extremely','incredibly','so']) {
      add(fixed, modifier+' '+key, sense);
    }
  }
}
for (const [keys, ...rest] of rows(actions)) {
  const sense = group('v', ...rest);
  for (const key of keys.split(',')) {
    const space = key.indexOf(' ');
    const ending = key.slice(space);
    add(fixed, key, sense);
    endings.add(ending);
    add(continuations, key.slice(0,space), {ending, sense});
  }
}

// Only the first verb changes in these hand-written patterns. Use this
// fallback for multiword choices here, never for arbitrary dictionary entries.
function conjugate(phrase, verbs, shape) {
  const [verb] = phrase.split(' ');
  const form = verbs[verb]?.[shape];
  return form && form + phrase.slice(verb.length);
}

export function phraseKey(key) {
  const spaced = key.replaceAll('-', ' ');
  const reversed = /^([a-z]+ly) ([a-z]+)$/.exec(spaced);
  if (reversed && endings.has(' '+reversed[1])) return reversed[2]+' '+reversed[1];
  return spaced;
}

export function needsVerbs(key) {
  return !fixed.has(key) && key.includes(' ') && endings.has(key.slice(key.indexOf(' ')));
}

export function phraseGroups(key, verbs) {
  const senses = (fixed.get(key) ?? []).map(s => ({...s, term:key}));
  if (senses.length || !verbs) return senses;
  const first = key.split(' ')[0];
  for (const [verb, patterns] of continuations) {
    const shape = ['past','pp','ing','s'].find(tag => verbs[verb]?.[tag] === first);
    if (!shape) continue;
    for (const {ending, sense} of patterns) {
      if (verbs[verb][shape]+ending !== key) continue;
      const notes = {};
      for (const [word, note] of Object.entries(sense.notes)) {
        const form = conjugate(word, verbs, shape);
        if (form) notes[form] = note;
      }
      if (Object.keys(notes).length) senses.push({...sense, term:key, shape, notes, same:Object.keys(notes)});
    }
  }
  return senses;
}

export function* phraseKeys(verbs) {
  yield* fixed.keys();
  if (!verbs) return;
  for (const [verb, patterns] of continuations) {
    for (const form of new Set(Object.values(verbs[verb] ?? {}))) {
      for (const {ending} of patterns) yield form+ending;
    }
  }
}

// Offer a few distinct intentions as paths from a single word.
export function phraseHints(word, root) {
  if (word.includes(' ')) return [];
  const choices = new Map();
  for (const {ending, sense} of continuations.get(root ?? word) ?? []) {
    if (!choices.has(sense)) choices.set(sense, word+ending);
  }
  if (fixed.has('very '+word)) choices.set(word,'very '+word);
  return [...choices.values()].slice(0,3);
}
