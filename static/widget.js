/*
  Concierge chat widget. Add to any website with ONE tag:
  <script src="https://YOUR-SERVER/widget.js" data-business="gloss-atelier"></script>
  Optional: data-api="https://YOUR-SERVER"  data-position="left|right"  data-color="#FF4F9A"
*/
(function () {
  var tag = document.currentScript;
  var biz = tag.dataset.business;
  if (!biz) return console.error('[concierge] add data-business="..." to the script tag');
  var api = (tag.dataset.api || new URL(tag.src).origin).replace(/\/$/, '');
  var side = tag.dataset.position === 'right' ? 'right' : 'left'; // left by default so it doesn't cover a WhatsApp button
  var cfg = { name: 'Assistant', greeting: 'Hi! How can I help?', color: '#1D1B2E', suggestions: [] };
  var history = [];
  var busy = false;

  var host = document.createElement('div');
  document.body.appendChild(host);
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML =
    '<style>' +
    ':host{all:initial}' +
    '*{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.fab{position:fixed;bottom:20px;' + side + ':20px;z-index:2147483000;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;background:var(--c);color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.3);font-size:26px;transition:transform .25s}' +
    '.fab:hover{transform:scale(1.08)}' +
    '.panel{position:fixed;bottom:90px;' + side + ':20px;z-index:2147483000;width:340px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 110px);background:#fff;color:#1d1b2e;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.3);display:none;flex-direction:column;overflow:hidden}' +
    '.panel.open{display:flex}' +
    '.head{background:var(--c);color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}' +
    '.head b{font-size:15px}.head small{display:block;opacity:.8;font-size:12px}' +
    '.dot{width:9px;height:9px;border-radius:50%;background:#4ade80}' +
    '.msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#f6f4f8}' +
    '.m{max-width:84%;padding:10px 13px;border-radius:16px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}' +
    '.bot{background:#fff;align-self:flex-start;border-bottom-left-radius:4px;box-shadow:0 1px 3px rgba(0,0,0,.08)}' +
    '.me{background:var(--c);color:#fff;align-self:flex-end;border-bottom-right-radius:4px}' +
    '.wa{align-self:flex-start;background:#25d366;color:#fff;text-decoration:none;font-size:13px;font-weight:600;padding:9px 14px;border-radius:999px}' +
    '.sug{display:flex;flex-wrap:wrap;gap:6px}.sug button{border:1px solid #d8d3e0;background:#fff;border-radius:999px;padding:7px 12px;font-size:12.5px;cursor:pointer}.sug button:hover{border-color:var(--c)}' +
    '.typing{display:flex;gap:4px;padding:12px 14px}.typing i{width:7px;height:7px;border-radius:50%;background:#b9b2c6;animation:b 1s infinite}.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}' +
    '@keyframes b{50%{transform:translateY(-4px);opacity:.5}}' +
    'form{display:flex;gap:8px;padding:10px;border-top:1px solid #eee;background:#fff}' +
    'input{flex:1;border:1px solid #d8d3e0;border-radius:999px;padding:10px 14px;font-size:14px;outline:none}input:focus{border-color:var(--c)}' +
    'form button{border:0;border-radius:999px;background:var(--c);color:#fff;padding:0 16px;font-weight:600;cursor:pointer}' +
    '</style>' +
    '<button class="fab" aria-label="Open chat">💬</button>' +
    '<div class="panel" role="dialog" aria-label="Chat">' +
    '<div class="head"><span class="dot"></span><div><b id="nm"></b><small>Usually replies instantly</small></div></div>' +
    '<div class="msgs" id="ms"></div>' +
    '<form id="fm"><input id="in" maxlength="500" placeholder="Type your question…" autocomplete="off"><button>Send</button></form>' +
    '</div>';

  var $ = function (s) { return root.querySelector(s); };
  var panel = $('.panel'), msgs = $('#ms'), input = $('#in');

  function scroll() { msgs.scrollTop = msgs.scrollHeight; }
  function bubble(text, who) {
    var d = document.createElement('div');
    d.className = 'm ' + who;
    d.textContent = text; // textContent, never innerHTML: replies can't inject HTML
    msgs.appendChild(d);
    scroll();
    return d;
  }
  function waButton(url) {
    var a = document.createElement('a');
    a.className = 'wa'; a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Chat with the team on WhatsApp';
    msgs.appendChild(a); scroll();
  }
  function typing() {
    var d = document.createElement('div');
    d.className = 'm bot typing'; d.innerHTML = '<i></i><i></i><i></i>';
    msgs.appendChild(d); scroll();
    return d;
  }

  function ask(text) {
    text = text.trim();
    if (!text || busy) return;
    var s = msgs.querySelector('.sug'); if (s) s.remove();
    bubble(text, 'me');
    busy = true;
    var t = typing();
    fetch(api + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ business: biz, message: text, history: history.slice(-8) })
    })
      .then(function (r) {
        if (r.status === 429) throw new Error('slow');
        if (!r.ok) throw new Error('fail');
        return r.json();
      })
      .then(function (d) {
        t.remove();
        bubble(d.answer, 'bot');
        history.push({ role: 'user', text: text }, { role: 'bot', text: d.answer });
        if (d.handoff && d.whatsapp_url) waButton(d.whatsapp_url);
      })
      .catch(function (e) {
        t.remove();
        bubble(e.message === 'slow' ? 'You’re sending messages quickly. Please wait a moment and try again.' : 'Sorry, I can’t reach the server right now. Please try again shortly.', 'bot');
      })
      .then(function () { busy = false; });
  }

  $('#fm').addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; ask(v); });
  $('.fab').addEventListener('click', function () { panel.classList.toggle('open'); if (panel.classList.contains('open')) input.focus(); });

  // Load the business details. On Render's free plan the server sleeps when idle and can take
  // up to a minute to wake, so we keep the bubble visible and retry quietly instead of giving up.
  var ready = false, warned = false, tries = 0;
  function setup(c) {
    cfg = c; ready = true;
    host.style.setProperty('--c', tag.dataset.color || c.color);
    $('#nm').textContent = c.name;
    var w = msgs.querySelector('.wake'); if (w) w.remove();
    bubble(c.greeting, 'bot');
    if (c.suggestions.length) {
      var box = document.createElement('div'); box.className = 'sug';
      c.suggestions.forEach(function (q) {
        var b = document.createElement('button'); b.textContent = q;
        b.addEventListener('click', function () { ask(q); });
        box.appendChild(b);
      });
      msgs.appendChild(box);
    }
  }
  function load() {
    tries++;
    fetch(api + '/api/config/' + encodeURIComponent(biz))
      .then(function (r) { if (r.status === 404) { console.error('[concierge] unknown business "' + biz + '"'); return null; } if (!r.ok) throw 0; return r.json(); })
      .then(function (c) { if (c) setup(c); })
      .catch(function () { if (tries < 25) setTimeout(load, 4000); else console.error('[concierge] could not reach ' + api); });
  }
  host.style.setProperty('--c', tag.dataset.color || '#1D1B2E');
  $('.fab').addEventListener('click', function () {
    if (!ready && !warned && panel.classList.contains('open')) {
      warned = true;
      var d = bubble('Just waking up, one moment…', 'bot'); d.classList.add('wake');
    }
  });
  load();
})();
