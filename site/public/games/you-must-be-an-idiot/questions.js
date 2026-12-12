// Felt's own trivia for You Must Be an Idiot!, in four levels. Each line: question | right answer | three wrong answers.
// A round's card is one question from each level; the Genius picks which one everyone answers.
const raw = {
  1: `
How many legs does a spider have? | 8 | 6 | 10 | 12
Which planet is known as the Red Planet? | Mars | Venus | Jupiter | Mercury
How many days are in a leap year? | 366 | 365 | 364 | 367
Which animal is called the king of the jungle? | Lion | Tiger | Gorilla | Elephant
How many sides does a hexagon have? | 6 | 5 | 7 | 8
What is the largest ocean on Earth? | Pacific | Atlantic | Indian | Arctic
Which fruit is dried to make raisins? | Grapes | Plums | Cherries | Figs
What is the capital of France? | Paris | Lyon | Nice | Marseille
Which bird lives in Antarctica and can't fly? | Penguin | Puffin | Albatross | Pelican
What do bees make? | Honey | Milk | Silk | Syrup
How many continents are there? | 7 | 5 | 6 | 8
Which instrument usually has 88 keys? | Piano | Guitar | Harp | Trumpet
Which month has the fewest days? | February | April | June | November
What is the main ingredient in guacamole? | Avocado | Tomato | Pea | Cucumber
What does a caterpillar turn into? | Butterfly | Beetle | Dragonfly | Bee
Which is the tallest animal? | Giraffe | Elephant | Camel | Ostrich
What do you call a baby cat? | Kitten | Cub | Pup | Kid
In which country are the pyramids of Giza? | Egypt | Mexico | Peru | Greece
Which famous ship sank in 1912 after hitting an iceberg? | Titanic | Lusitania | Mayflower | Bismarck
How many strings does a standard guitar have? | 6 | 4 | 5 | 8
What is the largest planet in our solar system? | Jupiter | Saturn | Neptune | Earth
Which organ pumps blood around your body? | Heart | Liver | Lungs | Kidneys
What color do you get by mixing blue and yellow? | Green | Purple | Orange | Brown
How many minutes are in an hour? | 60 | 100 | 30 | 90
Which shape has three sides? | Triangle | Square | Circle | Pentagon
What is frozen water called? | Ice | Steam | Fog | Dew
Which animal is famous for its black and white stripes? | Zebra | Panda | Skunk | Badger
What is a baby dog called? | Puppy | Calf | Foal | Kitten
How many wheels does a tricycle have? | 3 | 2 | 4 | 1
What do pandas mostly eat? | Bamboo | Fish | Berries | Grass
`,
  2: `
At what temperature in Celsius does water boil at sea level? | 100 | 90 | 120 | 212
Who painted the Mona Lisa? | Leonardo da Vinci | Michelangelo | Raphael | Vincent van Gogh
What is the hardest natural material? | Diamond | Quartz | Granite | Topaz
How many players does a soccer team have on the field? | 11 | 9 | 10 | 12
What is the chemical symbol for gold? | Au | Ag | Gd | Go
Which planet is most famous for its rings? | Saturn | Uranus | Neptune | Mars
What is the capital of Japan? | Tokyo | Kyoto | Osaka | Seoul
Which country gave the Statue of Liberty to the United States? | France | England | Spain | Italy
What is the smallest prime number? | 2 | 1 | 3 | 0
In what year did people first land on the Moon? | 1969 | 1965 | 1972 | 1959
Who wrote Romeo and Juliet? | William Shakespeare | Charles Dickens | Geoffrey Chaucer | Jane Austen
What is the capital of Australia? | Canberra | Sydney | Melbourne | Perth
What is the tallest mountain above sea level? | Mount Everest | K2 | Kilimanjaro | Denali
Which US state is the largest by area? | Alaska | Texas | California | Montana
At what temperature in Fahrenheit does water freeze? | 32 | 0 | 10 | 40
What is the currency of Japan? | Yen | Won | Yuan | Rupee
How many sides does a stop sign have? | 8 | 6 | 7 | 10
What is the largest animal on Earth? | Blue whale | African elephant | Sperm whale | Whale shark
Which planet is closest to the Sun? | Mercury | Venus | Mars | Earth
Which fruit goes in a piña colada? | Pineapple | Mango | Banana | Peach
What is the largest hot desert in the world? | Sahara | Gobi | Kalahari | Mojave
Who came up with the theory of relativity? | Albert Einstein | Isaac Newton | Niels Bohr | Galileo Galilei
Who was the first person to walk on the Moon? | Neil Armstrong | Buzz Aldrin | Yuri Gagarin | John Glenn
How many players does a basketball team have on the court? | 5 | 6 | 7 | 4
What language is mostly spoken in Brazil? | Portuguese | Spanish | French | Italian
How many squares are on a chessboard? | 64 | 81 | 49 | 100
Which is the only mammal that can truly fly? | Bat | Flying squirrel | Sugar glider | Colugo
How many degrees are in a right angle? | 90 | 45 | 180 | 100
Which ocean lies between Africa and Australia? | Indian | Pacific | Atlantic | Southern
Who is credited with the first telephone patent? | Alexander Graham Bell | Thomas Edison | Nikola Tesla | Samuel Morse
`,
  3: `
How many bones are in an adult human body? | 206 | 186 | 226 | 256
How many hearts does an octopus have? | 3 | 1 | 2 | 4
What is the chemical symbol for sodium? | Na | So | Sd | Sn
In what year did the Berlin Wall fall? | 1989 | 1991 | 1985 | 1979
What is the capital of Canada? | Ottawa | Toronto | Montreal | Vancouver
What is the largest organ of the human body? | Skin | Liver | Brain | Lungs
Which metal is a liquid at room temperature? | Mercury | Lead | Tin | Aluminum
Roughly how fast does light travel? | 300,000 km a second | 30,000 km a second | 3,000 km a second | 3 million km a second
What gas makes up most of Earth's air? | Nitrogen | Oxygen | Carbon dioxide | Argon
Who discovered penicillin? | Alexander Fleming | Louis Pasteur | Marie Curie | Joseph Lister
What is the capital of Brazil? | Brasília | Rio de Janeiro | São Paulo | Salvador
How many teeth does an adult usually have, counting wisdom teeth? | 32 | 28 | 30 | 36
What is the smallest country in the world? | Vatican City | Monaco | San Marino | Liechtenstein
Which planet spins on its side? | Uranus | Neptune | Saturn | Venus
What is the most common element in the universe? | Hydrogen | Helium | Oxygen | Carbon
What is the longest bone in the human body? | Femur | Tibia | Humerus | Fibula
What is the largest moon in our solar system? | Ganymede | Titan | Our Moon | Europa
How many Great Lakes are there? | 5 | 4 | 6 | 7
What is a group of crows called? | A murder | A parliament | A pride | A gaggle
Which vitamin does your skin make in sunlight? | Vitamin D | Vitamin C | Vitamin A | Vitamin B12
What is the hottest planet in our solar system? | Venus | Mercury | Mars | Jupiter
Which blood type can be given to almost anyone? | O negative | AB positive | A negative | B positive
Where was paper first invented? | China | Egypt | Greece | India
What is the capital of New Zealand? | Wellington | Auckland | Christchurch | Queenstown
What is the capital of Turkey? | Ankara | Istanbul | Izmir | Antalya
What is the largest island in the world? | Greenland | New Guinea | Borneo | Madagascar
Which nut is marzipan made from? | Almond | Cashew | Hazelnut | Pistachio
What is the tallest waterfall in the world? | Angel Falls | Niagara Falls | Victoria Falls | Iguazu Falls
How many moons does Mars have? | 2 | 0 | 1 | 4
In what year did the first iPhone go on sale? | 2007 | 2005 | 2008 | 2010
`,
  4: `
Counting its overseas lands, which country has the most time zones? | France | Russia | United States | China
Which planet has the shortest day? | Jupiter | Saturn | Mercury | Mars
Which letter isn't in the name of any US state? | Q | Z | X | J
Which element has the symbol W? | Tungsten | Tin | Titanium | Vanadium
About how long does sunlight take to reach Earth? | 8 minutes | 8 seconds | 1 hour | 1 day
Which animal has fingerprints that are hard to tell from a human's? | Koala | Panda | Raccoon | Sloth
Which country has the most natural lakes? | Canada | Russia | United States | Finland
What is the deepest known point in the ocean? | Challenger Deep | Puerto Rico Trench | Java Trench | Tonga Trench
Who was US president during the War of 1812? | James Madison | Thomas Jefferson | John Adams | James Monroe
What is the smallest bone in the human body? | Stapes | Coccyx | Patella | Phalanx
What is the national animal of Scotland? | Unicorn | Lion | Red deer | Golden eagle
What color is a polar bear's skin? | Black | White | Pink | Gray
In what year did the Wright brothers first fly a powered plane? | 1903 | 1899 | 1908 | 1911
How many valves does the human heart have? | 4 | 2 | 3 | 6
Which country has the most pyramids? | Sudan | Egypt | Mexico | Peru
What is the chemical symbol for potassium? | K | P | Po | Pt
Which planet would float in a giant bathtub of water? | Saturn | Jupiter | Neptune | Uranus
What is the capital of Kazakhstan? | Astana | Almaty | Tashkent | Bishkek
Which was the first country to let all women vote in national elections? | New Zealand | United States | United Kingdom | Finland
What does the D in DNA stand for? | Deoxyribo | Double | Dynamic | Dextro
What is the rarest of the eight main blood types? | AB negative | O negative | B negative | A negative
How many bones are in a human hand, including the wrist? | 27 | 19 | 21 | 33
Which is the only continent with no native ants? | Antarctica | Australia | Europe | South America
What is the most spoken language in the world, counting second-language speakers? | English | Mandarin Chinese | Spanish | Hindi
How many years did the Hundred Years' War last? | 116 | 100 | 99 | 101
Which bird can fly backwards? | Hummingbird | Swift | Kingfisher | Sparrow
What is the only food that never really spoils if sealed? | Honey | Rice | Salt crackers | Peanut butter
How long is a marathon, to the nearest mile? | 26 miles | 24 miles | 28 miles | 30 miles
Which ocean is the smallest? | Arctic | Indian | Southern | Atlantic
Which country has the longest coastline? | Canada | Russia | Australia | Norway
`,
};

export const QUESTIONS = Object.fromEntries(Object.entries(raw).map(([lvl, text]) => [lvl, text.trim().split('\n').map((line) => {
  const [q, a, ...wrong] = line.split('|').map((x) => x.trim());
  return { q, a, wrong, level: Number(lvl) };
})]));
