// Robot captions: one-liners for one-box memes, and setup/punchline pairs for two-box memes.
export const ONE = [
  'When the Wi-Fi drops for one second', 'Me pretending I read the terms and conditions', 'Monday energy',
  'When someone says "quick question"', 'My last brain cell during the test', 'When the group chat goes silent after I send a joke',
  'Me after one productive hour', 'When mom says "we have food at home"', 'The face I make when my name is called in class',
  'When you hear your own voice on video', 'Me opening the fridge for the 9th time', 'When the microwave says 0:01 and I open it anyway',
  'When the teacher says "this will be on the test"', 'Me at 3 AM remembering something from 2014', 'When the self-checkout says "unexpected item"',
  'When you wave back at someone who wasn\'t waving at you', 'Me trying to act normal after tripping in public', 'When it\'s Friday and nobody made plans',
  'When the recipe says "season to taste"', 'Me explaining my plan that has no plan', 'When the dog hears the cheese wrapper',
  'When you finally find the remote', 'My bank account after one trip to Target', 'When the car makes a new noise',
  'When the 5-minute video has a 6-minute ad', 'Me when someone eats my leftovers', 'When the phone is at 1% and you\'re far from home',
  'When you sit down and remember the laundry', 'Me when the waiter says "enjoy your meal" and I say "you too"',
  'When the family game night gets competitive', 'The moment you realize it was on mute the whole time',
];
export const TWO = [
  ['Me: I\'ll go to bed early tonight', 'Also me at 2 AM:'], ['What I ordered', 'What I got'], ['My plans for the weekend', 'My actual weekend'],
  ['Nobody:', 'Absolutely nobody:'], ['Doing homework', 'Watching one more episode'], ['Me on the first day of the diet', 'Me on day two'],
  ['Saving money', 'Buying snacks'], ['Reading the instructions', 'Just guessing'], ['Going to sleep', 'Scrolling for 3 more hours'],
  ['The game I bought', 'The box it came in'], ['Being on time', 'Being 5 minutes late with a coffee'], ['Answering the phone', 'Letting it ring and texting "what\'s up"'],
  ['Me in my head', 'Me out loud'], ['Mom asking who ate the cookies', 'Me with crumbs on my shirt'], ['Doing the dishes', 'Letting them "soak"'],
  ['Kids at 8 PM', 'Kids at 7 AM on Saturday'], ['Expectation', 'Reality'], ['Cleaning my room', 'Shoving it all in the closet'],
  ['When the WiFi works', 'When the WiFi doesn\'t work'], ['Small talk', 'Talking about my favorite show for an hour'], ['Winning the board game', 'Being a good sport'],
  ['Reading the whole book', 'Watching the movie instead'], ['Grocery list', 'What ended up in the cart'], ['Family photo', 'Family photo 2 seconds later'],
];
export function robotCaption(boxes) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (boxes >= 2) { const [a, b] = pick(TWO); return boxes === 2 ? [a, b] : [a, b, ...Array(boxes - 2).fill('')]; }
  return [pick(ONE)];
}
