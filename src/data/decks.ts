/* Rich curated decks shared by Worker engine & frontend UI */

export const IMPOSTOR_DECKS: Record<string, string[]> = {
  Everyday: [
    'Umbrella', 'Toothbrush', 'Elevator', 'Backpack', 'Microwave', 'Sunglasses',
    'Alarm Clock', 'Hammock', 'Escalator', 'Headphones', 'Vending Machine', 'Skateboard',
    'Pillow Fort', 'Laundry Basket', 'Paperclip', 'Traffic Light', 'Bunk Bed', 'Treadmill'
  ],
  Food: [
    'Ramen', 'Croissant', 'Guacamole', 'Tiramisu', 'Dumpling', 'Pancake',
    'Churro', 'Espresso', 'Sushi Roll', 'Nachos', 'Mango Lassi', 'Pretzel',
    'Bubble Tea', 'Sourdough', 'Baklava', 'Popcorn', 'Lasagna', 'Waffle Cone'
  ],
  Places: [
    'Bowling Alley', 'Lighthouse', 'Aquarium', 'Subway Station', 'Treehouse', 'Rooftop Bar',
    'Botanical Garden', 'Planetarium', 'Laundromat', 'Ski Resort', 'Drive-In Cinema', 'Night Market',
    'Bookshop', 'Ferris Wheel', 'Museum', 'Airport Lounge', 'Campfire', 'Greenhouse'
  ],
  Movies: [
    'Jurassic Park', 'Spirited Away', 'Inception', 'Toy Story', 'The Matrix', 'Ratatouille',
    'Interstellar', 'Shrek', 'Spider-Verse', 'Finding Nemo', 'The Truman Show', 'Paddington',
    'Wall-E', 'Home Alone', 'Grand Budapest Hotel', 'Back to the Future'
  ],
  Animals: [
    'Capybara', 'Red Panda', 'Octopus', 'Flamingo', 'Penguin', 'Chameleon',
    'Hedgehog', 'Meerkat', 'Axolotl', 'Otter', 'Sloth', 'Peacock',
    'Narwhal', 'Platypus', 'Raccoon', 'Puffin', 'Alpaca', 'Manta Ray'
  ],
  Tech: [
    'Wi-Fi Router', 'Podcast', 'Smartwatch', 'Drone', 'QR Code', 'Bluetooth',
    '3D Printer', 'VR Headset', 'Mechanical Keyboard', 'Power Bank', 'GPS', 'Arcade Cabinet'
  ]
};

export const TILT_DECKS: Record<string, string[]> = {
  Mix: [
    'Moonwalk', 'Karaoke', 'Rollercoaster', 'Ninja', 'Yoga', 'Pirate Ship',
    'Volcano', 'Ice Skating', 'Bungee Jump', 'Magician', 'Trampoline', 'Tornado',
    'Sleepwalking', 'Surfboard', 'Hula Hoop', 'Astronaut', 'Fireworks', 'Juggling',
    'Spaghetti', 'Penguins', 'Origami', 'Disco Ball', 'Sneeze', 'Time Machine'
  ],
  Actions: [
    'Parallel Parking', 'Baking Bread', 'Walking a Tightrope', 'Playing Air Guitar',
    'Taking a Selfie', 'Swatting a Mosquito', 'Catching a Bus', 'Flipping a Pancake',
    'Opening a Tight Jar', 'Bowling a Strike', 'Sneaking Past Guards', 'Milking a Cow',
    'Doing the Worm', 'Building IKEA Furniture', 'Stepping on Lego', 'Whistling'
  ],
  Movies: [
    'Titanic', 'The Lion King', 'Ghostbusters', 'Jaws', 'Frozen', 'Star Wars',
    'Harry Potter', 'Kung Fu Panda', 'Avatar', 'Minions', 'Rocky', 'Up',
    'The Avengers', 'Forrest Gump', 'Gladiator', 'Monsters Inc.'
  ],
  Animals: [
    'Kangaroo', 'Crab', 'Giraffe', 'T-Rex', 'Chimpanzee', 'Woodpecker',
    'Jellyfish', 'Seahorse', 'Porcupine', 'Ostrich', 'Grizzly Bear', 'Squirrel',
    'Cheetah', 'Dolphin', 'Koala', 'Scorpion', 'Pigeon', 'Lobster'
  ],
  Food: [
    'Taco Tuesday', 'Cotton Candy', 'Watermelon', 'Fondue', 'Hot Sauce',
    'Avocado Toast', 'Ice Cream Sundae', 'Fortune Cookie', 'Cinnamon Roll',
    'Grilled Cheese', 'Boba Tea', 'Onion Rings', 'Lobster Roll', 'Smores'
  ]
};

