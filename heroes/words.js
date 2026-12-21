var EXTRA_GODS = {
  greek: [
    { name: 'Dolos', title: 'spirit of tricks', power: 'clone' },
    { name: 'Amphitrite', title: 'queen of the sea', power: 'tornado' },
    { name: 'Selene', title: 'goddess of the moon', power: 'slow' }
  ],
  norse: [
    { name: 'Loki', title: 'the trickster god', power: 'clone' },
    { name: 'Njord', title: 'god of the sea', power: 'tornado' },
    { name: 'Mani', title: 'god of the moon', power: 'slow' }
  ],
  egypt: [
    { name: 'Bes', title: 'the jolly god', power: 'clone' },
    { name: 'Hapi', title: 'god of the River Nile', power: 'tornado' },
    { name: 'Khonsu', title: 'god of the moon', power: 'slow' }
  ],
  chinese: [
    { name: 'Sun Wukong', title: 'the Monkey King', power: 'clone' },
    { name: 'Mazu', title: 'goddess of the sea', power: 'tornado' },
    { name: "Chang'e", title: 'goddess of the moon', power: 'slow' }
  ],
  japanese: [
    { name: 'Inari', title: 'god of foxes', power: 'clone' },
    { name: 'Ryujin', title: 'the dragon of the sea', power: 'tornado' },
    { name: 'Tsukuyomi', title: 'god of the moon', power: 'slow' }
  ],
  celtic: [
    { name: 'Gwydion', title: 'the clever trickster', power: 'clone' },
    { name: 'Lir', title: 'god of the sea', power: 'tornado' },
    { name: 'Arianrhod', title: 'lady of the silver wheel', power: 'slow' }
  ],
  aztec: [
    { name: 'Huehuecoyotl', title: 'the old coyote', power: 'clone' },
    { name: 'Atlahua', title: 'god of lakes and fishers', power: 'tornado' },
    { name: 'Coyolxauhqui', title: 'goddess of the moon', power: 'slow' }
  ],
  indian: [
    { name: 'Narada', title: 'the wandering trickster', power: 'clone' },
    { name: 'Ganga', title: 'goddess of the river Ganges', power: 'tornado' },
    { name: 'Chandra', title: 'god of the moon', power: 'slow' }
  ]
};

var MORE_POWER_NAMES = {
  greek: { invis: 'Helmet of Shadows', shrink: 'Tiny Titan', giant: 'Giant Titan', slow: 'Moon Slowdown', clone: 'Trickster Twin', quake: 'Titan Stomp', tornado: 'Sea Whirlpool', mend: 'Nectar Mend' },
  norse: { invis: 'Elf Cloak', shrink: 'Tiny Troll', giant: 'Giant Strength', slow: 'Moon Chariot Slow', clone: 'Loki Copies', quake: 'Thor Stomp', tornado: 'Fjord Whirl', mend: 'Honey Mead Mend' },
  egypt: { invis: 'Desert Mirage', shrink: 'Tiny Scarab', giant: 'Giant Sphinx', slow: 'Moon Slowdown', clone: 'Jolly Twin', quake: 'Pyramid Stomp', tornado: 'Nile Whirl', mend: 'Lotus Mend' }
};

var JOKES = [
  "What do you call a Greek hero who loves cheese? A feta-ran!",
  "Why did the Minotaur get lost? The maze was too amazing!",
  "What does a cyclops teacher say? Please pay ATTENTION with your one eye!",
  "Why was the hydra a good friend? It always had your back, and your front, and your side!",
  "What do ghosts eat at camp? Boo-berries!",
  "Why did the hero bring a ladder to the monster? To reach new heights of bravery!",
  "What is a mummy's favourite music? Wrap!",
  "Why did the sphinx go to school? To get better at riddles. Nobody can answer them!",
  "What do dragons eat for lunch? Fish and chimps! Well, fish and chips. Oops!",
  "Why did Thor go to the hairdresser? His hammer needed a trim!",
  "What do you call a sleepy giant? A big yawn-der!",
  "Why do heroes never get hungry in the desert? Because of all the sand-wiches!",
  "What did the kraken say to the ship? Nice to eat you!",
  "Why was the goblin so good at maths? He had a lot of gob-lin-ear equations!",
  "What do you call a fox who tells a good joke? A fun-nee fox!",
  "Why did the unicorn cross the road? To get to the other glide!",
  "What is a monster's favourite game? Hide and shriek!",
  "Why did the hero keep a pencil in his pocket? In case he needed to draw his sword!",
  "What did the god of thunder say at the party? Let's make some noise!",
  "Why did the hero bring a trampoline to camp? He wanted to bounce back from every monster!"
];

