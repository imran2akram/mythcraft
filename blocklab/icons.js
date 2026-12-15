// Block Lab: our own small line icons (24 x 24, drawn with the current text colour). Nothing here is copied from anywhere.
const P = {
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  eraser: '<path d="M4 15l8-9 8 7-5 5H8z"/><path d="M9 19h11"/>',
  fill: '<path d="M5 12l6-7 7 7-6 6z"/><path d="M19 15c1 1.5 1.5 2.5 1.5 3.3a1.5 1.5 0 01-3 0c0-.8.5-1.8 1.5-3.3z"/>',
  line: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.5"/><circle cx="19" cy="5" r="1.5"/>',
  rect: '<rect x="4.5" y="6.5" width="15" height="11" rx="1"/>',
  circle: '<circle cx="12" cy="12" r="7.5"/>',
  text: '<path d="M6 7V5h12v2"/><path d="M12 5v14"/><path d="M9.5 19h5"/>',
  select: '<rect x="4.5" y="4.5" width="15" height="15" stroke-dasharray="3 2.5"/><path d="M11 11l6 2-2.5 1.5L13 17z"/>',
  flipH: '<path d="M12 4v16" stroke-dasharray="2 2"/><path d="M9 7L4 17h5z"/><path d="M15 7l5 10h-5z"/>',
  flipV: '<path d="M4 12h16" stroke-dasharray="2 2"/><path d="M7 9l10-5v5z"/><path d="M7 15l10 5v-5z"/>',
  undo: '<path d="M9 7L5 11l4 4"/><path d="M5 11h9a5 5 0 010 10h-3"/>',
  redo: '<path d="M15 7l4 4-4 4"/><path d="M19 11h-9a5 5 0 000 10h3"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0"/><path d="M12 18v3"/>',
  trash: '<path d="M5 7h14"/><path d="M9 7V4.5h6V7"/><path d="M7 7l1 13h8l1-13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  speaker: '<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 9a4 4 0 010 6"/><path d="M18.5 6.5a7.5 7.5 0 010 11"/>',
  stage: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M3.5 15l5-4 4 3 3-2 5 3"/>',
  small: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><rect x="6.5" y="8.5" width="6" height="5" rx="1" fill="currentColor"/>',
  large: '<rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M7 8h4M7 8v4M17 16h-4M17 16v-4"/>',
  world: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',
  send: '<path d="M4 12L20 5l-5 15-3-6z"/><path d="M12 14l8-9"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 00-1.5-1.5H6A1.5 1.5 0 004.5 6v8A1.5 1.5 0 006 15.5h2.5"/>',
  turbo: '<path d="M13 3L5 13h6l-1 8 8-11h-6z"/>',
};
export function icon(name, size = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', String(size)); s.setAttribute('height', String(size));
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  s.classList.add('ico');
  s.innerHTML = P[name] || ''; // fixed strings from this file only
  return s;
}
