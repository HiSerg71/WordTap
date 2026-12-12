(() => {
  const demo = !globalThis.chrome?.runtime?.id;
  let enabled = demo, quick = true, target = 'ru', version = 0;
  const cache = new Map();
  if (!demo) {
    chrome.storage.local.get({enabled:true,target:'ru',quick:true}).then(s => {
      quick = s.quick;
      enabled = s.enabled;
      target = s.target;
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      enabled = changes.enabled?.newValue ?? enabled;
      quick = changes.quick?.newValue ?? quick;
      target = changes.target?.newValue ?? target;
      hide();
    });
  }
  const host = document.createElement('div');
  host.style.cssText = 'all:initial!important;position:fixed!important;z-index:2147483647!important;display:block!important;width:max-content!important';
  const root = host.attachShadow({mode:'closed'});
  const style = document.createElement('style');
  style.textContent = `
    *{box-sizing:border-box;font:14px/1.45 system-ui;color:#17233a}
    button{cursor:pointer;border:none;background:#eef0fa;border-radius:8px;padding:4px 9px;font-weight:600}
    button:hover{filter:brightness(.92)}
    .tap{display:block;background:#5142c5;color:white;font-size:13px;border:1px solid #fff9;border-radius:10px;padding:5px 9px;box-shadow:0 3px 14px #13123738}
    section{background:white;border:1px solid #dfe1ee;box-shadow:0 6px 26px #14133c30;border-radius:14px;padding:12px;width:min(290px,94vw);max-height:70vh;overflow:auto;overscroll-behavior:contain}
    header{display:flex;align-items:center;justify-content:space-between;font-size:11px;letter-spacing:1px;font-weight:700;color:#5142c5}
    p{margin:8px 0 0;font-size:17px;overflow-wrap:anywhere;white-space:pre-wrap}
    a{display:block;margin-top:8px;color:#5142c5}
    .flash{background:#1c2035;color:white;border:1px solid #ffffff36;box-shadow:0 4px 16px #13123730;
      font:500 16px/1.35 system-ui;border-radius:10px;padding:7px 12px;max-width:min(340px,90vw);overflow-wrap:anywhere}
  `;
  root.append(style);
  const box = document.createElement('div');
  root.append(box);
  function hide() { version++; host.remove(); box.replaceChildren(); }
  function position(x,y) {
    const {width,height} = host.getBoundingClientRect();
    const left = Math.max(4, Math.min(x+8, innerWidth-width-6));
    const top = y+height+17 < innerHeight ? y+13 : Math.max(4,y-height-20);
    host.style.setProperty('left',left+'px','important');
    host.style.setProperty('top',top+'px','important');
  }
  function button(label,title,action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.onmousedown = e => e.preventDefault();
    b.onclick = e => {
      e.stopPropagation();
      if (e.isTrusted) action();
    };
    return b;
  }
  async function translate(text,lang) {
    const key = lang + '|' + text;
    if (cache.has(key)) return cache.get(key);
    const response = demo ? {result:window.wordTapExample(text)} :
      await chrome.runtime.sendMessage({type:'translate',text,target:lang});
    if (!response?.result) throw Error();
    if (cache.size >= 64) cache.delete(cache.keys().next().value);
    cache.set(key,response.result);
    return response.result;
  }
  async function flash(text,x,y) {
    const current = ++version;
    const tip = document.createElement('div');
    tip.className = 'flash';
    tip.setAttribute('role','status');
    function paint(value) {
      if (current !== version) return;
      tip.textContent = value;
      box.replaceChildren(tip);
      if (!host.isConnected) document.documentElement.append(host);
      position(x,y);
    }
    const pending = setTimeout(() => paint('Translating…'), 160);
    try { paint(await translate(text,target)); }
    catch { paint('Translation unavailable'); }
    finally { clearTimeout(pending); }
    if (current !== version) return;
    let timer;
    function dismiss() {
      if (current !== version) return;
      const animation = tip.animate([{opacity:1},{opacity:0}],160);
      animation.onfinish = () => { if (current === version) hide(); };
    }
    tip.onmouseenter = () => clearTimeout(timer);
    tip.onmouseleave = () => { timer = setTimeout(dismiss,600); };
    timer = setTimeout(dismiss,2200);
  }
  function show(text,x,y) {
    const lang = target;
    const run = async () => {
      const current = ++version;
      const panel = document.createElement('section');
      const header = document.createElement('header');
      header.append('WORDTAP  →  '+lang.toUpperCase(), button('×','Close',hide));
      const output = document.createElement('p');
      output.setAttribute('role','status');
      output.textContent = 'Translating…';
      panel.append(header,output);
      box.replaceChildren(panel);
      position(x,y);
      try {
        const result = await translate(text,lang);
        if (version !== current) return;
        output.textContent = result;
      } catch {
        if (version !== current) return;
        output.textContent = 'Translation unavailable.';
        const link = document.createElement('a');
        link.href = 'https://translate.google.com/?'+new URLSearchParams({sl:'auto',tl:lang,text,op:'translate'});
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Open Google Translate ↗';
        panel.append(button('Retry','Retry translation',run),link);
      }
      position(x,y);
    };
    const tap = button('A → '+lang.toUpperCase(),'Translate selection',run);
    tap.className = 'tap';
    box.replaceChildren(tap);
    document.documentElement.append(host);
    position(x,y);
  }
  const inside = e => e.composedPath().includes(host);
  document.addEventListener('pointerdown', e => { if (!inside(e)) hide(); },true);
  document.addEventListener('mouseup', e => {
    if (!enabled || !e.isTrusted || e.button !== 0 || inside(e)) return;
    const {clientX:x,clientY:y} = e;
    const editing = e.composedPath().some(el => el.isContentEditable ||
      el.matches?.('input,textarea,[role="textbox"]'));
    const token = version;
    requestAnimationFrame(() => {
      if (token !== version || !enabled) return;
      const field = document.activeElement;
      let text;
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        if (field.type === 'password' || field.selectionStart == null ||
            /password|one-time-code|cc-/.test(field.autocomplete)) return;
        text = field.value.slice(field.selectionStart,field.selectionEnd);
      } else {
        text = window.getSelection()?.toString();
      }
      text = text?.trim();
      if (!text || text.length > 1000) return;
      const editable = editing ||
        field?.isContentEditable || field?.matches('input,textarea,[role="textbox"]') ||
        e.target?.closest?.('input,textarea,[contenteditable],[role="textbox"]');
      if (quick && e.detail === 2 && !editable && /^[\p{L}\p{M}’'-]{1,64}$/u.test(text)
          && /\p{L}/u.test(text)) {
        const selection = window.getSelection();
        if (selection?.rangeCount && Array.from(selection.getRangeAt(0).getClientRects())
          .some(r => x >= r.left-3 && x <= r.right+3 && y >= r.top-3 && y <= r.bottom+3)) {
          flash(text,x,y);
          return;
        }
      }
      show(text,x,y);
    });
  },true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); },true);
  window.addEventListener('scroll', e => { if (!inside(e)) hide(); },true);
  window.addEventListener('resize',hide);
  window.addEventListener('pagehide',hide);
})();
