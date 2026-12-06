// Options, like Minecraft's Options screen. Saved in this browser only.

export const SETTINGS = [
  { id: 'fov',            name: 'Field of View',     type: 'range',  min: 30, max: 110, step: 1, def: 70,
    show: v => (v === 70 ? 'Normal' : v === 110 ? 'Quake Pro' : String(v)) },
  { id: 'sensitivity',    name: 'Mouse Sensitivity', type: 'range',  min: 10, max: 200, step: 5, def: 60, show: v => `${v}%` },
  { id: 'freeMouse',      name: 'Free Mouse (cursor always shown)', type: 'toggle', def: true },
  { id: 'smoothing',      name: 'Camera Smoothing',  type: 'toggle', def: true },
  { id: 'edgeTurn',       name: 'Turn at Screen Edge (Free Mouse)', type: 'toggle', def: true },
  { id: 'aimAssist',      name: 'Aim Assist',        type: 'toggle', def: true },
  { id: 'bigCrosshair',   name: 'Big Crosshair (locked mouse)', type: 'toggle', def: false },
  { id: 'invertMouse',    name: 'Invert Mouse',      type: 'toggle', def: false },
  { id: 'controlPreset',  name: 'Controls',          type: 'choice', options: ['Mythcraft', 'Minecraft'], def: 'Mythcraft' },     // key presets (mclike.js)
  { id: 'changeKeys',     name: 'Change keys',       type: 'action', label: 'Change keys...' },
  { id: 'keyBinds',       type: 'hidden', def: {} },      // the player's own key changes: { action: code }
  { id: 'mcAsked',        type: 'hidden', def: false },   // the first-start "Do you play Minecraft?" was answered
  { id: 'renderDistance', name: 'Render Distance',   type: 'range',  min: 2, max: 8, step: 1, def: 5, show: v => `${v} chunks` },
  { id: 'brightness',     name: 'Brightness',        type: 'range',  min: 0, max: 100, step: 5, def: 50,
    show: v => (v === 0 ? 'Moody' : v === 100 ? 'Bright' : `${v}%`) },
  { id: 'difficulty',     name: 'Difficulty',        type: 'choice', options: ['Peaceful', 'Easy', 'Normal', 'Hard'], def: 'Normal' },
  { id: 'guiScale',       name: 'GUI Scale',         type: 'choice', options: ['Small', 'Normal', 'Large'], def: 'Normal' },
  { id: 'viewBobbing',    name: 'View Bobbing',      type: 'toggle', def: true },
  { id: 'autoJump',       name: 'Auto-Jump',         type: 'toggle', def: false },
  { id: 'showCoords',     name: 'Show Coordinates',  type: 'toggle', def: false },
  { id: 'debug',          name: 'Debug Screen (F3)', type: 'toggle', def: false },
  { id: 'dayLength',      name: 'Day Length',        type: 'range',  min: 1, max: 20, step: 1, def: 4,
    show: v => (v === 4 ? '4 minutes (normal)' : v === 1 ? '1 minute' : `${v} minutes`) },
  { id: 'music',          name: 'Music',             type: 'toggle', def: true },
  { id: 'musicVolume',    name: 'Music Volume',      type: 'range',  min: 0, max: 100, step: 5, def: 30, show: v => `${v}%` },
  { id: 'breakReminder',   name: 'Break Reminders',   type: 'choice', options: ['Off', 'Every 20 min', 'Every 30 min', 'Every 45 min'], def: 'Every 30 min' },
  { id: 'showControls',   name: 'Show Controls (C)', type: 'toggle', def: true },
  // The Safety settings (safeChat, safeJoin) are in the Grown-up settings screen, behind the PIN (playtime.js).
];

const STORE_KEY = 'blockRealms.settings';

export function loadSettings() {
  const out = {};
  for (const s of SETTINGS) out[s.id] = s.def;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    for (const s of SETTINGS) if (saved[s.id] !== undefined) out[s.id] = saved[s.id];
    out.renderDistance = Math.min(8, Math.max(2, Number(out.renderDistance) || 5));
  } catch (e) {
    // Storage blocked: use the defaults.
  }
  return out;
}

export function saveSettings(values) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(values));
  } catch (e) {
    // Storage blocked: settings last for this visit only.
  }
}

// Build the settings controls into `container`. `onChange(id, value)` runs on every change.
export function buildSettingsUI(container, values, onChange) {
  container.innerHTML = '';
  for (const s of SETTINGS) {
    if (s.type === 'hidden') continue;
    const row = document.createElement('div');
    row.className = 'setting';
    const label = document.createElement('label');
    label.htmlFor = `set-${s.id}`;
    label.textContent = s.name;
    row.appendChild(label);

    if (s.type === 'range') {
      const out = document.createElement('span');
      out.className = 'setting-value';
      const input = document.createElement('input');
      input.type = 'range';
      input.id = `set-${s.id}`;
      input.min = s.min; input.max = s.max; input.step = s.step;
      input.value = values[s.id];
      out.textContent = s.show(values[s.id]);
      input.addEventListener('input', () => {
        const v = Number(input.value);
        out.textContent = s.show(v);
        onChange(s.id, v);
      });
      row.append(input, out);
    } else if (s.type === 'action') {
      const btn = document.createElement('button');
      btn.id = `set-${s.id}`;
      btn.type = 'button';
      btn.textContent = s.label;
      btn.addEventListener('click', () => onChange(s.id, true));
      row.appendChild(btn);
    } else if (s.type === 'toggle') {
      const btn = document.createElement('button');
      btn.id = `set-${s.id}`;
      btn.type = 'button';
      const paint = () => { btn.textContent = values[s.id] ? 'ON' : 'OFF'; };
      paint();
      btn.addEventListener('click', () => { onChange(s.id, !values[s.id]); paint(); });
      row.appendChild(btn);
    } else {
      const btn = document.createElement('button');
      btn.id = `set-${s.id}`;
      btn.type = 'button';
      btn.textContent = values[s.id];
      btn.addEventListener('click', () => {
        const next = s.options[(s.options.indexOf(values[s.id]) + 1) % s.options.length];
        onChange(s.id, next);
        btn.textContent = next;
      });
      row.appendChild(btn);
    }
    container.appendChild(row);
  }
}
