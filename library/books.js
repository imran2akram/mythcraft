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
  }
];