export const WHO_AM_I_IDENTITIES: string[] = [
  'Sherlock Holmes', 'Albert Einstein', 'Spider-Man', 'Cleopatra', 'Mario',
  'Taylor Swift', 'Darth Vader', 'Frida Kahlo', 'Gordon Ramsay', 'Shrek',
  'Leonardo da Vinci', 'Pikachu', 'Beyonce', 'Gandalf', 'Charlie Chaplin',
  'Hermione Granger', 'Lionel Messi', 'SpongeBob', 'Marie Curie', 'Batman',
  'Jackie Chan', 'Yoda', 'Mozart', 'Barbie', 'Keanu Reeves',
  'Lara Croft', 'Indiana Jones', 'Totoro', 'Nikola Tesla', 'Elsa',
  'Mr. Bean', 'Iron Man', 'Amelia Earhart', 'Sonic the Hedgehog', 'Adele',
  'Willy Wonka', 'Snoop Dogg', 'Captain Jack Sparrow', 'Ada Lovelace', 'Homer Simpson'
];

export interface SurveyPrompt {
  id: string;
  prompt: string;
  hint: string;
  /** Map of canonical lowercase answer -> number of people out of 100 who would say it */
  answers: Record<string, number>;
  /** Alias -> canonical key */
  aliases?: Record<string, string>;
}

