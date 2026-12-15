// Block Lab: a small in-page dialog for questions, messages and yes/no (the page can not rely on window.prompt / alert / confirm,
// which some viewers block). Big text box, big OK and Cancel, Enter and Esc work, focus lands in the box.
export function createDialogs(doc = document) {
  const $ = (s) => doc.querySelector(s);
  const dlg = $('#promptDlg');
  const title = $('#promptTitle'); const body = $('#promptBody'); const input = $('#promptInput');
  const ok = $('#promptOk'); const cancel = $('#promptCancel'); const form = $('#promptForm'); const sign = $('#promptSign');
  let pending = null;

  function finish(result) {
    const p = pending; pending = null;
    if (!p) return;
    try { if (dlg.open && typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); } catch (e) { /* ignore */ }
    p(result);
  }
  function open({ heading, text, withInput, def, okLabel, noCancel, maxLen, numeric }) {
    if (pending) finish({ ok: false, value: null }); // a new question replaces an old one
    title.textContent = heading || '';
    body.textContent = text || '';
    body.hidden = !text;
    input.hidden = !withInput;
    input.value = def || '';
    input.maxLength = maxLen || 60;
    // numbers get the number keypad (iPad and phones); the plus/minus button is there because that keypad has no minus sign
    input.inputMode = numeric ? 'decimal' : 'text';
    input.enterKeyHint = 'done';
    sign.hidden = !numeric;
    ok.textContent = okLabel || 'OK';
    cancel.hidden = !!noCancel;
    return new Promise((resolve) => {
      pending = resolve;
      if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
      // focus right now, still inside the tap: iOS only opens the keyboard for a focus that happens in the tap itself
      const f = withInput ? input : ok;
      f.focus(); if (withInput) input.select();
      setTimeout(() => { if (document.activeElement !== f) { f.focus(); if (withInput) input.select(); } }, 0);
    });
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); finish({ ok: true, value: input.hidden ? null : input.value }); });
  cancel.addEventListener('click', () => finish({ ok: false, value: null }));
  sign.addEventListener('click', () => { const v = input.value.trim(); input.value = v.startsWith('-') ? v.slice(1) : '-' + v; input.focus(); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish({ ok: false, value: null }); }); // Esc
  dlg.addEventListener('click', (e) => { if (e.target === dlg) finish({ ok: false, value: null }); });

  return {
    // resolves the typed text (trimmed), or null when cancelled
    async promptText(heading, def, opts) {
      const r = await open({ heading, withInput: true, def, maxLen: (opts && opts.maxLen) || 60, numeric: !!(opts && opts.numeric) });
      return r.ok ? (opts && opts.trim === false ? String(r.value) : String(r.value).trim()) : null;
    },
    async confirm(message, okLabel) { return (await open({ heading: message, okLabel: okLabel || 'OK' })).ok; },
    async alert(message) { await open({ heading: message, noCancel: true }); },
    // Blockly's own dialogs (new variable, rename, delete, name taken) use these three
    hookBlockly(B) {
      if (!B || !B.dialog) return;
      const self = this;
      // Blockly edits a block's text and number fields in this dialog on iPad and phones (instead of the inline editor)
      let numeric = false;
      const FI = B.FieldInput ? B.FieldInput.prototype : (B.FieldNumber ? Object.getPrototypeOf(B.FieldNumber.prototype) : null); // FieldInput is not exported, but it is the parent of FieldNumber
      if (FI && FI.showEditor_ && !FI.__blHook) {
        const orig = FI.showEditor_;
        FI.showEditor_ = function showEditor(e, quiet) { numeric = !!(B.FieldNumber && this instanceof B.FieldNumber); return orig.call(this, e, quiet); };
        FI.__blHook = true;
      }
      B.dialog.setPrompt((msg, def, cb) => {
        const field = msg === (B.Msg && B.Msg.CHANGE_VALUE_TITLE); // editing a field's value, not naming a variable
        const num = field && numeric; numeric = false;
        self.promptText(msg, def, { maxLen: field ? 200 : 40, trim: !field, numeric: num }).then((v) => cb(v === null ? null : (field ? v : v.slice(0, 40))));
      });
      B.dialog.setAlert((msg, cb) => { self.alert(msg).then(() => { if (cb) cb(); }); });
      B.dialog.setConfirm((msg, cb) => { self.confirm(msg).then(cb); });
    },
  };
}
