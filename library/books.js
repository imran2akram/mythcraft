// The books that live on the library shelves.
// Each book is one item in this list. A book has a title, an author,
// a shelf it sits on, a cover (a colour and a picture) and its pages.
const BOOKS = [
  {
    title: 'The Dragon Who Was Scared of Fire',
    author: 'Mythcraft Library',
    shelf: 'Dragons',
    color: '#c0392b',
    picture: '🐉',
    pages: [
      'Ember was a small red dragon who lived at the top of Cinder Mountain. Every dragon on the mountain could breathe fire. Every dragon but Ember.',
      'When Ember tried, only a tiny puff of smoke came out. And even that puff made him jump. "Fire is hot!" he said. "And loud! And orange!"',
      'One snowy night, the village at the bottom of the mountain went dark. The big lamp in the square had blown out, and nobody could find the way home.',
      'Ember flew down. His knees shook. He took a deep breath, shut his eyes, and blew. A small, warm flame popped out and lit the lamp.',
      'The whole village cheered. Ember opened one eye. The fire was not scary at all. It was just the right size, like him.',
      'From then on, Ember lit the lamp every night. And he only jumped a little bit.'
    ]
  },
  {
    title: 'Dragon Eggs for Breakfast',
    author: 'Mythcraft Library',
    shelf: 'Dragons',
    color: '#d35400',
    picture: '🥚',
    pages: [
      'Pip the cook found a huge spotty egg in the castle kitchen. "This will make the biggest omelette ever!" said Pip.',
      'Pip tapped the egg with a spoon. Tap, tap. The egg tapped back. Tap, tap, TAP.',
      'CRACK! Out popped a green baby dragon. It looked at Pip. It looked at the frying pan. Then it sneezed, and the pan got hot.',
      '"Well," said Pip, "I did not get an omelette. But I did get a stove that follows me around."',
      'Now Pip and the dragon cook breakfast for the whole castle. The toast is always a little bit burnt.'
    ]
  },
  {
    title: 'The Knight Who Lost His Sword',
    author: 'Mythcraft Library',
    shelf: 'Adventure',
    color: '#2c3e50',
    picture: '⚔️',
    pages: [
      'Sir Oswin was the bravest knight in the land. He was also the most forgetful. One morning he woke up and his sword was gone.',
      'He looked under the bed. He looked in the soup pot. He looked inside his horse\'s left ear. No sword.',
      'A troll was blocking the bridge that day. With no sword, Sir Oswin had to think. So he told the troll a joke instead.',
      '"What do you call a troll with no bridge?" said Sir Oswin. "Homeless!" The troll laughed so hard it fell in the river and floated away.',
      'That night Sir Oswin sat down for dinner, and something poked him. His sword had been in his belt the whole time.',
      'He never told anyone. But now you know.'
    ]
  },
  {
    title: 'The Map with a Hole in It',
    author: 'Mythcraft Library',
    shelf: 'Adventure',
    color: '#16a085',
    picture: '🗺️',
    pages: [
      'Nell found a treasure map in the attic. It had a mountain, a river, a forest, and a big hole right where the X should be.',
      '"A mouse ate the X," said Nell. "So the treasure could be anywhere near the hole."',
      'She climbed the mountain. She crossed the river on a log. She walked through the forest and counted forty-two mushrooms.',
      'At the end of the forest she found a little wooden door in a tree. Behind it sat a very fat mouse on a pile of gold coins.',
      '"You ate my X," said Nell. "It was delicious," said the mouse. "Would you like half the treasure?" And Nell said yes.'
    ]
  },
  {
    title: 'The Tortoise and the Hare',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    color: '#27ae60',
    picture: '🐢',
    pages: [
      'A hare laughed at a tortoise for being slow. "I could beat you in a race with my eyes shut," said the hare. "Let us find out," said the tortoise.',
      'They set off. The hare ran so fast that soon the tortoise was only a dot far behind. "This is too easy," said the hare. "I will have a nap."',
      'The hare slept under a tree. The tortoise did not stop. Step by step by step, the tortoise walked past the sleeping hare.',
      'When the hare woke up, the tortoise was almost at the finish line. The hare ran and ran, but it was too late.',
      'The tortoise won. Slow and steady had done it.'
    ]
  },
  {
    title: 'The Lion and the Mouse',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    color: '#f39c12',
    picture: '🦁',
    pages: [
      'A little mouse ran over a sleeping lion\'s nose. The lion woke up and caught the mouse under one big paw.',
      '"Please let me go," said the mouse. "One day I will help you." The lion laughed. How could a mouse help a lion? But he let the mouse go.',
      'Not long after, the lion was caught in a hunter\'s net. He roared and pulled, but the ropes held tight.',
      'The mouse heard the roar and came running. Nibble, nibble, nibble. The mouse chewed through the ropes and the lion was free.',
      '"You were right," said the lion. "Even a small friend can be a great friend."'
    ]
  },
  {
    title: 'The Boy Who Cried Wolf',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    color: '#7f8c8d',
    picture: '🐺',
    pages: [
      'A boy looked after the sheep on a hill. It was boring. So he shouted, "Wolf! Wolf!" and everyone in the village ran up to help.',
      'There was no wolf. The boy laughed. The next day he did it again, and everyone ran up the hill again. Still no wolf.',
      'On the third day a real wolf came. "Wolf! Wolf!" shouted the boy. But this time nobody came. They thought it was another trick.',
      'The wolf chased the sheep all over the hill. The boy learned that if you tell fibs, people stop believing you, even when you tell the truth.'
    ]
  },
  {
    title: 'The Robot Who Wanted a Bedtime',
    author: 'Mythcraft Library',
    shelf: 'Space and Robots',
    color: '#2980b9',
    picture: '🤖',
    pages: [
      'Bolt the robot never slept. Robots do not need to. But every night Bolt watched the children yawn and go to bed, and it looked nice.',
      '"I want a bedtime," said Bolt. So Bolt put on pyjamas. They did not fit over the antenna.',
      'Bolt brushed its teeth. Bolt did not have teeth, so it brushed its buttons instead. They were very shiny after.',
      'Bolt got into bed and waited. Nothing happened. "How do you switch off?" Bolt asked. "You just close your eyes," said the smallest child.',
      'Bolt closed its eyes. Its battery light went from green to a soft, sleepy blue. Beep... beep... zzz.'
    ]
  },
  {
    title: 'Lunch on the Moon',
    author: 'Mythcraft Library',
    shelf: 'Space and Robots',
    color: '#34495e',
    picture: '🚀',
    pages: [
      'Zara built a rocket out of a bin, two skateboards and a lot of sticky tape. She packed a cheese sandwich and blasted off.',
      'The moon was quiet and grey. Zara sat on a rock and opened her lunchbox. The sandwich floated out and drifted away.',
      'She chased it. Boing, boing, boing. On the moon every step is a giant jump. The sandwich bounced off a crater and landed on an alien\'s head.',
      'The alien had three eyes and no lunch. Zara tore the sandwich in half. The alien gave her a glowing moon-berry.',
      'It tasted like fizzy toothpaste. Zara ate it anyway, because that is what friends do.'
    ]
  },
  {
    title: 'The Cat Who Ran the Bakery',
    author: 'Mythcraft Library',
    shelf: 'Funny',
    color: '#e84393',
    picture: '🐱',
    pages: [
      'When the baker went on holiday, he left a note: "Back on Monday. The cat is in charge."',
      'The cat took this very seriously. On day one she baked fish bread. On day two, fish cake. On day three, fish biscuits with fish sprinkles.',
      'Nobody in town bought anything. But every cat for miles around lined up outside the door.',
      'When the baker came home, his shop was full of cats, his till was full of mice, and his cat was fast asleep in a bread basket.',
      'He kept the fish biscuits on the menu. They are still the best seller. To cats.'
    ]
  },
  {
    title: 'The Sock Monster',
    author: 'Mythcraft Library',
    shelf: 'Funny',
    color: '#8e44ad',
    picture: '🧦',
    pages: [
      'Have you ever lost one sock? Just one? That is because of Gobble, the sock monster who lives behind the washing machine.',
      'Gobble never takes two socks. Two would be greedy. Gobble takes one from every pair, and that is called good manners.',
      'Gobble likes stripy socks best. Spotty socks are a bit chewy. Smelly football socks are saved for birthdays.',
      'So if you find a lonely sock in your drawer, do not be cross. Leave it by the washing machine tonight. Somebody small and fluffy will say thank you.'
    ]
  },
  {
    title: 'The Whale Who Sang Too Loud',
    author: 'Mythcraft Library',
    shelf: 'Animals',
    color: '#0984e3',
    picture: '🐋',
    pages: [
      'Marlo the whale loved to sing. The trouble was, Marlo sang so loud that crabs fell off their rocks and jellyfish wobbled inside out.',
      '"Please sing quietly!" said the fish. So Marlo stopped singing. The sea was very calm, and Marlo was very sad.',
      'One foggy night, a little boat got lost near the sharp rocks. The lighthouse lamp was broken. Nobody could see a thing.',
      'Marlo took the biggest breath of any whale ever and sang. The sailors followed the sound, away from the rocks and safe into the bay.',
      'After that, nobody asked Marlo to be quiet. They just held on to their rocks.'
    ]
  }
];