export const ONE_IN_HUNDRED_PROMPTS: SurveyPrompt[] = [
  {
    id: 'fruit',
    prompt: 'Name a fruit',
    hint: 'Obscure real fruits score huge!',
    answers: {
      apple: 86, banana: 81, orange: 74, strawberry: 69, grape: 62, mango: 58,
      watermelon: 55, pineapple: 51, peach: 46, pear: 42, cherry: 39, kiwi: 36,
      blueberry: 34, lemon: 31, raspberry: 28, avocado: 26, plum: 24, coconut: 22,
      pomegranate: 19, papaya: 17, apricot: 16, fig: 14, lychee: 13, dragonfruit: 12,
      passionfruit: 11, guava: 10, cantaloupe: 10, blackberry: 15, lime: 18,
      tangerine: 12, nectarine: 11, cranberry: 9, starfruit: 7, persimmon: 6,
      jackfruit: 6, durian: 5, kumquat: 4, quince: 3, rambutan: 3, pomelo: 4,
      mulberry: 4, elderberry: 3, gooseberry: 3, tamarind: 4, mangosteen: 2,
      feijoa: 1, medlar: 1, cherimoya: 2, soursop: 2, yuzu: 3, loquat: 2, salak: 1,
      jabuticaba: 1, ackee: 2, breadfruit: 3, longan: 2, plantain: 8, date: 9
    },
    aliases: {
      'dragon fruit': 'dragonfruit',
      'passion fruit': 'passionfruit',
      'star fruit': 'starfruit',
      grapes: 'grape',
      strawberries: 'strawberry',
      blueberries: 'blueberry',
      cherries: 'cherry',
      apples: 'apple',
      bananas: 'banana',
      oranges: 'orange',
      mangoes: 'mango',
      mangos: 'mango',
      dates: 'date',
      figs: 'fig'
    }
  },
  {
    id: 'europe-country',
    prompt: 'Name a country in Europe',
    hint: 'Tiny nations = massive points!',
    answers: {
      france: 88, spain: 82, italy: 81, germany: 79, 'united kingdom': 75,
      portugal: 58, greece: 54, netherlands: 50, switzerland: 48, sweden: 45,
      poland: 44, ireland: 42, belgium: 40, austria: 38, norway: 37, denmark: 35,
      finland: 33, croatia: 31, czechia: 29, hungary: 27, romania: 25, iceland: 24,
      ukraine: 26, bulgaria: 20, serbia: 18, slovakia: 17, slovenia: 16, estonia: 14,
      latvia: 13, lithuania: 13, luxembourg: 12, cyprus: 11, malta: 10, albania: 10,
      bosnia: 9, montenegro: 8, monaco: 9, moldova: 7, belarus: 8, 'north macedonia': 6,
      kosovo: 6, andorra: 5, liechtenstein: 4, 'san marino': 3, 'vatican city': 7
    },
    aliases: {
      uk: 'united kingdom',
      england: 'united kingdom',
      britain: 'united kingdom',
      holland: 'netherlands',
      'czech republic': 'czechia',
      vatican: 'vatican city',
      macedonia: 'north macedonia',
      'bosnia and herzegovina': 'bosnia'
    }
  },
  {
    id: 'pizza-topping',
    prompt: 'Name a pizza topping',
    hint: 'Think beyond pepperoni & cheese!',
    answers: {
      pepperoni: 91, cheese: 85, mushroom: 72, sausage: 65, onion: 58, bacon: 56,
      olive: 52, pineapple: 50, ham: 48, pepper: 46, basil: 41, spinach: 37,
      tomato: 35, chicken: 34, jalapeno: 32, garlic: 29, salami: 26, anchovy: 22,
      corn: 19, broccoli: 16, arugula: 15, chorizo: 14, prosciutto: 13, feta: 12,
      artichoke: 11, ricotta: 10, pesto: 14, tuna: 9, egg: 8, capers: 6,
      truffle: 7, gorgonzola: 5, burrata: 8, zucchini: 6, 'sun dried tomato': 7,
      nduja: 3, mortadella: 4, pistachio: 3, pear: 2, fig: 3, potato: 4, clams: 2,
      hot: 5, 'hot honey': 9, pancetta: 5, shallots: 3, eggplant: 5, kale: 4
    },
    aliases: {
      mushrooms: 'mushroom',
      olives: 'olive',
      'black olives': 'olive',
      onions: 'onion',
      'red onion': 'onion',
      peppers: 'pepper',
      'bell pepper': 'pepper',
      'green pepper': 'pepper',
      jalapenos: 'jalapeno',
      anchovies: 'anchovy',
      mozzarella: 'cheese',
      tomatoes: 'tomato',
      rocket: 'arugula'
    }
  },
  {
    id: 'instrument',
    prompt: 'Name a musical instrument',
    hint: 'Orchestra, folk, or rare synths welcome!',
    answers: {
      guitar: 89, piano: 87, drums: 80, violin: 72, flute: 64, trumpet: 60,
      saxophone: 56, bass: 50, cello: 44, clarinet: 41, harp: 36, trombone: 33,
      ukulele: 32, keyboard: 31, harmonica: 28, banjo: 25, accordion: 22,
      tuba: 21, tambourine: 20, oboe: 17, xylophone: 18, viola: 16, bagpipes: 15,
      bongo: 14, mandolin: 12, bassoon: 11, sitar: 10, marimba: 9, triangle: 13,
      kazoo: 11, ocarina: 8, kalimba: 7, didgeridoo: 7, theremin: 5, harpsichord: 6,
      lute: 6, lyre: 5, dulcimer: 3, balalaika: 3, erhu: 3, koto: 3, djembe: 6,
      oud: 4, tabla: 5, panpipes: 5, glockenspiel: 6, celesta: 2, hurdy: 2,
      'hurdy gurdy': 2, concertina: 3, melodica: 4, vibraphone: 4, zither: 3,
      timpani: 7, picolo: 7, piccolo: 8, cornet: 5, euphonium: 4
    },
    aliases: {
      sax: 'saxophone',
      drum: 'drums',
      bongos: 'bongo',
      'bass guitar': 'bass',
      'electric guitar': 'guitar',
      'acoustic guitar': 'guitar',
      'french horn': 'trumpet',
      synth: 'keyboard',
      synthesizer: 'keyboard'
    }
  },
  {
    id: 'kitchen-item',
    prompt: 'Name something found in a kitchen',
    hint: 'Specific utensils beat "fridge"!',
    answers: {
      fridge: 88, knife: 84, spoon: 82, fork: 81, stove: 78, oven: 77,
      microwave: 74, plate: 72, bowl: 68, toaster: 65, sink: 64, kettle: 60,
      pan: 59, pot: 57, mug: 54, cup: 53, blender: 48, spatula: 44,
      'cutting board': 42, whisk: 38, grater: 34, ladle: 31, colander: 28,
      peeler: 29, tongs: 26, 'rolling pin': 24, apron: 22, strainer: 23,
      'measuring cup': 25, funnel: 16, corkscrew: 18, 'can opener': 21,
      'garlic press': 14, zester: 10, mortar: 9, 'mortar and pestle': 9,
      mandoline: 7, 'tea infuser': 8, ramekin: 6, skimmer: 5, 'pastry brush': 7,
      trivet: 4, 'melon baller': 4, 'egg slicer': 5, 'apple corer': 5,
      sieve: 11, wok: 17, 'dutch oven': 12, 'air fryer': 33, 'rice cooker': 20,
      'nutcracker': 8, 'baster': 6, 'meat thermometer': 9, 'bench scraper': 4
    },
    aliases: {
      refrigerator: 'fridge',
      'chopping board': 'cutting board',
      'frying pan': 'pan',
      skillet: 'pan',
      saucepan: 'pot',
      'cheese grater': 'grater'
    }
  },
  {
    id: 'dog-breed',
    prompt: 'Name a dog breed',
    hint: 'Skip Labrador and think rare!',
    answers: {
      labrador: 87, 'golden retriever': 85, poodle: 76, bulldog: 74, beagle: 68,
      'german shepherd': 79, chihuahua: 71, pug: 66, husky: 64, dachshund: 58,
      corgi: 56, dalmatian: 54, rottweiler: 50, boxer: 47, doberman: 45,
      'shih tzu': 42, pomeranian: 40, 'border collie': 39, 'french bulldog': 44,
      'great dane': 36, greyhound: 33, 'cocker spaniel': 31, pitbull: 46,
      shiba: 30, 'shiba inu': 30, samoyed: 22, mastiff: 24, akita: 21,
      whippet: 18, 'basset hound': 20, chow: 19, 'chow chow': 19, malamute: 17,
      vizsla: 12, weimaraner: 14, papillon: 11, basenji: 8, saluki: 6,
      borzoi: 7, komondor: 4, puli: 4, xoloitzcuintli: 2, schipperke: 3,
      keeshond: 4, affenpinscher: 3, kuvasz: 2, azawakh: 1, otterhound: 2,
      chinook: 2, bergamasco: 2, lundehund: 1, lagotto: 3, havanese: 10,
      maltese: 23, yorkie: 35, 'bernese mountain dog': 25, newfoundland: 16
    },
    aliases: {
      lab: 'labrador',
      'siberian husky': 'husky',
      'yorkshire terrier': 'yorkie',
      frenchie: 'french bulldog',
      'wiener dog': 'dachshund'
    }
  },
  {
    id: 'capital-city',
    prompt: 'Name a world capital city',
    hint: 'Skip Paris & Tokyo for big scores!',
    answers: {
      london: 90, paris: 89, tokyo: 85, washington: 82, rome: 80, berlin: 76,
      madrid: 73, moscow: 70, beijing: 68, ottawa: 58, canberra: 50, cairo: 54,
      athens: 56, dublin: 52, lisbon: 49, seoul: 60, bangkok: 51, vienna: 47,
      amsterdam: 55, brussels: 44, stockholm: 43, oslo: 41, helsinki: 38,
      prague: 42, warsaw: 39, budapest: 37, nairobi: 30, lima: 29, bogota: 27,
      santiago: 28, 'buenos aires': 36, 'mexico city': 46, 'new delhi': 53,
      jakarta: 26, manila: 25, hanoi: 24, reykjavik: 23, bern: 20, zagreb: 18,
      sofia: 17, bucharest: 19, belgrade: 16, rabat: 14, tunis: 13, accra: 12,
      dakar: 11, 'addis ababa': 13, tallinn: 14, riga: 13, vilnius: 12,
      valletta: 9, vaduz: 6, thimphu: 5, astana: 7, bishkek: 4, dushanbe: 3,
      ashgabat: 3, 'ulaanbaatar': 7, suva: 5, apia: 3, funafuti: 1, palikir: 1,
      'port moresby': 5, windhoek: 6, gaborone: 5, maputo: 5, kigali: 8,
      bamako: 4, ouagadougou: 4, 'bandar seri begawan': 3, paramaribo: 4,
      georgetown: 6, belmopan: 4, podgorica: 5, skopje: 6, tirana: 8, chisinau: 5
    },
    aliases: {
      'washington dc': 'washington',
      'washington d.c.': 'washington',
      delhi: 'new delhi'
    }
  },
  {
    id: 'sport',
    prompt: 'Name a sport',
    hint: 'Olympic niche sports are gold!',
    answers: {
      football: 91, soccer: 90, basketball: 87, tennis: 83, baseball: 78,
      swimming: 75, golf: 72, volleyball: 68, cricket: 66, rugby: 62, hockey: 61,
      boxing: 59, running: 56, cycling: 54, gymnastics: 51, skiing: 48,
      badminton: 46, 'table tennis': 44, wrestling: 42, surfing: 40,
      skateboarding: 38, archery: 34, fencing: 31, rowing: 29, judo: 28,
      karate: 32, taekwondo: 26, bowling: 30, darts: 27, snooker: 23,
      curling: 21, polo: 19, lacrosse: 20, squash: 22, handball: 24,
      bobsled: 15, luge: 13, skeleton: 10, biathlon: 12, triathlon: 18,
      'water polo': 17, kayaking: 16, climbing: 25, 'ice hockey': 45,
      padel: 14, pickleball: 21, netball: 18, hurling: 8, kabaddi: 9,
      'sepak takraw': 4, korfball: 3, jai: 3, 'jai alai': 3, bandy: 3,
      floorball: 5, petanque: 6, bocce: 7, croquet: 10, 'tug of war': 11,
      orienteering: 6, 'bossaball': 2, 'underwater hockey': 2, 'cheese rolling': 2
    },
    aliases: {
      'ping pong': 'table tennis',
      'american football': 'football',
      'rock climbing': 'climbing',
      'bobsleigh': 'bobsled'
    }
  }
];

