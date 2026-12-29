// The books that live on the library shelves.
// Each book is one item in this list. A book has a title, an author,
// a shelf it sits on, the ages it is for (youngest, oldest), a cover (a colour and a picture) and its pages.
// A very long book keeps its pages in its own file in the long/ folder, and says which one with `long`.
const BOOKS = [
  {
    title: 'The Dragon Who Was Scared of Fire',
    author: 'Mythcraft Library',
    shelf: 'Dragons',
    ages: [5, 10],
    color: '#c0392b',
    picture: '🐉',
    pages: [
      'Ember was a small red dragon who lived at the top of Cinder Mountain. Every dragon on the mountain could breathe fire. Every dragon but Ember.',
      'When Ember tried, only a tiny puff of smoke came out. And even that puff made him jump. "Fire is hot!" he said. "And loud! And orange!"',
      'The other dragons tried to help. "Think of something that makes you cross," said his sister. Ember thought about cold porridge. Nothing happened, except he felt a bit sad about porridge.',
      'So Ember kept away from fire. He ate his dinner cold. He sat at the very back at bonfire parties. He told everyone he just liked the dark.',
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
    ages: [4, 9],
    color: '#d35400',
    picture: '🥚',
    pages: [
      'Pip the cook found a huge spotty egg in the castle kitchen. "This will make the biggest omelette ever!" said Pip.',
      'Pip tapped the egg with a spoon. Tap, tap. The egg tapped back. Tap, tap, TAP.',
      'CRACK! Out popped a green baby dragon. It looked at Pip. It looked at the frying pan. Then it sneezed, and the pan got hot.',
      'Pip tried to send the dragon home. But the dragon did not know where home was. It only knew where the kitchen was, and it liked the kitchen.',
      'So Pip gave it a job. The dragon sneezed on the kettle, and the tea was ready. It sneezed on the oven, and the bread was baked. It sneezed on Pip\'s hat, and that was a mistake.',
      '"Well," said Pip, "I did not get an omelette. But I did get a stove that follows me around."',
      'Now Pip and the dragon cook breakfast for the whole castle. The toast is always a little bit burnt.'
    ]
  },
  {
    title: 'The Knight Who Lost His Sword',
    author: 'Mythcraft Library',
    shelf: 'Adventure',
    ages: [5, 10],
    color: '#2c3e50',
    picture: '⚔️',
    pages: [
      'Sir Oswin was the bravest knight in the land. He was also the most forgetful. One morning he woke up and his sword was gone.',
      'He looked under the bed. He looked in the soup pot. He looked inside his horse\'s left ear. No sword.',
      'He asked the cook. He asked the king. He asked a duck, who said "quack", which was no help at all.',
      'A troll was blocking the bridge that day. With no sword, Sir Oswin had to think. So he told the troll a joke instead.',
      '"What do you call a troll with no bridge?" said Sir Oswin. "Homeless!" The troll laughed so hard it fell in the river and floated away.',
      'Next, a dragon landed on the road. Sir Oswin had no sword, so he scratched it behind the ear instead. The dragon purred like a very large cat and went to sleep.',
      '"Maybe I do not need a sword," thought Sir Oswin. "Maybe I just need jokes and scratches." He walked home feeling very clever.',
      'That night Sir Oswin sat down for dinner, and something poked him. His sword had been in his belt the whole time.',
      'He never told anyone. But now you know.'
    ]
  },
  {
    title: 'The Map with a Hole in It',
    author: 'Mythcraft Library',
    shelf: 'Adventure',
    ages: [5, 10],
    color: '#16a085',
    picture: '🗺️',
    pages: [
      'Nell found a treasure map in the attic. It had a mountain, a river, a forest, and a big hole right where the X should be.',
      '"A mouse ate the X," said Nell. "So the treasure could be anywhere near the hole."',
      'She climbed the mountain. She crossed the river on a log. She walked through the forest and counted forty-two mushrooms.',
      'In the middle of the forest, the path split in two. Nell looked at the map. The hole was right where the path should be. "Thanks a lot, mouse," she said.',
      'She shut her eyes, spun around three times and pointed. Left. Left had more mushrooms anyway.',
      'At the end of the forest she found a little wooden door in a tree. Behind it sat a very fat mouse on a pile of gold coins.',
      '"You ate my X," said Nell. "It was delicious," said the mouse. "Would you like half the treasure?" And Nell said yes.'
    ]
  },
  {
    title: 'The Tortoise and the Hare',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    ages: [4, 9],
    color: '#27ae60',
    picture: '🐢',
    pages: [
      'A hare laughed at a tortoise for being slow. "I could beat you in a race with my eyes shut," said the hare. "Let us find out," said the tortoise.',
      'All the animals came to watch. The fox drew a line in the dust for the start. The owl sat in a tree at the end to see who came first.',
      'They set off. The hare ran so fast that soon the tortoise was only a dot far behind. "This is too easy," said the hare. "I will have a nap."',
      'The hare slept under a tree. The tortoise did not stop. Step by step by step, the tortoise walked past the sleeping hare.',
      'The sun got hot. The tortoise\'s legs were tired. But the tortoise kept going, past the pond, past the big rock, and up the last hill.',
      'When the hare woke up, the tortoise was almost at the finish line. The hare ran and ran, but it was too late.',
      'The tortoise won. Slow and steady had done it.'
    ]
  },
  {
    title: 'The Lion and the Mouse',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    ages: [4, 9],
    color: '#f39c12',
    picture: '🦁',
    pages: [
      'A little mouse ran over a sleeping lion\'s nose. The lion woke up and caught the mouse under one big paw.',
      '"Please let me go," said the mouse. "One day I will help you." The lion laughed. How could a mouse help a lion? But he let the mouse go.',
      'The mouse ran home as fast as its little legs could go. It told all its friends about the lion who let it live. They did not believe a word.',
      'Not long after, the lion was caught in a hunter\'s net. He roared and pulled, but the ropes held tight.',
      'The other animals heard him, but they were too scared to come close. A lion in a net is still a lion.',
      'The mouse heard the roar and came running. Nibble, nibble, nibble. The mouse chewed through the ropes and the lion was free.',
      '"You were right," said the lion. "Even a small friend can be a great friend."'
    ]
  },
  {
    title: 'The Boy Who Cried Wolf',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    ages: [4, 9],
    color: '#7f8c8d',
    picture: '🐺',
    pages: [
      'A boy looked after the sheep on a hill. It was boring. So he shouted, "Wolf! Wolf!" and everyone in the village ran up to help.',
      'They came with sticks and pots and pans, puffing all the way up. "Where is the wolf?" they said.',
      'There was no wolf. The boy laughed. The next day he did it again, and everyone ran up the hill again. Still no wolf.',
      '"Do not call us unless there is a real wolf," said the baker, very red in the face. The boy said sorry. But he was still smiling.',
      'On the third day a real wolf came. "Wolf! Wolf!" shouted the boy. But this time nobody came. They thought it was another trick.',
      'The wolf chased the sheep all over the hill. The boy learned that if you tell fibs, people stop believing you, even when you tell the truth.'
    ]
  },
  {
    title: 'The Robot Who Wanted a Bedtime',
    author: 'Mythcraft Library',
    shelf: 'Space and Robots',
    ages: [4, 9],
    color: '#2980b9',
    picture: '🤖',
    pages: [
      'Bolt the robot never slept. Robots do not need to. But every night Bolt watched the children yawn and go to bed, and it looked nice.',
      '"I want a bedtime," said Bolt. So Bolt put on pyjamas. They did not fit over the antenna.',
      'Bolt brushed its teeth. Bolt did not have teeth, so it brushed its buttons instead. They were very shiny after.',
      'Bolt asked for a bedtime story. The children read one about a sleepy bear. Bolt asked forty questions about the bear, and nobody got to sleep for ages.',
      'Bolt asked for a teddy. There was not a spare one, so Bolt cuddled the toaster. It was warm, and it did not mind.',
      'Bolt got into bed and waited. Nothing happened. "How do you switch off?" Bolt asked. "You just close your eyes," said the smallest child.',
      'Bolt closed its eyes. Its battery light went from green to a soft, sleepy blue. Beep... beep... zzz.'
    ]
  },
  {
    title: 'Lunch on the Moon',
    author: 'Mythcraft Library',
    shelf: 'Space and Robots',
    ages: [5, 10],
    color: '#34495e',
    picture: '🚀',
    pages: [
      'Zara built a rocket out of a bin, two skateboards and a lot of sticky tape. She packed a cheese sandwich and blasted off.',
      'The rocket went up past the birds, past the clouds, and past a very surprised plane. Zara waved. The pilot dropped his biscuit.',
      'The moon was quiet and grey. Zara sat on a rock and opened her lunchbox. The sandwich floated out and drifted away.',
      'She chased it. Boing, boing, boing. On the moon every step is a giant jump. The sandwich bounced off a crater and landed on an alien\'s head.',
      'The alien had three eyes and no lunch. Zara tore the sandwich in half. The alien gave her a glowing moon-berry.',
      'It tasted like fizzy toothpaste. Zara ate it anyway, because that is what friends do.',
      'After lunch the alien showed her how to do moon cartwheels. You go round six times before you land.',
      'When the Earth came up over the hills, it was time to go. Zara promised to come back next week. She would bring two sandwiches this time.'
    ]
  },
  {
    title: 'The Cat Who Ran the Bakery',
    author: 'Mythcraft Library',
    shelf: 'Funny',
    ages: [4, 9],
    color: '#e84393',
    picture: '🐱',
    pages: [
      'When the baker went on holiday, he left a note: "Back on Monday. The cat is in charge."',
      'The cat took this very seriously. On day one she baked fish bread. On day two, fish cake. On day three, fish biscuits with fish sprinkles.',
      'Nobody in town bought anything. But every cat for miles around lined up outside the door.',
      'On day four, the mayor came in for a birthday cake. The cat gave him one with a whole sardine on top. He was too polite to say no.',
      'On day five, the cat ran out of flour. So she left that bit out. The cats in the queue did not notice any difference.',
      'When the baker came home, his shop was full of cats, his till was full of mice, and his cat was fast asleep in a bread basket.',
      'He kept the fish biscuits on the menu. They are still the best seller. To cats.'
    ]
  },
  {
    title: 'The Sock Monster',
    author: 'Mythcraft Library',
    shelf: 'Funny',
    ages: [4, 9],
    color: '#8e44ad',
    picture: '🧦',
    pages: [
      'Have you ever lost one sock? Just one? That is because of Gobble, the sock monster who lives behind the washing machine.',
      'Gobble never takes two socks. Two would be greedy. Gobble takes one from every pair, and that is called good manners.',
      'Gobble likes stripy socks best. Spotty socks are a bit chewy. Smelly football socks are saved for birthdays.',
      'What does Gobble do with the socks it does not eat? It wears them, one on each of its eleven feet.',
      'The rest are made into a bed, a hat, and a very long scarf for the winter. It is cold behind a washing machine.',
      'So if you find a lonely sock in your drawer, do not be cross. Leave it by the washing machine tonight. Somebody small and fluffy will say thank you.'
    ]
  },
  {
    title: 'The Whale Who Sang Too Loud',
    author: 'Mythcraft Library',
    shelf: 'Animals',
    ages: [5, 10],
    color: '#0984e3',
    picture: '🐋',
    pages: [
      'Marlo the whale loved to sing. The trouble was, Marlo sang so loud that crabs fell off their rocks and jellyfish wobbled inside out.',
      '"Please sing quietly!" said the fish. So Marlo stopped singing. The sea was very calm, and Marlo was very sad.',
      'Marlo tried humming instead. A sandcastle fell over on a beach three miles away. Marlo tried whispering. A seagull was blown backwards.',
      'So Marlo swam far out to the deep, dark water, where nobody lived, and kept very quiet indeed.',
      'One foggy night, a little boat got lost near the sharp rocks. The lighthouse lamp was broken. Nobody could see a thing.',
      'Marlo took the biggest breath of any whale ever and sang. The sailors followed the sound, away from the rocks and safe into the bay.',
      'After that, nobody asked Marlo to be quiet. They just held on to their rocks.'
    ]
  },
  {
    title: 'The Dragon Who Collected Hats',
    author: 'Mythcraft Library',
    shelf: 'Dragons',
    ages: [5, 10],
    color: '#b33939',
    picture: '🎩',
    pages: [
      'Most dragons sleep on a pile of gold. Not Figg. Figg slept on a pile of hats.',
      'Top hats, woolly hats, pirate hats, a hat shaped like a pineapple. Figg had four hundred and six of them, and wore a new one every day.',
      'On Mondays it was the crown. On Tuesdays, the chef\'s hat. On Wednesdays, a hat with a little windmill on top that spun when Figg sneezed.',
      'The other dragons thought Figg was odd. "You cannot buy anything with a hat," they said. "I do not want to buy anything," said Figg. "I have hats."',
      'One day a knight came to fight the dragon. Figg looked at his shiny helmet. "Ooh," said Figg. "Is that a hat?"',
      'The knight was so surprised that he forgot to fight. He swapped his helmet for a bobble hat, and they had tea instead.',
      'Now Figg has four hundred and seven hats. The helmet is the favourite. It goes "bong" when you tap it.'
    ]
  },
  {
    title: 'The Ice Dragon and the Sun Dragon',
    author: 'Mythcraft Library',
    shelf: 'Dragons',
    ages: [5, 10],
    color: '#0abde3',
    picture: '❄️',
    pages: [
      'Frost was a dragon who breathed ice. Blaze was a dragon who breathed fire. They lived on the same hill and did not get on at all.',
      'Frost froze the pond so she could skate. Blaze melted it so he could swim. Freeze, melt, freeze, melt, all day long.',
      'Frost made a snowman. Blaze turned it into a puddle. Blaze lit a campfire. Frost turned it into a lump of ice with a marshmallow stuck in the middle.',
      'Then a hot, dry summer came. The village crops went brown. The well ran dry and everyone was thirsty.',
      'The villagers climbed the hill. "Please," they said, "can either of you help?" Frost looked at Blaze. Blaze looked at Frost. For once, they had the same idea.',
      'Frost made a huge block of ice on top of the hill. Blaze melted it, slowly and gently. Cold, clean water ran down to every field.',
      'The crops grew green again. And the two dragons found out that ice plus fire makes something very useful. It also makes a great water slide.'
    ]
  },
  {
    title: 'The Cave of One Hundred Doors',
    author: 'Mythcraft Library',
    shelf: 'Adventure',
    ages: [5, 10],
    color: '#6c5ce7',
    picture: '🚪',
    pages: [
      'At the back of a dark cave, Tam found one hundred doors. A sign said: "One door has treasure. The rest have surprises."',
      'Door one had a sleeping bear. Tam shut it very quietly. Door two had a room full of bubbles. Door three had a goat playing the trumpet.',
      'Tam opened door after door. Snow. Custard. A tiny thunderstorm. A very polite ghost who said, "Wrong door, sorry."',
      'Door fifty had a staircase that only went sideways. Door sixty-one had Tam\'s own bedroom in it, which was odd. Door eighty was just a smaller door.',
      'By door ninety-nine, Tam\'s arms ached. Behind it was a cup of hot chocolate and a chair. Tam sat down, had a rest, and then stood up again.',
      'At last only door one hundred was left. Tam pulled it open. Behind it was a mirror, and a note: "The treasure is the one who never gave up."',
      'Tam thought that was nice. But Tam also went back to door two and took some bubbles home.'
    ]
  },
  {
    title: 'Captain Bea and the Polite Pirates',
    author: 'Mythcraft Library',
    shelf: 'Adventure',
    ages: [5, 10],
    color: '#1e3799',
    picture: '🏴‍☠️',
    pages: [
      'Captain Bea ran the politest pirate ship on the seven seas. Her crew said "please" before they took anything and "thank you" after.',
      'When they met another ship, they did not fire the cannons. They sent a card that said, "May we come aboard? Tick yes or no."',
      'The parrot was polite too. It did not say "Pieces of eight!" It said "Pieces of eight, if it is not too much trouble."',
      'One day they found an island with a big red X on the sand. "Dig, please!" said Captain Bea. So they dug.',
      'Down in the hole was a chest. In the chest was a crab. "This is my house," said the crab. "Oh! So sorry," said the pirates.',
      'They filled the hole back in and smoothed the sand. The crab was so pleased that it showed them a second X, behind a palm tree.',
      'That one had gold in it. Good manners do not always get you treasure. But this time they did.'
    ]
  },
  {
    title: 'The Fox and the Grapes',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    ages: [4, 9],
    color: '#6d214f',
    picture: '🍇',
    pages: [
      'A hungry fox saw a bunch of fat purple grapes hanging high on a vine. "Those look delicious," said the fox.',
      'The fox jumped. Too low. The fox took a run and jumped again. Still too low. The fox jumped and jumped until its legs were tired.',
      'The fox tried to climb the vine. It slid back down. The fox stood on a log. The log rolled away. A bird in the tree was trying very hard not to laugh.',
      'At last the fox gave up and walked away with its nose in the air. "I did not want them anyway," it said. "I am sure they are sour."',
      'It is easy to say something is no good when you cannot have it.'
    ]
  },
  {
    title: 'The Ant and the Grasshopper',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    ages: [4, 9],
    color: '#b8860b',
    picture: '🐜',
    pages: [
      'All summer long the grasshopper sang and danced in the sun. All summer long the ant carried food back to its nest.',
      '"Come and play!" said the grasshopper. "I am getting ready for winter," said the ant. "You should too." The grasshopper just laughed.',
      'Day after day the ant went up and down the hill with seeds on its back. Day after day the grasshopper lay in the long grass and played its fiddle.',
      'Then winter came. Snow covered the ground. The grasshopper was cold and had nothing to eat. The ant was warm with a full cupboard.',
      'The grasshopper knocked on the ant\'s door. The ant was kind and shared a little food. "But next year," said the ant, "you carry your own seeds."',
      'The grasshopper learned that there is a time to play and a time to get ready. The next summer it did a bit of both.'
    ]
  },
  {
    title: 'The Crow and the Jug',
    author: 'Aesop (an old tale, told again)',
    shelf: 'Old Tales',
    ages: [4, 9],
    color: '#485460',
    picture: '🐦',
    pages: [
      'A thirsty crow found a jug with a little water at the bottom. The crow poked its beak in, but the water was too low to reach.',
      'The crow tried to tip the jug over. It was too heavy. The crow sat and had a think.',
      'It looked at the jug. It looked at the ground. There was nothing there but dust and a lot of little stones.',
      'Then it picked up a pebble and dropped it in. Plop. And another. Plop. With every pebble, the water came up a little higher.',
      'Plop, plop, plop. At last the water reached the top, and the clever crow had a long, cool drink.',
      'A little thinking can do what pushing and pulling cannot.'
    ]
  },
  {
    title: 'The Planet Made of Jelly',
    author: 'Mythcraft Library',
    shelf: 'Space and Robots',
    ages: [5, 10],
    color: '#00b894',
    picture: '🪐',
    pages: [
      'Far past the last star on the map, there is a planet made of green jelly. Captain Lin landed on it by mistake.',
      'Her rocket went boing. Then it went boing again. It bounced eleven times before it stopped.',
      'Everything on the planet wobbled. The hills wobbled. The trees wobbled. The jelly people wobbled over to say hello.',
      'They showed her their town. The houses wobbled. The roads wobbled. The school had no stairs, because everyone just bounced up to the next floor.',
      'Lunch was jelly, of course. With jelly on the side. And for pudding, a different colour of jelly.',
      'They asked what her planet was made of. "Rock," said Captain Lin. The jelly people gasped. "How do you bounce?" "We do not," she said.',
      'They felt so sorry for her that they gave her a big bowl of planet to take home. It was lime flavour.'
    ]
  },
  {
    title: 'The Robot Who Could Not Stop Dancing',
    author: 'Mythcraft Library',
    shelf: 'Space and Robots',
    ages: [5, 10],
    color: '#575fcf',
    picture: '🕺',
    pages: [
      'Somebody pressed the wrong button on Dot the robot. It was the DANCE button. And then the button fell off.',
      'Dot danced while making toast. Dot danced while walking the dog. Dot danced all the way through a very quiet library.',
      'Dot danced in the bath. Dot danced at the dentist. Dot danced in bed, and the bed did not like it one bit.',
      'The mender tried a spanner. The mender tried a hammer. The mender tried turning Dot off and on again. Dot just did the robot. Obviously.',
      '"I am very tired," said Dot, doing a spin. "Robots do not get tired," said the mender. "This one does," said Dot, doing another.',
      'Then the town had a dance contest. Dot danced for six hours without stopping and won the gold cup.',
      'They found the button the next day, under the sofa. Nobody put it back.'
    ]
  },
  {
    title: 'The Giraffe Who Was Scared of Heights',
    author: 'Mythcraft Library',
    shelf: 'Funny',
    ages: [5, 10],
    color: '#e58e26',
    picture: '🦒',
    pages: [
      'Gerald was a giraffe. Gerald was also scared of heights. This was a problem, because Gerald\'s own head was very high up.',
      'He tried walking with his neck bent down. He bumped into a zebra. He tried walking with his eyes shut. He bumped into the same zebra.',
      'He tried lying down all day. That worked, until he got hungry. All the good leaves were at the top of the tree, and the top of the tree was high.',
      '"Do not look down," said the zebra. "Look out." So Gerald looked out. He could see the river, the hills, and rain coming from far away.',
      'He told everyone to get under a tree. They all stayed dry. After that, Gerald quite liked being tall.',
      'He still will not go on a ladder, though.'
    ]
  },
  {
    title: 'My Teacher Is a Wizard (Probably)',
    author: 'Mythcraft Library',
    shelf: 'Funny',
    ages: [5, 10],
    color: '#4834d4',
    picture: '🧙',
    pages: [
      'I think my teacher is a wizard. Here is my proof.',
      'One. He always knows who is talking, even when he is facing the board. That is a spell.',
      'Two. His cup of tea is never empty. I have watched it all day. Never. Empty.',
      'Three. On Friday the class hamster went missing, and on Monday there was a hamster who looked the same but a bit fatter.',
      'Four. He has a beard, a long coat and a stick for pointing at things. I am just saying.',
      'Five. When he says "I will count to three," everyone is sitting down by two. Nobody knows what happens at three. Nobody wants to.',
      'I asked him if he was a wizard. He said, "Get on with your sums." That is exactly what a wizard would say.'
    ]
  },
  {
    title: 'The Penguin Who Wanted to Fly',
    author: 'Mythcraft Library',
    shelf: 'Animals',
    ages: [4, 9],
    color: '#273c75',
    picture: '🐧',
    pages: [
      'Pim the penguin watched the sea birds fly over the ice. "I have wings too," said Pim. "I am going to fly."',
      'Pim flapped. Nothing. Pim ran and flapped. Nothing. Pim jumped off a snow hill and landed on his tummy.',
      'The sea birds tried to help. "Flap harder," said one. "Think light thoughts," said another. Pim thought about feathers and clouds. He stayed on the ice.',
      'He slid all the way down the hill, off the edge of the ice, and splash, into the sea.',
      'Under the water, Pim flapped his wings. He zoomed. He looped. He raced past the fish, faster than any bird in the sky.',
      'Pim could fly after all. He had just been trying it in the wrong place.'
    ]
  },
  {
    title: 'The Very Small Elephant',
    author: 'Mythcraft Library',
    shelf: 'Animals',
    ages: [4, 9],
    color: '#786fa6',
    picture: '🐘',
    pages: [
      'Nib was the smallest elephant in the herd. She was not much bigger than a dog. The other elephants had to be careful not to sit on her.',
      'She could not reach the high leaves. She could not splash the big splashes. "I am too small to be any use," said Nib.',
      'There were some good things about being small. She could hide behind a bucket. She could have a bath in a puddle. But she did not think those counted.',
      'One day the baby of the herd fell down a narrow hole. The big elephants could only get the tips of their trunks in.',
      'Nib walked right in. She wrapped her trunk around the baby and pulled him out, safe and muddy.',
      'Nobody called her too small after that. They called her Nib the Brave. And they still tried not to sit on her.'
    ]
  },
  {
    title: 'Moo, Baa, Roar!',
    author: 'Mythcraft Library',
    shelf: 'Babies',
    ages: [0, 2],
    color: '#f6b93b',
    picture: '🐮',
    pages: [
      'The cow says MOO!',
      'The sheep says BAA!',
      'The duck says QUACK!',
      'The dragon says ROAR!',
      'And the baby says... YAY!'
    ]
  },
  {
    title: 'Sleepy Stars',
    author: 'Mythcraft Library',
    shelf: 'Babies',
    ages: [0, 2],
    color: '#3c40c6',
    picture: '⭐',
    pages: [
      'One star. Twinkle, twinkle.',
      'Two stars. Blink, blink.',
      'The moon is up. Hello, moon.',
      'The owl says hoo. Hoo, hoo.',
      'Eyes shut. Night night.'
    ]
  },
  {
    title: 'Peekaboo, Dragon!',
    author: 'Mythcraft Library',
    shelf: 'Babies',
    ages: [0, 2],
    color: '#05c46b',
    picture: '🐲',
    pages: [
      'Who is behind the tree?',
      'Peekaboo! It is the dragon.',
      'Who is under the hat?',
      'Peekaboo! It is the dragon.',
      'Who is under the blanket?',
      'Peekaboo! It is YOU!'
    ]
  },
  {
    title: 'Ten Muddy Puddles',
    author: 'Mythcraft Library',
    shelf: 'Little Ones',
    ages: [3, 5],
    color: '#8d6e63',
    picture: '🌧️',
    pages: [
      'It rained all night. In the morning there were ten muddy puddles, and one pair of red wellies.',
      'Splash in puddle one. Splash in puddle two. Splash in puddle three, and the mud goes on your knee.',
      'Puddle four is small. Puddle five is deep. Puddle six has a frog in it, fast asleep.',
      'Jump in seven. Hop in eight. Puddle nine is by the gate.',
      'Puddle ten is the biggest of all. One, two, three... SPLOSH!',
      'Ten muddy puddles, and one muddy you. Time for a bath!'
    ]
  },
  {
    title: 'The Bear Who Lost His Roar',
    author: 'Mythcraft Library',
    shelf: 'Little Ones',
    ages: [3, 5],
    color: '#a0522d',
    picture: '🐻',
    pages: [
      'Bruno the bear woke up and opened his mouth to roar. Out came a squeak.',
      'He looked for his roar under a log. Only a beetle. He looked in the river. Only a fish.',
      'He asked the owl. "Whoo?" said the owl. He asked the snake. "Sssorry," said the snake.',
      'Bruno sat down, very sad. A bee landed right on his nose. It tickled. It tickled a lot.',
      '"Ah... ah... ROAR!" went Bruno. And there it was. His roar had been in his tummy all along.'
    ]
  },
  {
    title: 'Where Is My Other Shoe?',
    author: 'Mythcraft Library',
    shelf: 'Little Ones',
    ages: [3, 5],
    color: '#ff6b81',
    picture: '👟',
    pages: [
      'I have one shoe on. Where is my other shoe?',
      'Is it in the bed? No. That is a teddy.',
      'Is it in the bath? No. That is a duck.',
      'Is it in the fridge? No. That is a cheese. Why would it be in the fridge?',
      'Is it in the dog\'s basket? Yes! And the dog is in it too. Well, his nose is.',
      'Now I have two shoes on. Where is my hat?'
    ]
  },
  {
    title: 'Max and the Midnight Dragon',
    author: 'Mythcraft Library',
    shelf: 'Chapter Books',
    ages: [6, 11],
    color: '#192a56',
    picture: '🌙',
    pages: [
      'Chapter 1: The Noise in the Shed\n\nMax could not sleep. Something in the garden shed was going bump. Not a small bump, like a mouse. A big bump, like a wardrobe falling over.',
      'He put on his slippers, took his torch, and crept down the stairs. The back door creaked. The grass was cold and wet. The shed door was open, just a crack, and something inside was glowing orange.',
      'Max pushed the door. Curled up on the lawnmower, with its tail in a flowerpot, was a dragon. It was the size of a pony, and it was eating his dad\'s garden gloves.',
      'Chapter 2: A Dragon Called Toast\n\n"Those are not food," said Max. The dragon stopped chewing. It looked at the gloves. It looked at Max. Then it burped, and a small flame set fire to a ball of string.',
      'Max stamped the fire out. "You are going to need a name," he said, "and some rules. Rule one: no fire in the shed." The dragon burped again. This time only smoke came out, and it smelled like burnt toast.\n\nSo that was the name sorted.',
      'Toast had a torn wing. Max could see that now. It hung down on one side like a broken umbrella. "Is that why you landed here?" asked Max. Toast put its chin on the floor and made a sad, rumbly sound.',
      'Chapter 3: The Fix\n\nMax was good at fixing things. He had fixed his bike, his sister\'s kite, and once, by mistake, the washing machine. A wing could not be that different from a kite.',
      'He used four lolly sticks, a roll of sticky tape and his second-best scarf. Toast kept very still. When it was done, the dragon opened the wing, slowly, and gave it a careful flap. A watering can fell off the shelf.',
      '"Not in here!" whispered Max. He led Toast out onto the lawn. The moon was high and round. Toast flapped once, twice, and lifted off the grass. Just a little. Then a bit more.',
      'Chapter 4: Midnight\n\nThe church clock struck twelve. Toast looked up at the sky, then back at Max. Max knew what that look meant. It is the same look a dog gives you at the park gate.',
      '"Go on, then," said Max. His voice came out wobbly. Toast leaned down and bumped its warm nose against his head. Then it leapt, and the wind from its wings blew Max\'s hair flat.',
      'In the morning, Dad could not find his gloves. Max said nothing. But on the shed floor there was one shiny green scale, as big as a biscuit. Max keeps it in his sock drawer. And he leaves the shed door open, just a crack, every night.'
    ]
  },
  {
    title: 'The Secret Club in the Shed',
    author: 'Mythcraft Library',
    shelf: 'Chapter Books',
    ages: [6, 11],
    color: '#218c74',
    picture: '🔦',
    pages: [
      'Chapter 1: Three Members\n\nThe club had three members: Ada, her cousin Jo, and a cat called Mister Biscuit, who had not asked to join and did not come to meetings.',
      'Every club needs a secret. The trouble was, they did not have one. "We could make one up," said Jo. "That is cheating," said Ada. "A secret has to be found."',
      'Chapter 2: The Loose Brick\n\nThey looked all over the garden. Under the plant pots. Behind the water butt. Then Ada leaned on the back wall, and one brick moved.',
      'Behind the brick was a tin. Inside the tin was a folded paper, brown at the edges. It said: "To whoever finds this. Count twelve steps from the apple tree, towards the gate. Dig. From the Secret Club, 1975."',
      '"There was a club before us," whispered Jo. "In our garden!" Ada was already counting steps.',
      'Chapter 3: Twelve Steps\n\nThey dug with a trowel and a soup spoon. The hole got deep. Mister Biscuit came to watch, which was the nearest he ever got to a meeting.',
      'Clink. The spoon hit glass. It was a jam jar, sealed with wax. Inside were three marbles, a toy soldier, a badge that said SECRET CLUB, and a second note.',
      'The note said: "Well done. Now it is your turn. Put something in, hide it again, and leave a clue for the next club." At the bottom were three names. One of them was Grandad\'s.',
      'Chapter 4: The Next Clue\n\nThey did not tell Grandad they knew. That was the secret. But at tea, Ada wore the badge, and Grandad looked at it for a long time and then winked.',
      'That night they put in a drawing of Mister Biscuit, a shiny coin and a new note. Then they buried the jar and pushed the brick back in. Somebody will find it one day. Maybe you.'
    ]
  },
  {
    title: 'The Clockmaker\'s Key',
    author: 'Mythcraft Library',
    shelf: 'Big Kids',
    ages: [9, 15],
    color: '#40407a',
    picture: '🗝️',
    pages: [
      'Chapter 1: The Shop That Was Never Open\n\nThere was a clock shop at the end of Farrow Lane that nobody had ever seen open. The sign said BACK IN FIVE MINUTES, and it had said so for as long as Ines could remember. She was twelve. She had walked past it roughly two thousand times.',
      'On the first day of the holidays, the sign was gone. The door stood open a hand\'s width. From inside came ticking: not one clock, but hundreds, and not one of them in time with another.',
      'She should have walked on. She knew that. Instead she pushed the door, and a small brass bell rang, and every clock in the shop stopped at once.',
      'Chapter 2: The Clockmaker\n\n"Ah," said a voice from behind the counter. "That will be the five minutes, then." An old woman stood up, brushing dust from a green apron. She did not look surprised to see a customer. She looked as if she had been expecting this one.',
      '"I need someone with small hands and a steady nerve," she said, and put a key on the counter. It was the length of a finger, and its teeth were cut in the shape of a tiny staircase. "The town clock has been running slow. One minute lost each day for forty years. Do you know how much time that adds up to?"',
      'Ines did the sum. "About ten days." The clockmaker smiled for the first time. "Ten days that this town never had. They are still up there, wound tight inside the mechanism. Somebody has to go up and let them out."',
      'Chapter 3: The Tower\n\nThe stairs inside the clock tower were narrow and turned the wrong way, so that Ines felt she was unscrewing herself from the ground. At the top, the great wheels stood taller than she was, and behind them, where no grown hand could reach, was a keyhole.',
      'She lay flat and stretched. The key went in. It would not turn. She thought of the clockmaker\'s words, a steady nerve, breathed out, and tried again, slowly, the way you turn a page you do not want to tear.',
      'It turned. Somewhere above her a bell began to ring, and did not stop. Through the clock face she saw the town below: the baker\'s blind going up and down, the sun crossing the sky in a few seconds, ten lost days pouring out over the rooftops like water from a bath.',
      'Chapter 4: Five Minutes\n\nWhen it was over, the clock said noon, and for once it was right. Ines climbed down with shaking legs. The shop at the end of Farrow Lane was shut. The sign was back in the window.',
      'But the key was still in her pocket. And when she looked closely at the sign, somebody had crossed out FIVE MINUTES and written, in neat green ink: WHEN NEEDED.'
    ]
  },
  {
    title: 'Signal from Station Nine',
    author: 'Mythcraft Library',
    shelf: 'Big Kids',
    ages: [9, 15],
    color: '#2f3542',
    picture: '📡',
    pages: [
      'Chapter 1: Static\n\nKit\'s job on the survey ship was to listen. Most twelve-year-olds on board had a job, and most jobs were dull. Listening meant sitting in the radio bay for an hour a day, hearing the hiss of empty space, and writing NOTHING in the log.',
      'On day two hundred and six, the hiss changed. Under the static there was a pattern: three short, one long, three short. Kit listened for a full minute before writing anything. Then, for the first time, the log did not say NOTHING.',
      'Chapter 2: The Map Says Empty\n\n"It is coming from Station Nine," said the navigator, frowning at her screen. "Which is a problem, because Station Nine was shut down thirty years ago. There is no power there. There is no one there."',
      '"Then who is sending it?" asked Kit. Nobody answered. The captain looked at the fuel gauge, then at the crew, then at Kit. "Two days off our course," she said. "You heard it. You decide if it is worth it." Kit had never been asked to decide anything bigger than lunch.',
      'Kit thought about what it would be like to send a signal for thirty years and have nobody come. "It is worth it," Kit said.',
      'Chapter 3: The Station\n\nStation Nine turned slowly against the stars, dark except for one small window. They docked. The airlock opened on a corridor full of drifting dust and, at the far end, a light that moved towards them.',
      'It was a maintenance robot, no taller than Kit, with one wheel missing and a cracked solar panel strapped to its back. It had been keeping one room warm, one radio alive, and one plant growing in a coffee cup, for thirty years.',
      '"Message received?" said the robot. Its voice was scratchy from lack of use. "Message received," said Kit. The robot\'s light flickered, which might have been a fault, or might have been something else. "Then my task is complete," it said. "What is my next task?"',
      'Chapter 4: The Log\n\nThe robot has a new wheel now, and a job in the radio bay. It is very good at listening. The plant lives on the windowsill next to it, in a proper pot.',
      'That night, Kit\'s log entry was the longest anyone on the ship had ever written. It ended: "Day 206. Not nothing."'
    ]
  },
  {
    title: 'The Lighthouse Keeper\'s Last Winter',
    author: 'Mythcraft Library',
    shelf: 'Quiet Stories',
    ages: [7, 120],
    color: '#353b48',
    picture: '🗼',
    pages: [
      'The letter from the harbour board came in October. It was polite, and brief, and it said that from the first of March the light at Corran Point would be automatic. A man would come in the spring to fit the new lamp. Mr Hale\'s service was noted with gratitude.',
      'Thirty-one years he had climbed the stairs at dusk. One hundred and twelve steps; he had stopped counting somewhere in the second year and started again in the thirtieth, the way you look hard at a room you are about to leave.',
      'He had expected to be angry. Instead he found himself noticing things. The particular green of the sea before snow. The way the brass rail was worn pale in one place, at the height of his own hand, and in another, lower down, where some keeper before him had been a shorter man.',
      'In January a trawler lost its engine off the point, in fog so thick the beam seemed to stop a yard from the glass. He rang the bell by hand for six hours, until the skipper\'s voice came up from the rocks, cursing cheerfully, alive. Nobody would write that down. The new lamp would not need to know.',
      'On the last night of February he lit the lamp, polished the lens although it was clean, and sat with a mug of tea going cold. He thought he would feel like a man being replaced. He felt, to his surprise, like a man handing something on.',
      'The engineer came on the first of March, a young woman with a toolbox and a flask. He showed her the stairs. On the way up, without seeming to notice, she put her hand on the rail exactly where the brass was worn.'
    ]
  },
  {
    title: 'How to Do Nothing on a Sunday',
    author: 'Mythcraft Library',
    shelf: 'Quiet Stories',
    ages: [7, 120],
    color: '#cc8e35',
    picture: '☕',
    pages: [
      'Doing nothing is harder than it looks. Anyone can fail to do things; that is called a Monday. Doing nothing on purpose takes planning.',
      'First, tell no one. The moment you announce a free Sunday, somebody will need a wardrobe moved. A free day is like a parking space: say it out loud and it is gone.',
      'Second, put the phone in another room. Not on silent. In another room, ideally one with a door, ideally a door that sticks. You will go to check it eleven times. This is normal. By the twelfth you will have forgotten why you wanted to.',
      'Third, expect guilt at about eleven o\'clock. It arrives looking like a good idea: "I could just sort the cupboard under the stairs." Do not sort the cupboard. The cupboard has waited four years. It can manage one more Sunday.',
      'By mid-afternoon something odd happens. You notice the light moving across the wall. You finish a cup of tea while it is still hot. You have a thought, an actual unhurried thought, and you follow it all the way to the end.',
      'That is the whole trick. It is not that nothing happens. It is that, for once, you are there when it does.'
    ]
  },
  {
    title: 'The Allotment',
    author: 'Mythcraft Library',
    shelf: 'Quiet Stories',
    ages: [7, 120],
    color: '#44693d',
    picture: '🌱',
    pages: [
      'When Mirela\'s father died he left her a watch that did not work, a great many jam jars, and plot 14 at the Fenwick Road allotments. She had not known he had it. She lived two hundred miles away and had never grown anything but tired.',
      'She went meaning to hand back the key. It was March. The plot was a rectangle of mud with a shed at one end, and in the shed, on a nail, hung a notebook in his square handwriting. Broad beans, row 2, sown 4 Nov. Mice had the first lot. Try again.',
      'Thirty years of it. Frosts, slugs, a note that said only "Blight. Damn." And among the beans and the weather, without any change of tone: "M\'s exam results today. Clever girl." "M rang. Sounded tired." "M\'s birthday. Did not ring, did not want to be a nuisance."',
      'She sat on an upturned bucket for a long time. Then, because the notebook said that the first week of March was the time for it, and because she did not know what else to do with her hands, she found the seed tin and sowed a row of broad beans.',
      'The man on plot 15 told her she had put them in too deep. He was right. He also brought her a flask of tea and said her father had talked about her every Saturday for thirty years, and that it had been, frankly, a bit much.',
      'She did not hand back the key. The beans came up in April, crooked and too close together. She wrote it in the notebook, under his last entry, in handwriting she noticed was not so different from his: "Row 2. Up at last. Try again."'
    ]
  },
  {
    title: 'Alice\'s Adventures in Wonderland',
    author: 'Lewis Carroll',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#2e86de',
    picture: '🐇',
    long: 'alice',
    pageCount: 247
  },
  {
    title: 'The Wonderful Wizard of Oz',
    author: 'L. Frank Baum',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#10ac84',
    picture: '🌪️',
    long: 'oz',
    pageCount: 367
  },
  {
    title: 'The Wind in the Willows',
    author: 'Kenneth Grahame',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#6a8f3a',
    picture: '🐸',
    long: 'willows',
    pageCount: 546
  },
  {
    title: 'Black Beauty',
    author: 'Anna Sewell',
    shelf: 'Long Chapter Books',
    ages: [7, 14],
    color: '#2d3436',
    picture: '🐴',
    long: 'blackbeauty',
    pageCount: 573
  },
  {
    title: 'Treasure Island',
    author: 'Robert Louis Stevenson',
    shelf: 'Long Chapter Books',
    ages: [9, 120],
    color: '#b9770e',
    picture: '🏝️',
    long: 'treasure',
    pageCount: 665
  },
  {
    title: 'The Adventures of Sherlock Holmes',
    author: 'Arthur Conan Doyle',
    shelf: 'Long Chapter Books',
    ages: [9, 120],
    color: '#4b4b4b',
    picture: '🔎',
    long: 'sherlock',
    pageCount: 960
  },
  {
    title: 'Three Men in a Boat',
    author: 'Jerome K. Jerome',
    shelf: 'Long Chapter Books',
    ages: [7, 120],
    color: '#1289a7',
    picture: '🛶',
    long: 'threemen',
    pageCount: 662
  },
  {
    title: 'Through the Looking-Glass',
    author: 'Lewis Carroll',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#5f27cd',
    picture: '♟️',
    long: 'lookingglass',
    pageCount: 272
  },
  {
    title: 'The Marvelous Land of Oz',
    author: 'L. Frank Baum',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#e67e22',
    picture: '🎃',
    long: 'landofoz',
    pageCount: 389
  },
  {
    title: 'The Book of Dragons',
    author: 'E. Nesbit',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#c23616',
    picture: '🐉',
    long: 'dragons',
    pageCount: 387
  },
  {
    title: 'The Princess and the Goblin',
    author: 'George MacDonald',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#833471',
    picture: '👸',
    long: 'goblin',
    pageCount: 472
  },
  {
    title: 'The Adventures of Pinocchio',
    author: 'Carlo Collodi',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#cd6133',
    picture: '🤥',
    long: 'pinocchio',
    pageCount: 374
  },
  {
    title: 'Heidi',
    author: 'Johanna Spyri',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#3b8d5a',
    picture: '🏔️',
    long: 'heidi',
    pageCount: 879
  },
  {
    title: 'The Railway Children',
    author: 'E. Nesbit',
    shelf: 'Long Chapter Books',
    ages: [7, 14],
    color: '#535c68',
    picture: '🚂',
    long: 'railway',
    pageCount: 547
  },
  {
    title: 'A Little Princess',
    author: 'Frances Hodgson Burnett',
    shelf: 'Long Chapter Books',
    ages: [7, 14],
    color: '#d6a2e8',
    picture: '👑',
    long: 'littleprincess',
    pageCount: 624
  },
  {
    title: 'Anne of Green Gables',
    author: 'L. M. Montgomery',
    shelf: 'Long Chapter Books',
    ages: [8, 120],
    color: '#009432',
    picture: '🌳',
    long: 'anne',
    pageCount: 979
  },
  {
    title: 'Around the World in Eighty Days',
    author: 'Jules Verne',
    shelf: 'Long Chapter Books',
    ages: [9, 120],
    color: '#1b9cfc',
    picture: '🌍',
    long: 'eightydays',
    pageCount: 591
  },
  {
    title: 'Persuasion',
    author: 'Jane Austen',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#b56576',
    picture: '💌',
    long: 'persuasion',
    pageCount: 774
  },
  {
    title: 'Jane Eyre',
    author: 'Charlotte Brontë',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#4a4e69',
    picture: '🕯️',
    long: 'janeeyre',
    pageCount: 1713
  },
  {
    title: 'Great Expectations',
    author: 'Charles Dickens',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#3d405b',
    picture: '⚓',
    long: 'greatexpectations',
    pageCount: 1712
  },
  {
    title: 'The Time Machine',
    author: 'H. G. Wells',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#b5651d',
    picture: '⏳',
    long: 'timemachine',
    pageCount: 267
  },
  {
    title: 'The War of the Worlds',
    author: 'H. G. Wells',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#9b2226',
    picture: '👽',
    long: 'warofworlds',
    pageCount: 573
  },
  {
    title: 'The Hound of the Baskervilles',
    author: 'Arthur Conan Doyle',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#283618',
    picture: '🐕',
    long: 'hound',
    pageCount: 540
  },
  {
    title: 'Ozma of Oz',
    author: 'L. Frank Baum',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#00a8a8',
    picture: '🐔',
    long: 'ozma',
    pageCount: 362
  },
  {
    title: 'Dorothy and the Wizard in Oz',
    author: 'L. Frank Baum',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#7d5fff',
    picture: '🎈',
    long: 'dorothywizard',
    pageCount: 386
  },
  {
    title: 'The Emerald City of Oz',
    author: 'L. Frank Baum',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#079992',
    picture: '💎',
    long: 'emeraldcity',
    pageCount: 503
  },
  {
    title: 'The Princess and Curdie',
    author: 'George MacDonald',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#6f1e51',
    picture: '⛏️',
    long: 'curdie',
    pageCount: 513
  },
  {
    title: 'At the Back of the North Wind',
    author: 'George MacDonald',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#3867d6',
    picture: '🌬️',
    long: 'northwind',
    pageCount: 302
  },
  {
    title: 'The Enchanted Castle',
    author: 'E. Nesbit',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#8854d0',
    picture: '🏰',
    long: 'enchantedcastle',
    pageCount: 628
  },
  {
    title: 'Five Little Peppers and How They Grew',
    author: 'Margaret Sidney',
    shelf: 'Long Chapter Books',
    ages: [6, 14],
    color: '#eb3b5a',
    picture: '🏠',
    long: 'peppers',
    pageCount: 632
  },
  {
    title: 'What Katy Did',
    author: 'Susan Coolidge',
    shelf: 'Long Chapter Books',
    ages: [7, 14],
    color: '#fa8231',
    picture: '🌼',
    long: 'katy',
    pageCount: 464
  },
  {
    title: 'Pollyanna',
    author: 'Eleanor H. Porter',
    shelf: 'Long Chapter Books',
    ages: [7, 14],
    color: '#f7b731',
    picture: '😊',
    long: 'pollyanna',
    pageCount: 523
  },
  {
    title: 'Rebecca of Sunnybrook Farm',
    author: 'Kate Douglas Wiggin',
    shelf: 'Long Chapter Books',
    ages: [8, 14],
    color: '#20bf6b',
    picture: '🌻',
    long: 'rebecca',
    pageCount: 571
  },
  {
    title: 'Hans Brinker, or The Silver Skates',
    author: 'Mary Mapes Dodge',
    shelf: 'Long Chapter Books',
    ages: [8, 14],
    color: '#4b7bec',
    picture: '⛸️',
    long: 'hansbrinker',
    pageCount: 781
  },
  {
    title: 'The Merry Adventures of Robin Hood',
    author: 'Howard Pyle',
    shelf: 'Long Chapter Books',
    ages: [8, 120],
    color: '#1e8449',
    picture: '🏹',
    long: 'robinhood',
    pageCount: 1053
  },
  {
    title: 'A Christmas Carol',
    author: 'Charles Dickens',
    shelf: 'Long Chapter Books',
    ages: [8, 120],
    color: '#a93226',
    picture: '🎄',
    long: 'christmascarol',
    pageCount: 263
  },
  {
    title: 'Anne of Avonlea',
    author: 'L. M. Montgomery',
    shelf: 'Long Chapter Books',
    ages: [8, 120],
    color: '#16a085',
    picture: '🍎',
    long: 'avonlea',
    pageCount: 870
  },
  {
    title: 'Anne of the Island',
    author: 'L. M. Montgomery',
    shelf: 'Long Chapter Books',
    ages: [10, 120],
    color: '#148f77',
    picture: '🏝️',
    long: 'anneisland',
    pageCount: 724
  },
  {
    title: 'Little Women',
    author: 'Louisa May Alcott',
    shelf: 'Long Chapter Books',
    ages: [9, 120],
    color: '#af7ac5',
    picture: '👭',
    long: 'littlewomen',
    pageCount: 1718
  },
  {
    title: 'The Return of Sherlock Holmes',
    author: 'Arthur Conan Doyle',
    shelf: 'Long Chapter Books',
    ages: [9, 120],
    color: '#515a5a',
    picture: '🕵️',
    long: 'returnsherlock',
    pageCount: 1043
  },
  {
    title: 'Kidnapped',
    author: 'Robert Louis Stevenson',
    shelf: 'Long Chapter Books',
    ages: [10, 120],
    color: '#935116',
    picture: '⛵',
    long: 'kidnapped',
    pageCount: 748
  },
  {
    title: 'Twenty Thousand Leagues Under the Sea',
    author: 'Jules Verne',
    shelf: 'Long Chapter Books',
    ages: [10, 120],
    color: '#1a5276',
    picture: '🐙',
    long: 'leagues',
    pageCount: 982
  },
  {
    title: 'A Journey to the Centre of the Earth',
    author: 'Jules Verne',
    shelf: 'Long Chapter Books',
    ages: [10, 120],
    color: '#784212',
    picture: '🌋',
    long: 'centreearth',
    pageCount: 818
  },
  {
    title: 'The Call of the Wild',
    author: 'Jack London',
    shelf: 'Long Chapter Books',
    ages: [10, 120],
    color: '#5d6d7e',
    picture: '🐺',
    long: 'callwild',
    pageCount: 259
  },
  {
    title: 'Andersen\'s Fairy Tales',
    author: 'Hans Christian Andersen',
    shelf: 'Fairy Tales',
    ages: [6, 120],
    color: '#d4ac0d',
    picture: '🦢',
    long: 'andersen',
    pageCount: 536
  },
  {
    title: 'The Blue Fairy Book',
    author: 'Andrew Lang',
    shelf: 'Fairy Tales',
    ages: [6, 120],
    color: '#2874a6',
    picture: '🧚',
    long: 'bluefairy',
    pageCount: 1298
  },
  {
    title: 'The Light Princess',
    author: 'George MacDonald',
    shelf: 'Fairy Tales',
    ages: [6, 120],
    color: '#f1948a',
    picture: '🪶',
    long: 'lightprincess',
    pageCount: 136
  },
  {
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#a569bd',
    picture: '💃',
    long: 'pride',
    pageCount: 1149
  },
  {
    title: 'Sense and Sensibility',
    author: 'Jane Austen',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#7fb3d5',
    picture: '🎹',
    long: 'sense',
    pageCount: 1118
  },
  {
    title: 'Emma',
    author: 'Jane Austen',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#f5b041',
    picture: '💐',
    long: 'emma',
    pageCount: 1489
  },
  {
    title: 'Wuthering Heights',
    author: 'Emily Brontë',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#34495e',
    picture: '🌫️',
    long: 'wuthering',
    pageCount: 1070
  },
  {
    title: 'A Tale of Two Cities',
    author: 'Charles Dickens',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#922b21',
    picture: '🗼',
    long: 'twocities',
    pageCount: 166
  },
  {
    title: 'The Invisible Man',
    author: 'H. G. Wells',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#85929e',
    picture: '🕶️',
    long: 'invisibleman',
    pageCount: 446
  },
  {
    title: 'Three Men on the Bummel',
    author: 'Jerome K. Jerome',
    shelf: 'Grown-Ups',
    ages: [14, 120],
    color: '#1abc9c',
    picture: '🚲',
    long: 'bummel',
    pageCount: 610
  }
];
