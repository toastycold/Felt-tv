// Felt's own Babble On cards: a string of real words that, said out loud fast, sounds like a common phrase.
// Each line: hint | what's on the card | the answer.
const raw = `
Food | Eyes Scream Cone | Ice cream cone
Food | Pee Nut Butt Her | Peanut butter
Saying | Peas Off Cake | Piece of cake
Saying | Brake Ale Egg | Break a leg
Saying | Won Sup On A Thyme | Once upon a time
Saying | Hun Durr The Wet Her | Under the weather
Saying | Rain Ink Cats Sand Dogs | Raining cats and dogs
Food | Hot Crows Buns | Hot cross buns
Saying | Spill Thub Bee Ins | Spill the beans
Food | Mash Tip Oh Tay Toes | Mashed potatoes
Food | Bub Bull Gum | Bubble gum
Food | Jell Lee Beans | Jelly beans
Food | Grill Dutch Ease | Grilled cheese
Food | Chalk Lit Chip Cook Key | Chocolate chip cookie
Food | Fren Chef Rise | French fries
Food | Bun Ann Has Split | Banana split
Food | Spa Get Tea And Meat Bulls | Spaghetti and meatballs
Food | Or Rinse Juice | Orange juice
Place | Swim Ink Pool | Swimming pool
Thing | Row Lurk Oh Stir | Roller coaster
Thing | Mare Egg Oh Round | Merry-go-round
Thing | Wash Sing Ma Sheen | Washing machine
Thing | Two Thrush | Toothbrush
Thing | Ted Ebb Air | Teddy bear
Thing | Kris Muss Tree | Christmas tree
Place | Stat Chew Off Lib Bur Tee | Statue of Liberty
Place | Gran Can Yawn | Grand Canyon
Place | Gnu Yore Kit Tea | New York City
Place | Mown Trush More | Mount Rushmore
Greeting | Thane Queue Fairy Much | Thank you very much
Greeting | Sea Yule Ate Her | See you later
Greeting | Howard You Doing | How are you doing
Greeting | Nice Tome Eat Chew | Nice to meet you
Saying | Lass Butt Knot Leased | Last but not least
Saying | Bet Earl Ate Then Nev Her | Better late than never
Saying | Pluck Tiss Make Spur Fect | Practice makes perfect
Saying | Up Any Fur Yore Thoughts | A penny for your thoughts
Saying | Coo Lass Ache You Come Bur | Cool as a cucumber
Saying | Biz Ease Ab Bee | Busy as a bee
Thing | Cow Chip Oh Tay Toe | Couch potato
Thing | Hot Hair Bull Loon | Hot air balloon
Thing | Vid Dee Ogg Aim | Video game
Thing | Ree Mope Con Troll | Remote control
Thing | So Shell Me Dee Uh | Social media
Thing | Draft Ick Jam | Traffic jam
Activity | Sum Mur Vay Kay Shun | Summer vacation
Activity | Sigh Ants Fair | Science fair
Activity | Spell Ink Bee | Spelling bee
Thing | Rip Ort Card | Report card
Animal | Pole Lure Bear | Polar bear
Animal | Bal Dee Gull | Bald eagle
Animal | Goal Den Ree Tree Ver | Golden retriever
Animal | Hip Poe Pot Tom Us | Hippopotamus
Animal | But Turf Lie | Butterfly
Animal | Jell Leaf Ish | Jellyfish
Person | Ape Rah Ham Link Gun | Abraham Lincoln
Person | Jaw Wash Ink Ton | George Washington
Holiday | Val Lent Tines Day | Valentine's Day
Holiday | Four Thub Jewel Lie | Fourth of July
Holiday | Trigger Treat | Trick or treat
Activity | High Dance Eek | Hide and seek
Activity | Raw Cape Purse Is Hers | Rock paper scissors
Activity | Mew Zick Hull Chairs | Musical chairs
Thing | Fam Lee Ree You Neon | Family reunion
Food | Wed Ink Cake | Wedding cake
Thing | Sleep Ping Bag | Sleeping bag
Thing | Shoe Ting Star | Shooting star
Thing | So Ler Sis Tum | Solar system
Place | Mill Key Weigh | Milky Way
Place | Out Her Space | Outer space
Thing | Toy Let Pay Purr | Toilet paper
Activity | Eyes Skate Ting | Ice skating
Thing | Oh Limp Pick Games | Olympic Games
Food | Cheese Burr Grr | Cheeseburger
Food | Cot Tin Can Dee | Cotton candy
Food | Straw Bury Jam | Strawberry jam
Food | Blue Bury Muff In | Blueberry muffin
Food | Scram Bulled Eggs | Scrambled eggs
Place | Law Stand Found | Lost and found
Thing | Lemme Nay Stand | Lemonade stand
Place | Gash Stay Shun | Gas station
Food | Tah Coat Use Day | Taco Tuesday
Activity | Puh Jam Up Arty | Pajama party
Saying | Gude Look King | Good looking
Saying | Ease Eep Ease Ee | Easy peasy
Saying | Sigh Lint Knight | Silent night
Thing | Fie Err Truck | Fire truck
Place | Hun Ted House | Haunted house
Animal | Kang Ah Rue | Kangaroo
Thing | Air Plain Tick It | Airplane ticket
Saying | Hole Dyer Horse Is | Hold your horses
Saying | Bite Thump Bull Itt | Bite the bullet
Saying | Uh Pull Lad Hey | An apple a day
Saying | Watt Sun Hew | What's new
Saying | Thumb Sup | Thumbs up
Saying | Hoe Lee Cow | Holy cow
Place | Dizz Knee Land | Disneyland
`;

export const PHRASES = raw.trim().split('\n').map((line) => {
  const [hint, card, answer] = line.split('|').map((x) => x.trim());
  return { hint, card, answer };
});
