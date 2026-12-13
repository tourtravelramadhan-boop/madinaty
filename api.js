/* Pengganti google.script.run untuk versi aplikasi: semua panggilan dikirim ke API Apps Script dengan PIN. */
(function () {
  var KEY = 'mdn_auth';
  var API = window.MDN_API_URL;
  var antre = [];
  function auth() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function kirim(fn, args, a) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args, pin: a.pin, nama: a.nama }) })
      .then(function (r) { return r.json(); });
  }
  function jalan(fn, args, ok, no) {
    if (fn === 'appUrl') { setTimeout(function () { ok && ok(new URL('./', location.href).href); }); return; }
    var a = auth();
    if (a && a.lihat && /^(simpan|hapus|kursSet|unggahFile)$/.test(fn)) { setTimeout(function () { no && no(new Error('Mode lihat saja: data tidak bisa diubah.')); }); return; }
    if (!a) { antre.push([fn, args, ok, no]); login(); return; }
    kirim(fn, args, a).then(function (r) {
      if (r.ok) { ok && ok(r.data); return; }
      if (r.code === 'auth') { localStorage.removeItem(KEY); antre.push([fn, args, ok, no]); login('PIN salah atau sudah diganti. Masukkan PIN lagi.'); return; }
      no && no(new Error(r.error || 'Gagal'));
    }).catch(function () { no && no(new Error('Tidak bisa terhubung ke server. Periksa internet lalu coba lagi.')); });
  }
  function runner(ok, no) {
    return new Proxy({}, { get: function (t, k) {
      if (k === 'withSuccessHandler') return function (f) { return runner(f, no); };
      if (k === 'withFailureHandler') return function (f) { return runner(ok, f); };
      if (k === 'withUserObject') return function () { return runner(ok, no); };
      return function () { jalan(k, [].slice.call(arguments), ok, no); };
    } });
  }
  window.google = { script: { run: runner(null, null) } };
  window.mdnKeluar = function () { localStorage.removeItem(KEY); location.reload(); };

  var box = null;
  function login(pesan) {
    if (!box) {
      var st = document.createElement('style');
      st.textContent = '.mdn-login{position:fixed;inset:0;z-index:999;background:#f2f2f7;display:flex;align-items:center;justify-content:center;padding:24px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}' +
        '.mdn-login form{width:100%;max-width:360px;background:#fff;border-radius:28px;padding:28px 24px;box-shadow:0 10px 40px rgba(0,0,0,.08);display:flex;flex-direction:column;gap:12px}' +
        '.mdn-login img{width:64px;height:64px;border-radius:16px;margin:0 auto 4px}.mdn-login h1{margin:0;text-align:center;font-size:24px;letter-spacing:-.5px}' +
        '.mdn-login p{margin:0;text-align:center;color:#8a8a8f;font-size:14px}.mdn-login label{font-size:13px;color:#8a8a8f;display:flex;flex-direction:column;gap:6px}' +
        '.mdn-login input{font:inherit;font-size:17px;border:0;background:#f2f2f7;border-radius:14px;padding:13px 14px;outline:0;color:#111}.mdn-login input:focus{box-shadow:0 0 0 2px #0036cc inset;background:#fff}' +
        '.mdn-login button{font:inherit;font-weight:600;font-size:17px;border:0;border-radius:999px;background:#0036cc;color:#fff;padding:14px;margin-top:6px;cursor:pointer}.mdn-login button[disabled]{opacity:.6}' +
        '.mdn-login .err{color:#e5372b;font-size:14px;text-align:center;min-height:1em}';
      document.head.appendChild(st);
      box = document.createElement('div'); box.className = 'mdn-login';
      box.innerHTML = '<form autocomplete="on"><img src="icons/icon-180.png" alt=""><h1>Madinaty</h1><p>Masuk sekali di perangkat ini.</p>' +
        '<label>Nama kamu<input name="nama" autocomplete="name" required placeholder="Contoh: Azmi"></label>' +
        '<label>PIN<input name="pin" autocomplete="current-password" autocapitalize="characters" required placeholder="XXXXX-XXXXX"></label>' +
        '<div class="err"></div><button type="submit">Masuk</button></form>';
      document.body.appendChild(box);
      var f = box.querySelector('form');
      try { var lama = JSON.parse(localStorage.getItem('mdn_nama') || '""'); if (lama) f.nama.value = lama; } catch (e) {}
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var a = { nama: f.nama.value.trim(), pin: f.pin.value.trim().toUpperCase() };
        var b = f.querySelector('button'), er = f.querySelector('.err');
        b.disabled = true; b.textContent = 'Memeriksa…'; er.textContent = '';
        kirim('cek', [], a).then(function (r) {
          b.disabled = false; b.textContent = 'Masuk';
          if (!r.ok) { er.textContent = r.error || 'Gagal masuk.'; return; }
          a.lihat = !!(r.data && r.data.lihat); localStorage.setItem(KEY, JSON.stringify(a));
          if (a.lihat) { location.reload(); return; } localStorage.setItem('mdn_nama', JSON.stringify(a.nama));
          box.style.display = 'none';
          var q = antre; antre = []; q.forEach(function (x) { jalan(x[0], x[1], x[2], x[3]); });
        }).catch(function () { b.disabled = false; b.textContent = 'Masuk'; er.textContent = 'Tidak bisa terhubung ke server.'; });
      });
    }
    box.style.display = 'flex';
    box.querySelector('.err').textContent = pesan || '';
    setTimeout(function () { var f = box.querySelector('form'); (f.nama.value ? f.pin : f.nama).focus(); }, 50);
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();
