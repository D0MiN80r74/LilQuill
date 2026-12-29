// Original, deliberately small groups of near synonyms. Each line names one
// sense shared by its members. No links propagate between different lines.
const groups = `
a|Pleasant or enjoyable|nice,pleasant,enjoyable,delightful,lovely,agreeable
a|Kind in manner|nice,kind,considerate,friendly,thoughtful
a|Extremely good in informal speech|awesome,amazing,fantastic,brilliant,excellent,terrific
a|Inspiring awe|awesome,awe-inspiring,magnificent,overwhelming,majestic
a|Exceptionally clever|brilliant,gifted,intelligent,exceptional,ingenious
a|Outstanding in scale|great,large,considerable,substantial,enormous
a|Genuine or authentic|real,genuine,authentic,true,actual
a|Feeling pleased with an achievement|proud,satisfied,gratified,pleased
a|Feeling envious|jealous,envious,covetous,resentful
a|Financially secure|wealthy,rich,affluent,prosperous,well off
a|Short of money|poor,impoverished,broke,penniless
a|Receiving little attention|forgotten,neglected,overlooked,disregarded,ignored
a|Fashionable in informal speech|cool,stylish,hip,trendy
a|Pleasantly cold|cool,chilly,brisk,crisp
a|Feeling happy|happy,glad,pleased,delighted,joyful,cheerful,content,elated
a|Showing exuberant happiness|joyful,joyous,jubilant,gleeful,exultant,elated,ecstatic,overjoyed,thrilled
a|Cheerful by nature|cheerful,sunny,bright,upbeat,merry,jovial,buoyant,light-hearted
a|Lucky in the circumstances|fortunate,lucky,happy,favoured,blessed
a|Satisfied with things as they are|content,satisfied,contented,fulfilled,at ease
a*|Feeling low|sad,unhappy,sorrowful,downcast,gloomy,blue,dejected,melancholy
a|Filled with deep sadness|sad,heartbroken,bereft,desolate,grief-stricken,inconsolable,broken-hearted
a|Tinged with longing|wistful,pensive,yearning,longing,nostalgic
a|Quietly sad|melancholy,sad,wistful,mournful,melancholic,sombre,somber
a|Bringing tears or sympathy|moving,poignant,touching,affecting,heart-rending,powerful
a|Feeling cut off from others|lonely,isolated,forlorn,alone,friendless,lonesome
a|Without company|alone,solitary,lone,unaccompanied
a|Angry or cross|angry,annoyed,irritated,cross,mad,irate,exasperated
a|Very angry|angry,furious,enraged,incensed,livid,irate,seething,outraged
a|Angry at an injustice|indignant,outraged,resentful,aggrieved,affronted
a|Feeling afraid|afraid,scared,frightened,fearful,alarmed,terrified
a|In intense fear|terrified,scared,petrified,horrified,panic-stricken
a|Worried about what might happen|anxious,worried,uneasy,nervous,apprehensive,tense,concerned,on edge
a|Unwilling to take a risk|wary,cautious,careful,guarded,circumspect
a|Facing danger willingly|brave,courageous,bold,fearless,daring,dauntless,valiant,intrepid
a|Unsure what to do|hesitant,uncertain,unsure,tentative,indecisive,doubtful
a|Unable to make sense of something|confused,puzzled,perplexed,baffled,bewildered,mystified
a|Taken by surprise|surprised,startled,astonished,amazed,stunned,astounded,taken aback
a|Full of eager anticipation|excited,eager,enthusiastic,keen,thrilled,anticipatory
a|Too tired to carry on|tired,weary,exhausted,drained,fatigued,spent,worn out
a|Ready for sleep|tired,sleepy,drowsy,heavy-eyed,groggy
a|Repeated too often|tired,overused,stale,hackneyed,trite,banal,threadbare
a|Having no constraints|free,unrestricted,unconstrained,unfettered,unbound
a|Available at no cost|free,complimentary,gratis,free of charge
a|Fed up with something|tired,weary,sick,bored,fed up
a|Calm in manner|calm,composed,collected,unruffled,serene,poised,at ease
a|Free from disturbance|peaceful,quiet,tranquil,calm,still,serene,placid
a|Making little sound|quiet,hushed,soft,muted,low,faint,subdued
a|Making no sound|silent,quiet,soundless,noiseless,still
a|Speaking very little|quiet,reserved,taciturn,reticent,uncommunicative
a|Full of sound|loud,noisy,boisterous,raucous,clamorous,rowdy
a|Loud and carrying|loud,resounding,booming,thunderous,deafening
a|Challenging to hear or see|faint,dim,indistinct,weak,barely perceptible
a|Pleasing to the eye|beautiful,pretty,lovely,attractive,gorgeous,good-looking,stunning
a|Exceptionally beautiful|beautiful,gorgeous,stunning,exquisite,breathtaking,magnificent,dazzling,radiant
a|Moving with ease and beauty|graceful,elegant,fluid,lithe,poised
a|Pleasing and inviting|charming,lovely,appealing,delightful,attractive,enchanting
a|Unpleasant to look at|ugly,unattractive,unsightly,hideous,grotesque
a|Causing disgust|disgusting,repulsive,revolting,repugnant,loathsome,nauseating
a|Strikingly good|excellent,great,good,superb,exceptional,outstanding,first-rate,terrific
a|Arousing wonder|amazing,astonishing,astounding,marvellous,marvelous,incredible,extraordinary,wonderful
a|Having great skill|good,skilled,proficient,capable,adept,accomplished
a|Morally good|good,virtuous,honourable,honorable,upright,decent,principled
a|Treating others well|kind,considerate,thoughtful,caring,generous,compassionate,good-hearted
a|Comfortably heated|warm,cosy,cozy,snug,toasty
a|Showing affection|warm,loving,affectionate,tender,fond,devoted
a|Friendly in manner|warm,friendly,welcoming,cordial,genial,amiable
a|Occurring without warning|sudden,abrupt,unexpected,unforeseen,unanticipated
a|In need of food|hungry,peckish,famished,starving,ravenous
a|Low in temperature|cold,chilly,cool,icy,frigid,freezing
a|Showing little feeling|cold,distant,aloof,detached,unfeeling,impersonal
a|Causing needless pain|cruel,heartless,brutal,merciless,ruthless,callous
a|Of poor quality|bad,poor,inferior,substandard,shoddy,second-rate
a|Extremely unpleasant|bad,awful,terrible,dreadful,horrible,appalling,atrocious
a|Causing harm|bad,harmful,damaging,detrimental,destructive
a|Morally wrong|bad,evil,wicked,immoral,wrong,corrupt
a|Amusing|funny,amusing,humorous,comical,entertaining,hilarious
a|Out of the ordinary|strange,odd,unusual,peculiar,curious,weird,bizarre,funny
a|Hard to explain|mysterious,puzzling,enigmatic,cryptic,inexplicable,perplexing
a|Giving an uneasy feeling|eerie,uncanny,creepy,unnerving,unsettling,spooky
a|Hinting at danger|ominous,threatening,sinister,menacing,foreboding
a|Holding the attention|interesting,engaging,absorbing,intriguing,compelling,fascinating
a|Failing to hold interest|boring,dull,tedious,uninteresting,monotonous,tiresome
a|Quick to understand|smart,clever,intelligent,bright,sharp,quick-witted,astute
a|Showing poor judgement|foolish,silly,unwise,stupid,ill-advised
a|Determined to continue|determined,resolute,steadfast,persistent,tenacious,unwavering
a|Having physical power|strong,powerful,muscular,sturdy,brawny
a|Easily broken|fragile,delicate,brittle,frail,breakable
a|Having little strength|weak,feeble,frail,puny,powerless
a|Important to the outcome|important,significant,crucial,vital,essential,key,critical
a|Unusually large|big,large,huge,enormous,massive,immense,gigantic,vast
a|Very small|small,little,tiny,minute,minuscule,miniature,diminutive
a|Of little importance|small,minor,slight,trivial,insignificant,negligible
a|Moving at speed|fast,quick,swift,rapid,speedy,fleet
a|Lasting little time|quick,brief,short,fleeting,momentary,short-lived
a|Passing away quickly|ephemeral,transient,fleeting,evanescent,temporary,short-lived
a|Moving slowly|slow,sluggish,unhurried,leisurely,plodding
a|Requiring effort|hard,difficult,demanding,challenging,tough,arduous
a|Requiring little effort|easy,simple,straightforward,effortless,undemanding
a|From long ago|old,ancient,age-old,timeworn,antique
a|Having lived a long time|old,elderly,aged,ageing,aging
a|Recently made or discovered|new,fresh,novel,recent,brand-new
a|Giving off light|bright,brilliant,radiant,luminous,glowing,shining,dazzling
a|With little light|dark,dim,gloomy,shadowy,dusky,murky
a|Without light|dark,black,pitch-dark,pitch-black,lightless
a|Light in colour|light,pale,faint,soft,delicate
a|Not heavy|light,lightweight,feathery
a*|High in temperature|hot,sweltering,scorching,blazing,boiling
a|Harsh or uneven to the touch|rough,coarse,abrasive,gritty,scratchy
a|Pleasantly soft to the touch|soft,velvety,silky,downy,plush
a|Hard to see through|hazy,misty,foggy,murky,cloudy
a|No longer present|gone,absent,missing,vanished
a|Shut off from view|hidden,concealed,obscured,unseen,veiled
a|Within the bounds of possibility|possible,conceivable,plausible,feasible
a|Free of doubt|sure,certain,confident,convinced,positive
a|Not feeling well|ill,sick,unwell,ailing,poorly
a|Without life|dead,lifeless,deceased,departed
a|Containing nothing|empty,vacant,bare,unoccupied
a|Filled with people|crowded,packed,busy,bustling,teeming
a|So full that no more will fit|full,packed,crammed,brimming,overflowing
a|Tasting good|delicious,tasty,flavourful,flavorful,delectable,mouth-watering
a|Hard to find or see|rare,uncommon,scarce,unusual,infrequent
v*|Make music with the voice|sing,croon,chant,warble,hum
v*|Move in water|swim,paddle,float,glide
v|Run at an easy pace|jog,trot,lope
v|Walk with a firm tread|stride,march,strut,step
v|Move at speed|sprint,dash,bolt,race
v|Make use of|use,employ,apply,utilise,utilize
v|Buy something|buy,purchase,acquire,obtain
v|Carry something away|take,remove,collect,carry off
v|Become different in state|become,grow,turn,get
v|Pass from one state to another|turn,change,transform,become
v|Speak words aloud|say,speak,utter,voice,articulate
v|Make a statement|say,state,declare,announce,remark,assert
v*|Speak very softly|whisper,murmur,mutter,breathe,mumble
v|Speak indistinctly|mumble,mutter,murmur,grumble
v|Speak loudly|shout,yell,call,exclaim,bellow,roar
v*|Speak sharply|snap,bark,snarl,hiss,retort
v|Speak in answer|answer,reply,respond,retort,return
v|Seek an answer|ask,enquire,inquire,question,query
v|Ask urgently|beg,plead,implore,beseech,entreat
v|Make something clear|explain,clarify,illustrate,elaborate,expound
v|Tell someone about something|tell,inform,advise,notify,alert
v|Tell a story|tell,recount,relate,narrate,describe
v|Talk together|talk,chat,converse,speak,discuss
v|Concede a point|admit,acknowledge,concede,confess,allow
v|Give a warning|warn,caution,alert,advise
v|Express discontent|complain,grumble,moan,gripe,protest
v|Disagree aloud|argue,quarrel,bicker,squabble,clash
v|Shed tears|cry,weep,sob,bawl,blubber
v|Call out loudly|cry,shout,yell,exclaim
v|Make a sound of distress|cry,wail,whimper,whine,moan,keen
v|Let out a piercing cry|scream,shriek,screech,yell,squeal
v*|Laugh aloud|laugh,chuckle,giggle,chortle,guffaw,snicker
v|Laugh quietly|giggle,chuckle,snicker,titter
v|Laugh heartily|guffaw,chortle,roar
v|Smile broadly|smile,grin,beam
v*|Direct the eyes|look,glance,peek,peer,gaze,stare
v|Look briefly|glance,peek,peep,glimpse
v|Look fixedly|stare,gaze,peer,gape,glare
v|Look angrily|glare,glower,scowl,frown
v*|Notice with the eyes|see,notice,spot,glimpse,spy,observe
v|Watch with care|watch,study,observe,examine,scrutinise,scrutinize
v|Direct attention to a sound|listen,heed,pay attention
v|Become aware of|notice,detect,perceive,sense,register,recognise,recognize
v*|Move on foot|walk,stroll,stride,amble,trudge,march,wander
v|Walk at ease|stroll,amble,saunter,wander,meander,walk
v|Walk with effort|trudge,plod,slog,stomp,traipse
v|Move quietly|creep,sneak,tiptoe,steal,slip
v*|Move quickly on foot|run,sprint,dash,race,bolt,jog,scamper
v|Go in a hurry|hurry,rush,race,dash,hasten,speed
v|Get away from danger|escape,flee,run away,bolt,evade
v*|Move from one place to another|go,move,travel,proceed,head
v|Go away|leave,depart,go,exit,withdraw
v|Come into view|appear,emerge,materialise,materialize,surface
v|Cease to be visible|disappear,vanish,fade,recede,dissolve
v|Come nearer|approach,near,advance,draw near
v|Fall suddenly|fall,drop,tumble,plunge,plummet
v|Leave the ground|jump,leap,hop,spring,bound
v|Move unsteadily|stumble,stagger,lurch,wobble,sway
v|Shake involuntarily|shake,tremble,shiver,quiver,shudder
v|Take hold of|grab,grasp,seize,clutch,snatch,catch
v|Keep in the hands|hold,grip,clutch,grasp,clasp
v|Touch lightly|touch,brush,graze,skim,stroke
v|Draw towards oneself|pull,draw,tug,drag,haul
v|Apply pressure|push,press,shove,thrust
v|Strike a blow|hit,strike,smack,slam,punch
v|Break into pieces|break,shatter,smash,fracture,splinter
v|Give off light|shine,glow,gleam,glitter,sparkle,glimmer,shimmer
v|Shine briefly|flash,glint,flicker,gleam
v*|Think something over|think,ponder,consider,reflect,contemplate,deliberate,muse
v|Hold an opinion|think,believe,suppose,reckon,feel
v|Form a picture in the mind|imagine,picture,envision,visualise,visualize
v|Bring back to mind|remember,recall,recollect,think back
v|Grasp an idea|understand,grasp,comprehend,see,fathom
v|Come to understand|realise,realize,recognise,recognize,discover,learn
v|Feel a desire for|want,desire,crave,long for,yearn for,wish for
v|Need something|need,require,want
v|Have strong affection for|love,adore,cherish,treasure
v|Dislike intensely|hate,loathe,detest,despise,abhor
v|Feel afraid of|fear,dread,be afraid of
v|Experience an emotion|feel,experience,sense,undergo
v|Put into words|write,compose,draft,pen
v*|Write by hand|write,scrawl,scribble,jot,inscribe
v|Make changes to a text|edit,revise,rework,polish,redraft,rewrite
v|Make something new|create,make,produce,craft,build,form
v|Cause to be seen|show,reveal,display,expose,unveil
v|Keep out of sight|hide,conceal,mask,cover,disguise
v|Appear to be|seem,appear,look,sound
v|Begin to happen|begin,start,commence,arise
v|Carry on|continue,persist,proceed,carry on,keep going
v|Come to a halt|stop,halt,cease,pause,break off
v|Bring to an end|finish,end,complete,conclude,wrap up
v|Become different|change,alter,shift,transform,evolve
v|Make better|improve,enhance,refine,strengthen,polish
v|Make an attempt|try,attempt,endeavour,endeavor,strive
v|Give assistance|help,assist,aid,support
v|Look for something|search,seek,look for,hunt for
v|Come across something|find,discover,locate,uncover,come upon
v|Get control of a situation|manage,handle,run,direct,oversee
v|Stop trying|give up,quit,abandon,stop,throw in the towel
v|Make a decision|decide,choose,determine,resolve,make a decision,make up one's mind
n|The boundary of a river|bank,riverbank,shore,water's edge
n|A danger or difficulty|problem,difficulty,trouble,obstacle,challenge
n|Possibility of harm|danger,peril,risk,hazard,threat
n|A road in a town|street,road,lane,avenue,thoroughfare
n|The place of entry|door,doorway,entrance,entryway,threshold
n|The centre of something|heart,core,centre,center,middle
n|A male parent|father,dad,papa,daddy
n|A female parent|mother,mum,mom,mama
n|A hope for the future|dream,aspiration,ambition,goal,wish
n|A length of time|time,period,interval,stretch,span
n|A tune to sing|song,tune,melody,air
n|Money available to spend|money,cash,funds,finances
n|A person’s thoughts|mind,thoughts,thinking,consciousness
n|A human being|person,individual,human being,someone
n|A small child|child,kid,youngster,little one
n|A companion|friend,companion,pal,mate,buddy
n|A state of feeling|emotion,feeling,sentiment
n|A living space|room,chamber,quarters
n|A shape in dim light|shadow,silhouette,outline,shape
n|A brief pause|pause,break,interval,interruption
n|A difficult task|challenge,test,trial,ordeal
n|A way to do something|way,method,approach,means,technique
n|A feeling of happiness|happiness,joy,delight,pleasure,gladness,elation
n|Deep sadness|sadness,sorrow,grief,heartache,anguish,misery
n|A lingering sadness|melancholy,gloom,sadness,despondency,dejection
n|A strong feeling of fear|fear,terror,dread,fright,alarm,horror
n|A feeling of unease|anxiety,worry,unease,apprehension,concern,nervousness
n|Strong anger|anger,rage,fury,wrath,outrage
n|Deep affection|love,affection,tenderness,devotion,adoration
n|A strong wish|desire,longing,yearning,craving,hunger
n|Longing for the past|nostalgia,wistfulness,longing
n|An uneasy absence of company|loneliness,isolation,alienation
n|Lack of sound|silence,quiet,hush,stillness
n|A low continuous sound|murmur,hum,buzz,drone
n|A sudden loud sound|bang,crash,boom,blast,clap
n|A soft voice|whisper,murmur,undertone
n|A loud call|cry,shout,yell,exclamation
n|A sustained look|look,gaze,stare
n*|A brief look|look,glance,glimpse,peek
n*|The way a face looks|expression,look,countenance
n*|A short stretch of time|moment,instant,second,heartbeat
n|The end of the day|dusk,twilight,nightfall,evening,sundown
n|The beginning of the day|dawn,daybreak,sunrise,first light
n|An absence of light|darkness,gloom,blackness,dark,shadow
n|A faint light|glow,gleam,glimmer,shimmer
n|A large wooded area|forest,woodland,woods
n|Moving air|wind,breeze,gust,draught,draft
n|An account of events|story,tale,narrative,account,yarn
n|A person who writes|writer,author,novelist,storyteller
n|A place to live|home,house,dwelling,residence,abode
n|An idea in the mind|thought,idea,notion,concept
n|An answer to a question|answer,reply,response
n|An unexpected piece of good luck|serendipity,fluke,lucky break,happy accident
n|A kind or category|kind,type,sort,variety,class
r|With little noise|quietly,softly,silently,noiselessly
r*|With little force|softly,gently,lightly,delicately,tenderly
r|At speed|quickly,fast,rapidly,swiftly,speedily,briskly
r|At an easy pace|slowly,gradually,leisurely,unhurriedly
r|Without warning|suddenly,abruptly,unexpectedly,all at once,all of a sudden
r|Without delay|immediately,instantly,promptly,straightaway,at once
r|With great care|carefully,cautiously,gingerly,deliberately
r|With difficulty|barely,hardly,scarcely,only just
r|To a great degree|very,extremely,really,highly,exceptionally,incredibly
r|To some degree|quite,fairly,rather,somewhat,pretty,moderately
r|In reality|really,actually,truly,genuinely,indeed
r|No more than|just,only,merely,simply
r|With longing|wistfully,longingly,yearningly
r|In an angry way|angrily,furiously,irately,crossly,indignantly
r|With sadness|sadly,mournfully,sorrowfully,unhappily
r|With happiness|happily,joyfully,cheerfully,gladly,merrily
r|In a nervous way|nervously,anxiously,uneasily,apprehensively
r|In the end|finally,eventually,ultimately,at last
a|Of a higher standard|better,superior,finer,improved,preferable
a|Of a lower standard|worse,inferior,poorer,substandard
a|Having a gentle nature|gentle,mild,tender,kind,soft-hearted
a|Free from doubt or confusion|clear,obvious,evident,apparent,plain,unmistakable
a|Easy to see through|clear,transparent,crystal clear
a|Highly visible in colour|bright,vivid,vibrant,brilliant,bold,intense
a|Deep or vivid red|red,scarlet,crimson,vermilion,ruby
a*|Pale or deep blue|blue,azure,cerulean,cobalt,sky-blue
a|Resembling snow in colour|white,snowy,milky,ivory,pearly
a|Very dark in colour|black,ebony,inky,jet-black,pitch-black
a|Between black and white|grey,gray,ashy,silvery,slate-grey
a|Smooth and even in sound|smooth,mellow,soft,velvety,silky
a|Harsh or rough in sound|rough,hoarse,raspy,gravelly,husky
a|Having a pleasant scent|fragrant,aromatic,perfumed,sweet-smelling,scented
a|Having a bad smell|smelly,foul,stinking,fetid,putrid
a|Surrounded by warm comfort|cosy,cozy,snug,comfortable,homely
a|Covered in moisture|wet,damp,moist,dewy,sodden
a|Having very little moisture|dry,arid,parched,bone-dry
a|Rich in growing things|lush,green,verdant,leafy,flourishing
a|Without hope or cheer|bleak,grim,gloomy,dismal,desolate,dreary
a|Feeling at ease|comfortable,relaxed,calm,at ease,content
a|Angry after unfair treatment|resentful,bitter,aggrieved,indignant
a|Hard to believe|unbelievable,incredible,implausible,unlikely,improbable
a|Having a dreamlike quality|dreamlike,ethereal,otherworldly,unearthly,surreal
a|Known from experience|familiar,recognisable,recognizable,well-known
a|Very unusual or unlike others|unique,distinctive,singular,exceptional,unusual
a|Hard to put into words|indescribable,inexpressible,ineffable,unspeakable
a|Feeling self-conscious|embarrassed,awkward,ashamed,abashed,flustered
a|Hard to satisfy|demanding,exacting,particular,fussy,finicky
a|Deeply unpleasant in flavour|bitter,acrid,harsh,sharp
a|Having a high price|expensive,costly,pricey,dear
a|Difficult to make out|vague,indistinct,unclear,hazy,blurred
a|Typical of everyday life|ordinary,normal,common,everyday,routine,usual
a|With little decoration|plain,simple,unadorned,bare,modest
v|Change direction|turn,veer,swing,pivot,swerve
v|Get to one's feet|stand,rise,stand up,get up
v|Move upwards|rise,ascend,climb,soar,mount
v|Move downwards|descend,drop,sink,fall,dip
v|Move through the air|fly,soar,glide,sail
v|Bring air in|inhale,breathe in,draw breath
v|Push air out|exhale,breathe out,sigh
v|Breathe with difficulty|gasp,pant,wheeze,heave
v|Make a sudden sound|bang,crash,slam,clatter
v*|Take a seat|sit,sit down,settle,perch
v|Remain in place|stay,remain,wait,linger
v|Remain out of sight|hide,lurk,crouch,lie low
v|Come to a place|arrive,come,appear,turn up
v|Go back|return,go back,come back,revisit
v|Move towards a destination|travel,journey,go,make one's way
v|Get something|receive,get,obtain,acquire,gain
v|Hand something over|give,offer,hand,pass,provide
v*|Put in a position|put,place,set,lay,position
v|Search for an explanation|wonder,ponder,question,ask oneself
v|Carry out a task|do,perform,undertake,execute,carry out
v|Devote effort to a task|work,labour,labor,toil,strive
v|Do what is expected|work,function,operate,perform
v|Hold someone close|hug,embrace,clasp,hold,cuddle
v|Cause physical pain|hurt,injure,wound,harm
v|Make plans for|plan,arrange,organise,organize,prepare
v|Find out about a subject|research,investigate,study,explore,examine
v|Learn something new|learn,discover,find out,ascertain
v|Get larger|grow,expand,increase,enlarge,swell
v|Take a short rest|rest,relax,pause,take a break
v|Fall asleep|doze off,fall asleep,drift off,nod off
v|Be asleep|sleep,slumber,doze,nap
v*|Move to music|dance,sway,twirl,spin,waltz,skip
v*|Move lightly like a flame|dance,flicker,flutter,leap,play
v|Move gently from side to side|sway,rock,swing
v*|Lower oneself to the knees|kneel,kneel down,get down on one's knees,genuflect
v*|Pull away instinctively|flinch,recoil,wince,shrink back,draw back
v*|Pause in uncertainty|hesitate,waver,falter,hang back,pause
v*|Speak in broken bursts|stammer,stutter,falter,stumble
v*|Speak with an edge of anger|snarl,growl,snap,hiss
v*|Make a low sound of pain or dismay|groan,moan,whimper
v*|Show colour in the face|blush,flush,redden,turn red
v|Feel a persistent longing|ache,yearn,long,pine
v*|Feel a physical ache|ache,hurt,throb,smart
v*|Give off heat or flame|burn,blaze,smoulder,smolder,flame
v*|Burn more brightly|flare,blaze up,flame up,flare up
v*|Pass in a broad movement|sweep,glide,surge,sail
v*|Move in drops|drip,trickle,dribble,drop
v*|Spill over an edge|spill,overflow,slosh,splash,pour
v*|Move a hand across a surface|rub,stroke,polish,scrub,buff
v*|Pay attention to a sound|listen,listen out,prick up one's ears,lend an ear
v*|Eat or drink a little|taste,sample,try,sip,nibble
v*|Make a sudden movement|jerk,twitch,jolt,lurch
v*|Move through the air|fly,soar,glide,flit,swoop
v*|Make a quiet continuous sound|hum,buzz,drone,murmur
v*|Close with force|slam,bang,slam shut,bang shut
v|Hold still for an instant|freeze,stop short,stand still
v|Give a quick flash of light|glint,flash,sparkle
n*|The sky above|sky,heavens,firmament,vault of heaven
n*|A faint sound|whisper,murmur,rustle,susurration
n|A short silence in conversation|pause,lull,break
n*|An outline against the light|silhouette,outline,profile,shadow
n|A fleeting instant|moment,instant,heartbeat,split second
n*|A sudden sharp sound|crack,snap,report,pop
p|A generous quantity|plenty of,an abundance of,lots of,a lot of
n|A barely noticeable amount|a trace,a hint,a touch,a tiny amount
n*|A small part of the whole|a fraction,a small amount,a little bit
n|The earthy smell of rain on dry ground|petrichor,the scent of damp earth,the smell of rain-soaked soil
r|By small degrees|inch by inch,bit by bit,little by little,gradually
r*|For many hours|for hours,for a long time,for ages
a|Extremely loud|ear-splitting,deafening,thunderous
v*|Change the time of an event|reschedule,rearrange,move
n|A shade of colour|colour,color,hue,tint,shade,tone
n*|The sound of a voice|voice,tone,timbre,inflection
n*|A sound in the surroundings|sound,noise,note,tone
n|A scent in the air|smell,scent,odour,odor,aroma
n|The feeling of a place|atmosphere,mood,ambience,ambiance,air
n|The dark hours|night,nighttime,night-time,darkness
n|Rain falling heavily|rain,downpour,deluge,rainstorm
n|Light rain|rain,drizzle,sprinkle,shower
n|An expanse of salt water|sea,ocean,open sea
n|A physical book|book,volume,tome
n|A main character|protagonist,lead,main character,central character
n|An imagined place or time|setting,backdrop,scene
n|A feeling that something is wrong|unease,disquiet,misgiving,dread,foreboding
n|A thought from the past|memory,recollection,remembrance
n|An unforeseen event|surprise,shock,twist,unexpected turn
n|A sense of amazement|wonder,awe,amazement,astonishment,marvel
n|A cause of suffering|pain,hurt,distress,anguish,agony
n|Something kept hidden|secret,mystery,confidence
n*|A small movement of the face|smile,grin,smirk,beam
n|A feeling of calm|peace,serenity,tranquillity,tranquility,calm,stillness
n|Willingness to face danger|courage,bravery,valour,valor,boldness
n|An area on the surface|space,area,expanse,stretch
r|With determination|firmly,resolutely,steadfastly,decisively
r|With great force|strongly,forcefully,powerfully,violently
r|In a loud voice|loudly,noisily,boisterously,at the top of one's voice
r|On many occasions|often,frequently,regularly,repeatedly
r|On some occasions|sometimes,occasionally,now and then,at times
r|Almost all the time|usually,normally,generally,typically
r|With no exception|always,invariably,without fail,every time
r|Almost|nearly,almost,practically,virtually
r|Perhaps|maybe,perhaps,possibly,conceivably
r|At the next moment|then,next,afterwards,subsequently
r|Completely|completely,entirely,totally,utterly,wholly
r*|In a beautiful way|beautifully,wonderfully,exquisitely,elegantly,gracefully
`;

export const families = new Map();
for (const line of groups.trim().split('\n')) {
  const [tag, meaning, list] = line.split('|');
  const members = list.split(',');
  // A broader movement or perception verb can suggest a narrower one.
  // A glance and a stare both describe looking but are poor substitutes.
  for (const word of tag.endsWith('*') ? members.slice(0,1) : members) {
    if (!families.has(word)) families.set(word, []);
    families.get(word).push([tag[0], meaning, members.filter(w => w !== word), word === members[0]]);
  }
}
