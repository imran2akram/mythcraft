// Block Lab: the Sounds tab. Every sprite and the Stage have their own sounds: built-in ones (made with WebAudio) and recordings from the mic.
import { el } from './dom.js';
import { icon } from './icons.js';
import { LIB_SOUNDS, MAX_SOUND_CHARS, MAX_SOUNDS, speechText, MAX_SPEECH_CHARS } from './projdata.js';
import { playSound, stopAllSounds } from './sound.js';

const MAX_REC_SECS = 10;

export function createSoundsTab(root, app) {
  let rec = null; // { stream, recorder, chunks, t0, timer, tick }
  let draft = null; // { kind:'rec', data, secs } or { kind:'speech' }
  let micBlocked = false;
  let dict = null; // the dictation capability, when this page can use it
  let saying = false;
  let typing = false;
  const locked = () => !!app.readOnly;
  const title = el('h2');
  const status = el('p', { class: 'muted', role: 'status', 'aria-live': 'polite' });
  const list = el('div', { class: 'sound-list', role: 'list' });
  const lib = el('div', { class: 'row wrap' });
  const recBtn = el('button', { class: 'btn primary big-rec', type: 'button', id: 'recBtn' });
  const typeBtn = el('button', { class: 'btn', type: 'button', id: 'typeBtn', onclick: () => startTyping() }, '⌨️ Type it');
  // the sound being made: shown until the child presses Done
  const draftBox = el('div', { class: 'draft', id: 'draftBox', hidden: true });
  const draftText = el('input', { class: 'text-input', type: 'text', id: 'draftText', maxlength: String(MAX_SPEECH_CHARS), placeholder: 'Type the words here', 'aria-label': 'Words to say' });
  const singBox = el('input', { type: 'checkbox', id: 'singIt' });
  const voiceSel = el('select', { class: 'text-input', id: 'voiceSel', 'aria-label': 'Voice' },
    el('option', { value: '0.7', text: 'Low voice' }), el('option', { value: '1', text: 'Normal voice', selected: true }), el('option', { value: '1.5', text: 'High voice' }));
  const speechRow = el('div', { class: 'row wrap' }, draftText, el('label', { class: 'row' }, singBox, ' 🎵 Sing it'), voiceSel);
  const previewBtn = el('button', { class: 'btn', type: 'button', id: 'draftPlay' }, icon('play', 18), ' Play');
  const doneBtn = el('button', { class: 'btn primary', type: 'button', id: 'draftDone' }, '✅ Done');
  const againBtn = el('button', { class: 'btn', type: 'button', id: 'draftAgain' }, 'Try again');
  draftBox.append(el('h3', { text: 'Your new sound' }), speechRow, el('div', { class: 'row wrap' }, previewBtn, doneBtn, againBtn));
  const stopBtn = el('button', { class: 'btn', type: 'button', onclick: () => { stopAllSounds(); } }, icon('stop', 18), ' Stop sounds');

  for (const s of LIB_SOUNDS) {
    lib.append(el('button', { class: 'btn', type: 'button', 'data-lib': s.id, onclick: () => addLib(s) }, icon('plus', 16), ' ' + s.name));
  }
  root.append(el('section', { class: 'card sound-card' },
    title,
    el('h3', { text: 'Add a sound' }), lib,
    el('h3', { text: 'Make your own sound' }), el('div', { class: 'row wrap' }, recBtn, typeBtn, stopBtn), status, draftBox,
    el('h3', { text: 'Your sounds' }), list));

  const sounds = () => { const t = app.target(); if (!t.sounds) t.sounds = []; return t.sounds; };
  const uniq = (base) => {
    const names = new Set(sounds().map((s) => s.name));
    if (!names.has(base)) return base;
    for (let i = 2; i < 100; i++) if (!names.has(base + ' ' + i)) return base + ' ' + i;
    return base + ' x';
  };
  function addLib(s) {
    if (locked() || sounds().length >= MAX_SOUNDS) return;
    sounds().push({ name: uniq(s.name), kind: 'lib', id: s.id });
    playSound({ kind: 'lib', id: s.id }, 0.3, 0);
    app.changed(); render();
  }

  function render() {
    if (!app.project) return;
    const t = app.target();
    title.textContent = 'Sounds for ' + t.name;
    list.textContent = '';
    const all = sounds();
    if (!all.length) list.append(el('p', { class: 'muted', text: 'No sounds yet. Add one above.' }));
    all.forEach((s, i) => {
      const nm = el('input', { class: 'text-input', type: 'text', maxlength: '30', value: s.name, 'aria-label': 'Sound name' });
      nm.addEventListener('change', () => {
        if (locked()) { nm.value = s.name; return; }
        const v = nm.value.trim().slice(0, 30) || s.name;
        s.name = all.some((o, j) => j !== i && o.name === v) ? uniq(v) : v;
        nm.value = s.name; app.changed();
      });
      const missing = s.kind === 'rec' && !s.data;
      list.append(el('div', { class: 'sound-row', role: 'listitem' },
        el('button', { class: 'btn icon-btn', type: 'button', 'aria-label': 'Play ' + s.name, disabled: missing, onclick: () => playSound(s, 0.3, 0) }, icon('play', 20)),
        el('span', { class: 'sound-kind', title: s.kind === 'rec' ? 'Recorded' : s.kind === 'speech' ? 'Spoken' : 'Built in' }, icon(s.kind === 'lib' ? 'speaker' : 'mic', 18)),
        nm,
        el('span', { class: 'muted', text: missing ? 'too big to share' : s.kind === 'speech' ? '"' + s.text.slice(0, 24) + (s.text.length > 24 ? '…' : '') + '"' : (s.secs || (LIB_SOUNDS.find((l) => l.id === s.id) || {}).secs || 0).toFixed(1) + 's' }),
        el('button', { class: 'btn icon-btn danger', type: 'button', 'aria-label': 'Delete ' + s.name, onclick: () => { if (locked()) return; all.splice(i, 1); app.changed(); render(); } }, icon('trash', 20))));
    });
    renderRec();
  }
  function renderRec() {
    recBtn.textContent = '';
    const listening = !!rec || saying;
    if (listening) recBtn.append('⏹ Stop');
    else recBtn.append('🎤 ' + (micBlocked && dict ? 'Say it' : 'Record'));
    recBtn.setAttribute('aria-pressed', String(listening));
    recBtn.disabled = locked() || (micBlocked && !dict && !listening);
    typeBtn.disabled = locked() || listening;
    recBtn.hidden = micBlocked && !dict && !listening;
    draftBox.hidden = !draft;
    if (draft) {
      const speech = draft.kind === 'speech';
      speechRow.hidden = !speech;
      if (speech && document.activeElement !== draftText) draftText.value = draft.text || '';
      doneBtn.disabled = speech ? !speechText(draft.text) : false;
      previewBtn.disabled = doneBtn.disabled;
    }
  }

  // ----- recording: the browser asks the person for the microphone -----
  async function startRec() {
    if (locked() || rec) return;
    if (sounds().length >= MAX_SOUNDS) { status.textContent = 'Too many sounds on this one. Delete one first.'; return; }
    status.textContent = 'Asking for the microphone…';
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { micGone(e); return; }
    let recorder;
    try { recorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }); } catch (e) { try { recorder = new MediaRecorder(stream); } catch (e2) { stream.getTracks().forEach((t) => t.stop()); micGone(e2); return; } }
    rec = { stream, recorder, chunks: [], t0: Date.now(), timer: 0, tick: 0, target: app.target() };
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) rec.chunks.push(e.data); };
    recorder.onstop = finish;
    recorder.start();
    rec.timer = setTimeout(stopRec, MAX_REC_SECS * 1000);
    rec.tick = setInterval(() => { status.textContent = `Recording… ${((Date.now() - rec.t0) / 1000).toFixed(0)}s (up to ${MAX_REC_SECS}s)`; }, 250);
    status.textContent = 'Recording…';
    render();
  }
  function stopRec() { if (rec && rec.recorder.state !== 'inactive') rec.recorder.stop(); }
  function finish() {
    const r = rec; rec = null;
    if (!r) return;
    clearTimeout(r.timer); clearInterval(r.tick);
    r.stream.getTracks().forEach((t) => t.stop());
    const secs = Math.min(MAX_REC_SECS, (Date.now() - r.t0) / 1000);
    const blob = new Blob(r.chunks, { type: (r.recorder.mimeType || 'audio/webm') });
    const fr = new FileReader();
    fr.onload = () => {
      const data = String(fr.result || '').replace(/^data:([^;,]*)(;codecs=[^;,]*)?/, (m, t) => 'data:' + (t || 'audio/webm'));
      if (data.length > MAX_SOUND_CHARS) { status.textContent = 'That recording is too big (the limit is about 300 KB). Try a shorter one.'; render(); return; }
      draft = { kind: 'rec', data, secs: Math.round(secs * 10) / 10, target: r.target };
      status.textContent = 'Listen, then press Done to keep it.';
      render();
    };
    fr.onerror = () => { status.textContent = 'I could not save that recording.'; render(); };
    fr.readAsDataURL(blob);
    render();
  }
  // the microphone is not allowed here (or missing): use "Say it" (dictation), else typing
  function micGone() {
    micBlocked = true;
    if (dict) status.textContent = 'The microphone is not allowed here, so press 🎤 Say it and talk instead.';
    else { status.textContent = 'This page cannot use the microphone. Type the words instead.'; startTyping(); }
    render();
  }
  function startTyping() {
    if (locked()) return;
    typing = true;
    draft = { kind: 'speech', text: '', voice: { pitch: 1, rate: 1 }, sing: false, target: app.target() };
    status.textContent = 'Type what the sound should say, then press Done.';
    render(); draftText.focus();
  }
  // "Say it": start() must run inside the tap, before anything is awaited
  function startSaying() {
    if (!dict || saying) return;
    draft = { kind: 'speech', text: '', voice: { pitch: 1, rate: 1 }, sing: false, target: app.target() };
    saying = true; status.textContent = 'Listening… say something, then press Stop.';
    let p;
    try { p = dict.start(); } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).catch((e) => {
      saying = false;
      const code = e && e.code;
      if (!draft || !draft.text) draft = null;
      if (code === 'not_granted' || code === 'unavailable') { dict = null; status.textContent = 'Talking is not allowed here. Type the words instead.'; startTyping(); return; }
      status.textContent = code === 'dismissed' ? 'No problem. Press Record when you are ready.' : 'I could not listen. Try again, or type it.';
      render();
    });
    render();
  }
  recBtn.addEventListener('click', () => {
    if (locked()) return;
    if (rec) { stopRec(); return; }
    if (saying) { dict.stop(); return; }
    if (draft && draft.kind === 'rec') draft = null;
    if (micBlocked && dict) { startSaying(); return; }
    startRec();
  });
  // dictation, when this page has it (it is an optional extra)
  try {
    if (window.claude && typeof window.claude.use === 'function') {
      Promise.resolve(window.claude.use('dictation')).then((d) => {
        if (!d) return;
        dict = d;
        d.onPartial((e) => { if (saying && e.text) status.textContent = 'Listening… ' + e.text; });
        d.onFinal((e) => { if (draft && draft.kind === 'speech') { draft.text = speechText(((draft.text || '') + (e.text || ''))); draftText.value = draft.text; render(); } });
        d.onState((e) => {
          if (e.state === 'idle' && saying) {
            saying = false;
            if (draft && !speechText(draft.text)) { draft = null; status.textContent = 'I did not hear anything. Try again, or type it.'; } else status.textContent = 'Listen, then press Done to keep it.';
          }
          render();
        });
        render();
      }).catch(() => {});
    }
  } catch (e) { /* no dictation is fine */ }
  // if the page is told it may not use the microphone, go straight to "Say it"
  try { const fp = document.featurePolicy; if (fp && fp.allowsFeature && !fp.allowsFeature('microphone')) micBlocked = true; } catch (e) { /* ignore */ }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder !== 'function') micBlocked = true;

  const draftSound = () => {
    if (!draft) return null;
    if (draft.kind === 'rec') return { name: 'x', kind: 'rec', secs: draft.secs, data: draft.data };
    return { name: 'x', kind: 'speech', text: speechText(draft.text), voice: { pitch: Number(voiceSel.value) || 1, rate: 1 }, sing: singBox.checked };
  };
  draftText.addEventListener('input', () => { if (draft) { draft.text = draftText.value; renderRec(); } });
  previewBtn.addEventListener('click', () => { const d = draftSound(); if (d) playSound(d, 0.3, 0); });
  againBtn.addEventListener('click', () => { draft = null; typing = false; status.textContent = ''; render(); });
  doneBtn.addEventListener('click', async () => {
    const d = draftSound();
    if (!d || locked()) return;
    const target = draft.target || app.target();
    const kindName = d.kind === 'speech' ? d.text.split(' ').slice(0, 2).join(' ').slice(0, 20) : 'my sound';
    const name = await app.askText('Name your sound', kindName);
    if (name === null || name === undefined) return;
    if (!target.sounds) target.sounds = [];
    if (target.sounds.length >= MAX_SOUNDS) { status.textContent = 'Too many sounds on this one. Delete one first.'; return; }
    const names = new Set(target.sounds.map((x) => x.name));
    let nm = String(name).trim().slice(0, 30) || kindName || 'my sound';
    for (let i = 2; names.has(nm) && i < 100; i++) nm = nm.replace(/ \d+$/, '') + ' ' + i;
    target.sounds.push({ ...d, name: nm });
    draft = null; typing = false;
    status.textContent = `Saved "${nm}". Use it with a "play sound" block.`;
    app.changed(); render();
  });

  return { refresh() { render(); }, leave() { if (rec) { rec.recorder.onstop = null; try { stopRec(); } catch (e) { /* ignore */ } rec.stream.getTracks().forEach((t) => t.stop()); clearTimeout(rec.timer); clearInterval(rec.tick); rec = null; } } };
}