var RIDDLES = [
  { q: 'I am yellow and bright. I shine in the sky all day. Who am I?', answers: ['The sun', 'A cheese sandwich', 'A sleepy owl'], right: 0 },
  { q: 'I have a big mane and I roar. I am the king of the jungle. Who am I?', answers: ['A teapot', 'A lion', 'A goldfish'], right: 1 },
  { q: 'I have hands but I cannot clap. What am I?', answers: ['A sock', 'A pillow', 'A clock'], right: 2 },
  { q: 'I fall from the sky and make you wet. What am I?', answers: ['Rain', 'A hat', 'A banana'], right: 0 },
  { q: 'I have a long trunk and big floppy ears. Who am I?', answers: ['A bumblebee', 'An elephant', 'A pizza'], right: 1 },
  { q: 'I have wings and I say hoot at night. Who am I?', answers: ['A frog in a coat', 'A cow', 'An owl'], right: 2 },
  { q: 'I am cold and white. You can build me in winter. What am I?', answers: ['A snowman', 'A skateboard', 'A dragon'], right: 0 },
  { q: 'I am hot and orange. I help you see in the dark. What am I?', answers: ['A cold carrot', 'A fire', 'A shy ghost'], right: 1 }
];

var FIRE_STORIES = [
  { title: 'Persephone and the Seasons', text: "Persephone was the daughter of Demeter, goddess of the harvest. She spent part of every year below the ground with Hades. While she was away, her mum was sad and nothing grew. When Persephone came back, spring began. That is why we have winter and summer." },
  { title: 'Thor and the Missing Hammer', text: "One day Thor's mighty hammer went missing. A giant had hidden it. Thor had to dress up in a veil to get it back. He was a very big bride. In the end, Thor got his hammer back and everyone had a good laugh." },
  { title: 'Ra and the Sun Boat', text: "Every day, the sun god Ra sails a golden boat across the sky. That is how the sun travels from morning to evening. At night, the boat sails through the dark land below. Then it comes up again at dawn, and it is a new day." },
  { title: 'Chang\'e and the Moon', text: "Chang'e was a kind lady who drank a magic drink. It made her float up, up, up to the moon. A little jade rabbit lives there with her. Every year, people eat moon cakes and look up to say hello." },
  { title: 'Amaterasu in the Cave', text: "Amaterasu, goddess of the sun, felt sad and hid in a cave. The whole world went dark. The other gods held a big party outside, with dancing and laughing. Amaterasu peeked out to see what was so funny. Light came back to the world." },
  { title: 'Fionn and the Salmon of Knowledge', text: "A wise old poet caught a magic salmon. He asked young Fionn to cook it, but not to eat it. Fionn touched the hot fish and put his thumb in his mouth. Now he knew many things! After that, he used his wisdom to help people." },
  { title: 'Quetzalcoatl and the Corn', text: "The people had nothing to eat but a little corn, hidden in a big mountain. Quetzalcoatl, the feathered serpent, turned into a tiny ant. He carried a grain of corn out of the mountain. Now the people can grow corn and eat tortillas." },
  { title: 'Ganga Comes Down From the Sky', text: "Ganga was a goddess who flowed through the sky. People on Earth needed her water. If she crashed down, the ground would shake. So the god Shiva caught her in his hair and let her flow down gently. That is how the river Ganges began." }
];

var PROPHECIES = [
  "A child will wake in a land of tales / Where monsters roam on forest trails / Four brave friends will walk beside / But watch them closely, side by side",
  "When the maze is deep and the shadows grow / A hero's heart will help it glow / The boss who roars is not so mean / He is the saddest you have seen",
  "Through the forest and across the hill / The path is tricky, but you will still / Beat each beast with a clever mind / And find that boss is not unkind",
  "Five long roads and a maze at the end / Each one waits with a monster or friend / The biggest roar hides the smallest sigh / A little kindness will make him shy",
  "Gods will give you gifts of old / Make your heart a little bold / The monster at the end of the maze / Needs your help, not angry gaze",
  "A hero comes to save the day / With friends who help along the way / Be careful whom you trust, my dear / The sad boss waits, and the end is near"
];
