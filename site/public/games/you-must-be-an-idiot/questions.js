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
How many hours are in a day? | 24 | 12 | 20 | 48
What color are most school buses in the US? | Yellow | Red | Orange | White
What do you call a house made of ice blocks? | Igloo | Teepee | Hut | Cabin
How many legs does an insect have? | 6 | 4 | 8 | 10
Which fruit is said to keep the doctor away? | Apple | Orange | Banana | Pear
How many letters are in the English alphabet? | 26 | 24 | 25 | 28
Which slow animal leaves a trail of slime? | Snail | Caterpillar | Turtle | Ant
What color is an emerald? | Green | Red | Blue | Purple
How many days are in a week? | 7 | 5 | 6 | 8
What do frogs start life as? | Tadpoles | Caterpillars | Chicks | Grubs
Which season comes after winter? | Spring | Summer | Fall | Monsoon
Who flies an airplane? | Pilot | Conductor | Sailor | Driver
Which traffic light color means go? | Green | Red | Yellow | Blue
Which animal has a long trunk? | Elephant | Rhino | Hippo | Giraffe
What is 10 times 10? | 100 | 1,000 | 20 | 110
Which country is shaped like a boot? | Italy | Spain | Greece | Portugal
What is the closest star to Earth? | The Sun | Polaris | Sirius | Alpha Centauri
Which sport uses a puck? | Hockey | Soccer | Baseball | Tennis
Which way does a compass needle point? | North | South | East | West
How many sides does a square have? | 4 | 3 | 5 | 6
What is the fastest land animal? | Cheetah | Lion | Horse | Gazelle
Which state is Hollywood in? | California | New York | Florida | Nevada
What do you use to look at stars up close? | Telescope | Microscope | Periscope | Kaleidoscope
Which holiday has jack-o'-lanterns? | Halloween | Easter | Thanksgiving | Christmas
How many cents are in a quarter? | 25 | 10 | 50 | 20
What is the largest continent? | Asia | Africa | Europe | North America
Which bird is a symbol of peace? | Dove | Eagle | Crow | Parrot
What falls from clouds as little balls of ice? | Hail | Fog | Dew | Mist
What color is a polar bear's fur? | White | Brown | Gray | Black
Which meal do most people eat in the morning? | Breakfast | Lunch | Dinner | Supper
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
What is the capital of Italy? | Rome | Milan | Venice | Naples
How many planets are in our solar system? | 8 | 9 | 7 | 10
Who was the first US president? | George Washington | Thomas Jefferson | Abraham Lincoln | John Adams
What is H2O? | Water | Salt | Hydrogen gas | Oxygen
What instrument did Louis Armstrong famously play? | Trumpet | Saxophone | Piano | Trombone
What is the largest country by area? | Russia | Canada | China | United States
Which sea is so salty that people float in it easily? | Dead Sea | Red Sea | Black Sea | Caspian Sea
Which London clock tower is usually called by the name of its bell? | Big Ben | Tower Bridge | London Eye | The Shard
What is a baby kangaroo called? | Joey | Cub | Kit | Calf
What is the main language of Mexico? | Spanish | Portuguese | English | Mexican
How many years are in a century? | 100 | 10 | 50 | 1,000
Which planet has the Great Red Spot? | Jupiter | Mars | Saturn | Neptune
What is the tallest building in the world? | Burj Khalifa | Shanghai Tower | Empire State Building | Taipei 101
Which metal rusts? | Iron | Gold | Aluminum | Silver
Who painted The Starry Night? | Vincent van Gogh | Claude Monet | Pablo Picasso | Salvador Dalí
How many strings does a violin have? | 4 | 5 | 6 | 3
At what temperature in Celsius does water freeze? | 0 | 32 | -10 | 4
What is an eight-sided shape called? | Octagon | Hexagon | Decagon | Pentagon
Which continent is Egypt in? | Africa | Asia | Europe | Australia
What is the largest bird in the world? | Ostrich | Emu | Albatross | Condor
Who came up with the laws of motion and gravity? | Isaac Newton | Galileo Galilei | Albert Einstein | Nicolaus Copernicus
How many cups are in a pint? | 2 | 4 | 1 | 3
Which planet is often called Earth's twin? | Venus | Mars | Mercury | Neptune
What is the capital of Spain? | Madrid | Barcelona | Seville | Lisbon
What kind of animal is a Komodo dragon? | Lizard | Snake | Crocodile | Turtle
How many points is a basketball shot from behind the arc? | 3 | 2 | 4 | 1
Which ocean is the Bermuda Triangle in? | Atlantic | Pacific | Indian | Arctic
What color is chlorophyll? | Green | Red | Yellow | Blue
What does a seismograph measure? | Earthquakes | Wind | Rain | Temperature
Which famous wall stretches across northern China? | The Great Wall | Hadrian's Wall | The Berlin Wall | The Western Wall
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
How many minutes are in a day? | 1,440 | 1,240 | 1,600 | 1,000
What is the chemical symbol for iron? | Fe | Ir | In | I
Which country has the most people? | India | China | United States | Indonesia
Which planet has a moon called Titan? | Saturn | Jupiter | Neptune | Uranus
What is the capital of Egypt? | Cairo | Alexandria | Giza | Luxor
Who wrote Pride and Prejudice? | Jane Austen | Charlotte Brontë | Emily Dickinson | Mary Shelley
How many sides does a dodecagon have? | 12 | 10 | 14 | 20
What is the largest lake in Africa? | Lake Victoria | Lake Tanganyika | Lake Malawi | Lake Chad
Which organ makes insulin? | Pancreas | Liver | Kidney | Stomach
In what year did World War II end? | 1945 | 1944 | 1946 | 1939
What is the capital of Argentina? | Buenos Aires | Santiago | Lima | Montevideo
What do bees collect from flowers to make honey? | Nectar | Pollen | Sap | Dew
What is the most common blood type? | O positive | A positive | B positive | AB positive
Who was the first woman to win a Nobel Prize? | Marie Curie | Rosalind Franklin | Jane Goodall | Florence Nightingale
What is the longest river in the United States? | Missouri | Mississippi | Colorado | Ohio
What is a baby swan called? | Cygnet | Gosling | Duckling | Fawn
Which country did the first Olympic Games come from? | Greece | Italy | Egypt | France
What is the largest artery in the body? | Aorta | Carotid | Femoral | Jugular
What is 15% of 200? | 30 | 15 | 20 | 35
Which ship did Charles Darwin sail on? | HMS Beagle | HMS Victory | Mayflower | Endeavour
How many players does a baseball team have on the field? | 9 | 10 | 11 | 8
What is the capital of South Korea? | Seoul | Busan | Pyongyang | Incheon
What instrument measures air pressure? | Barometer | Thermometer | Hygrometer | Anemometer
What element are diamonds made of? | Carbon | Silicon | Nitrogen | Calcium
Which country is the city of Marrakesh in? | Morocco | Egypt | Tunisia | Algeria
What is the main ingredient in hummus? | Chickpeas | Lentils | Black beans | Peas
How many strings does a bass guitar usually have? | 4 | 5 | 6 | 3
Which mountain range is Mount Everest in? | Himalayas | Andes | Alps | Rockies
What is the largest kind of shark? | Whale shark | Great white | Hammerhead | Tiger shark
What is the capital of Ireland? | Dublin | Belfast | Cork | Galway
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
What is the chemical symbol for lead? | Pb | Le | Ld | Pl
Which country has the most islands? | Sweden | Norway | Indonesia | Philippines
Which planet spins the opposite way from most planets? | Venus | Mars | Mercury | Neptune
Who was the second person to walk on the Moon? | Buzz Aldrin | Michael Collins | John Glenn | Alan Shepard
In what year did Columbus first reach the Americas? | 1492 | 1498 | 1512 | 1453
How many bones are in a giraffe's neck? | 7 | 12 | 18 | 24
What is the largest organ inside the human body? | Liver | Lungs | Brain | Heart
What is the most common element in Earth's crust? | Oxygen | Silicon | Iron | Aluminum
What is the capital of the Australian state of Queensland? | Brisbane | Cairns | Gold Coast | Townsville
What does a philatelist collect? | Stamps | Coins | Butterflies | Maps
How many sides does a heptagon have? | 7 | 6 | 8 | 9
What is the tallest mountain in Africa? | Kilimanjaro | Mount Kenya | Mount Toubkal | Mount Stanley
About how fast does sound travel through air? | 343 meters a second | 34 meters a second | 3,430 meters a second | 34,300 meters a second
Which planet has a day that's longer than its year? | Venus | Mercury | Mars | Jupiter
Which animal is pregnant the longest? | Elephant | Blue whale | Giraffe | Rhinoceros
What is a group of owls called? | A parliament | A murder | A gaggle | A pod
How many bones are in an adult human skull? | 22 | 8 | 14 | 30
What is the capital of the Canadian province of British Columbia? | Victoria | Vancouver | Kelowna | Surrey
Who wrote The Odyssey? | Homer | Virgil | Sophocles | Plato
Which US state has the longest coastline? | Alaska | Florida | California | Hawaii
Which metal has the highest melting point? | Tungsten | Iron | Titanium | Platinum
In chess, which piece only moves diagonally? | Bishop | Rook | Knight | Queen
What is the currency of Switzerland? | Franc | Euro | Krona | Mark
Which blood cells fight infections? | White blood cells | Red blood cells | Platelets | Plasma cells
How many time zones does Russia have? | 11 | 9 | 7 | 13
Which is the largest of the Great Lakes? | Lake Superior | Lake Michigan | Lake Huron | Lake Erie
How many players does a hockey team have on the ice, counting the goalie? | 6 | 5 | 7 | 11
In E = mc², what does the c stand for? | The speed of light | Charge | A constant | Calories
Counting cold deserts, what is the largest desert on Earth? | Antarctica | Sahara | Arctic | Gobi
What is the smallest planet in our solar system? | Mercury | Mars | Venus | Earth
`,
};

export const QUESTIONS = Object.fromEntries(Object.entries(raw).map(([lvl, text]) => [lvl, text.trim().split('\n').map((line) => {
  const [q, a, ...wrong] = line.split('|').map((x) => x.trim());
  return { q, a, wrong, level: Number(lvl) };
})]));