export const SPECTRUM_PAIRS: [string, string][] = [
  ['Freezing Cold', 'Molten Hot'],
  ['Totally Underrated', 'Wildly Overrated'],
  ['Harmless', 'Terrifying'],
  ['Cheap', 'Ridiculously Luxury'],
  ['Guilty Pleasure', 'High Art'],
  ['Worst Superpower', 'Best Superpower'],
  ['Boring Chore', 'Pure Therapy'],
  ['Tiny Snack', 'Full Feast'],
  ['Awkward First Date', 'Dream First Date'],
  ['Terrible Pet', 'Ultimate Pet'],
  ['Completely Forgotten', 'Unforgettable Icon'],
  ['Zero Skill', 'Grandmaster Skill'],
  ['Quiet Whisper', 'Ear-Splitting Loud'],
  ['Strict Rule', 'Loose Suggestion'],
  ['Morning Energy', '3 AM Energy'],
  ['Needs Instructions', 'Instant Intuition']
];

export const BLUFF_STARTER_IDEAS: { truths: [string, string]; bluff: string }[] = [
  {
    truths: ['I once stayed up 36 hours straight on a trip', 'I can cook one signature dish from memory'],
    bluff: 'I accidentally walked into a movie set and became an extra'
  },
  {
    truths: ['I have slept through an alarm for over an hour', 'I have a weirdly specific snack combo I defend'],
    bluff: 'I won a local trophy in a sport I barely practiced'
  },
  {
    truths: ['I still remember a random phone number from childhood', 'I have dropped my phone on my face in bed'],
    bluff: 'I was briefly interviewed on live TV while holding groceries'
  }
];

