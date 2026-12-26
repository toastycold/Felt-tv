// Blank Slate cue cards. "_" is where the word goes. Each has common answers (most common first)
// that robots pick from.
const RAW = `
_ cake|cup birthday cheese pan carrot wedding pound sponge
_ ball|basket foot base snow soft bowling eye meat
fire _|place truck man works fly wood alarm drill
_ house|green dog farm tree light ware club hen
sun _|flower shine glasses burn set rise screen day
_ fish|gold cat sword star jelly cray shell sun
rain _|bow coat drop storm forest fall water boots
_ man|snow spider super fire bat mail police iron
cup _|board cake holder sleeve
_ board|key skate surf card black dash snow chalk
butter _|fly milk cup scotch knife nut cream finger
_ light|flash sun day moon street spot head traffic
home _|work run made sick town school land body
_ ring|ear wedding key boxing nose onion engagement tree
moon _|light walk shine pie beam lit cake
_ cream|ice sour whipped sun shaving cold face
pop _|corn star music sicle tart quiz up
_ cake|pan short cheese cup coffee crab fruit lava
air _|plane port line bag craft head mail conditioner
_ paper|news toilet wall sand tissue wax term rice
hot _|dog sauce tub chocolate cake pot sun air
_ bear|teddy polar gummy grizzly black brown care panda
door _|bell knob mat way stop step man frame
_ tree|christmas apple family palm oak pine shoe gum
foot _|ball print step note path stool hill locker
_ book|note face cook text hand year story scrap
water _|fall melon bottle park slide proof color gun
_ bag|sleeping hand paper tea back trash bean duffel
head _|ache phones band light quarters line master rest
_ shoe|horse snow tennis running dress gym brake
night _|mare light club fall time gown owl shift
_ car|race police sports cable side box toy street
book _|shelf mark worm store case end club keeper
_ pie|apple pumpkin cherry pecan pot mud key
cheese _|burger cake cloth grater stick puff ball steak
_ time|bed lunch dinner half play over day show
honey _|moon bee comb dew suckle bun mustard
_ tooth|sweet wisdom baby blue saw eye tusk
star _|fish light dust bucks wars fruit gazer ship
_ cat|wild cool kit copy bob fat tom
pan _|cake handle demic try
_ party|birthday tea pool dinner block house search surprise
milk _|shake man way bottle chocolate maid
_ dog|hot corn sheep lap guard top under watch
snow _|man ball flake board storm fall boarding angel
_ cone|ice cream waffle traffic snow pine sugar
egg _|plant shell roll nog salad head white
_ house|tree play fun opera ware white haunted court
ice _|cream cube berg skate land box age pack
_ bread|corn ginger short banana french rye white garlic
back _|pack yard bone fire ground pain door stage
_ chair|arm high rocking wheel lawn deck folding beach
pea _|nut cock pod soup shooter coat brain
_ stick|chop lip drum yard broom fish joy match
sand _|box wich castle paper bar dollar storm man
_ ship|space battle friend war relation pirate rocket cruise
jelly _|fish bean roll belly donut jar
_ bowl|super salad fish toilet soup cereal punch sugar
tooth _|brush paste pick fairy ache less
_ boat|row sail speed life house steam tug banana
bed _|room time bug sheet rock side spread frame
_ wood|holly drift fire hard ply dog red sandal
paper _|clip weight towel work back plate airplane boy
_ bug|lady bed love lightning stink june litter fire
turtle _|neck shell dove soup ninja speed
_ fly|butter dragon fire house horse fruit
cow _|boy girl bell hide poke pie
_ hat|top cowboy hard party sun witch straw bucket
check _|mate book list point out up mark ers
_ nut|pea dough coco wal chest hazel pine butter
gold _|fish mine en medal rush smith finger
_ shop|work coffee barber pawn sweat gift photo body
cotton _|candy ball wood tail swab mouth
_ pants|sweat yoga cargo smarty fancy hot under ski
dish _|washer water cloth rag soap towel
_ party|after slumber pizza costume toga keg bachelor garden
hand _|shake bag writing cuffs book stand made gun
_ jam|traffic strawberry pajama toe log space grape
mail _|box man order bag carrier room truck
_ room|bath bed living class dining ball chat board
sweet _|heart potato tooth corn pea tea bread
_ boy|cow paper tom play bus pretty birthday toy
pine _|apple cone tree needle nut wood
_ show|talk game road light side horse fashion slide
mouse _|trap pad hole click cursor
_ cookie|fortune chocolate chip sugar oatmeal girl scout
key _|board chain hole stone note card pad
_ juice|orange apple grape lemon tomato prune cranberry
spring _|break time board roll training water field
_ pool|swimming car kiddie dead gene whirl tide
fish _|bowl net tank stick hook bone food
_ cream|ice whipped sour shaving face hand
snap _|shot chat dragon per back
_ storm|snow thunder brain rain sand dust ice
lip _|stick gloss balm service sync read
_ glasses|sun eye wine reading safety shot
apple _|pie sauce juice seed tree core cider
_ soup|chicken tomato pea noodle onion vegetable alphabet
camp _|fire ground site out counselor bell
_ line|finish punch dead head time story clothes life
bubble _|gum bath wrap tea wand
_ bell|door cow jingle taco church dumb blue
car _|pet pool wash seat port toon key
_ stone|key mile birth corner kidney head stepping cobble
blue _|berry bird jay print grass tooth whale
_ cheese|cream swiss blue goat cottage string mac cheddar
lady _|bug finger like bird killer
_ pie|sweetie humble mince custard chicken shepherd
dragon _|fly fruit fire slayer boat
_ queen|drama beauty prom dairy ice snow homecoming
pillow _|case fight talk top
_ machine|time slot washing vending sewing gumball coffee
`;
const seen = new Set();
export const CARDS = RAW.trim().split('\n').map((l) => { const [p, a] = l.split('|'); return { p: p.trim(), a: [...new Set(a.trim().split(/\s+/))] }; }).filter((c) => !seen.has(c.p) && seen.add(c.p));
