// Magic Maker: type a topic, pick a thing, and it makes it.
// The facts come from Simple English Wikipedia.

// The list of things the app can make. Each one has a name and a recipe.
const things = [
  { name: 'Slideshow', recipe: makeSlideshow },
  { name: 'Poster', recipe: makePoster },
  { name: 'Fact cards', recipe: makeFactCards },
];

// The colours used for slides and cards, one after another.
const colours = ['#ff004d', '#29adff', '#00a651', '#ff77a8', '#ab5236', '#7e2553'];

// How many facts go in each thing.
const slideshowFacts = 5;
const posterFacts = 3;
const cardFacts = 6;

let picked = things[0];

const topicBox = document.getElementById('topic');
const choices = document.getElementById('choices');
const message = document.getElementById('message');
const result = document.getElementById('result');

// Make one button for every thing in the list.
for (const thing of things) {
  const button = document.createElement('button');
  button.textContent = thing.name;
  button.onclick = () => {
    picked = thing;
    showPicked();
  };
  choices.append(button);
}
showPicked();

function showPicked() {
  for (const button of choices.children) {
    button.classList.toggle('picked', button.textContent === picked.name);
  }
}

document.getElementById('make').onclick = make;
topicBox.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') make();
});

async function make() {
  const topic = topicBox.value.trim() || topicBox.placeholder;
  result.replaceChildren();
  message.textContent = 'Making your ' + picked.name.toLowerCase() + '...';
  try {
    const page = await lookUp(topic);
    if (!page || page.facts.length === 0) {
      message.textContent = 'Hmm, I could not find anything about "' + topic + '". Try another topic!';
      return;
    }
    message.textContent = '';
    picked.recipe(page);
    result.append(el('div', 'credit', 'Facts and picture from Simple English Wikipedia: ' + page.title));
  } catch (error) {
    message.textContent = 'Oops, I could not reach the fact library. Is the internet on?';
  }
}

// Ask Simple English Wikipedia about the topic.
async function lookUp(topic) {
  const url = 'https://simple.wikipedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', origin: '*',
    generator: 'search', gsrsearch: topic, gsrlimit: '1',
    prop: 'extracts|pageimages', explaintext: '1', exsectionformat: 'plain',
    piprop: 'thumbnail', pithumbsize: '800',
  });
  const answer = await (await fetch(url)).json();
  const pages = answer.query ? Object.values(answer.query.pages) : [];
  if (pages.length === 0) return null;
  const page = pages[0];
  return {
    title: page.title,
    picture: page.thumbnail ? page.thumbnail.source : null,
    facts: findFacts(page.extract || ''),
  };
}

// Chop the long text into short sentences we can use as facts.
function findFacts(text) {
  const facts = [];
  for (const line of text.split('\n')) {
    if (!line.includes('.')) continue; // a heading, not a sentence
    for (const sentence of line.split(/(?<=[.!?])\s+(?=[A-Z"])/)) {
      const fact = sentence.replace(/\s*\([^)]*\)/g, '').trim();
      if (fact.length >= 30 && fact.length <= 200) facts.push(fact);
    }
  }
  return facts;
}

// A little helper: make a page element with a class and some words in it.
function el(tag, className, words) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (words) element.textContent = words;
  return element;
}

function picture(page) {
  if (!page.picture) return '';
  const img = el('img');
  img.src = page.picture;
  img.alt = page.title;
  return img;
}

function makeSlideshow(page) {
  // Build all the slides first: a title, some facts, then The End.
  const slides = [];
  const first = el('div', 'slide');
  first.append(el('h2', '', page.title), picture(page));
  slides.push(first);
  for (const fact of page.facts.slice(0, slideshowFacts)) {
    const slide = el('div', 'slide');
    slide.append(el('p', '', fact));
    slides.push(slide);
  }
  const last = el('div', 'slide');
  last.append(el('h2', '', 'The End'), el('p', '', 'Thank you for watching!'));
  slides.push(last);
  slides.forEach((slide, i) => { slide.style.background = colours[i % colours.length]; });

  let now = 0; // which slide we are on
  const stage = el('div');
  const back = el('button', '', 'Back');
  const next = el('button', '', 'Next');
  const counter = el('span');
  const buttons = el('div', 'slide-buttons');
  buttons.append(back, counter, next);

  function show() {
    stage.replaceChildren(slides[now]);
    counter.textContent = (now + 1) + ' / ' + slides.length;
    back.disabled = now === 0;
    next.disabled = now === slides.length - 1;
  }
  back.onclick = () => { if (now > 0) { now = now - 1; show(); } };
  next.onclick = () => { if (now < slides.length - 1) { now = now + 1; show(); } };
  document.onkeydown = (event) => {
    if (event.target === topicBox) return;
    if (event.key === 'ArrowRight') next.onclick();
    if (event.key === 'ArrowLeft') back.onclick();
  };

  show();
  result.append(stage, buttons);
}

function makePoster(page) {
  const poster = el('div', 'poster');
  poster.append(el('h2', '', page.title), picture(page));
  for (const fact of page.facts.slice(0, posterFacts)) {
    poster.append(el('p', '', fact));
  }
  result.append(poster);
}

function makeFactCards(page) {
  const cards = el('div', 'cards');
  page.facts.slice(0, cardFacts).forEach((fact, i) => {
    const card = el('div', 'card');
    card.style.background = colours[i % colours.length];
    card.append(el('b', '', 'Did you know?'), fact);
    cards.append(card);
  });
  result.append(cards);
}