export const MOST_LIKELY_PROMPTS: string[] = [
  'Who is most likely to survive a zombie apocalypse purely by accident?',
  'Who is most likely to accidentally reply-all to an entire company email?',
  'Who is most likely to befriend a raccoon and name it?',
  'Who is most likely to get lost even while following Google Maps?',
  'Who is most likely to start a podcast and quit after episode two?',
  'Who is most likely to bring snacks to an event that explicitly forbids food?',
  'Who is most likely to laugh during the most serious moment possible?',
  'Who is most likely to book a flight for the wrong month?',
  'Who is most likely to argue with a smart speaker and lose?',
  'Who is most likely to become mysteriously famous on another continent?',
  'Who is most likely to spend 45 minutes picking a movie and fall asleep in 5?',
  'Who is most likely to adopt three stray pets on a weekend trip?',
  'Who is most likely to show up dressed completely wrong for the weather?',
  'Who is most likely to forget why they walked into a room twice in a row?',
  'Who is most likely to invent a slang word everyone starts using?',
  'Who is most likely to accidentally leave their mic unmuted on a call?',
  'Who is most likely to win a trivia night on pure vibes and guesswork?',
  'Who is most likely to turn a quick 10-minute errand into a 4-hour quest?'
];

export const BOT_NAMES = [
  'Mochi', 'Pip', 'Waffles', 'Ziggy', 'Noodle', 'Biscuit', 'Tango', 'Pebble', 'Cosmo', 'Bean'
];

export const ALL_AVATARS = [
  'cat', 'fox', 'frog', 'ghost', 'robot', 'toast', 'duck', 'dino', 'mushroom', 'star', 'octopus', 'panda'
] as const;
