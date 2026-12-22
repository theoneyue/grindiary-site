/*
 * Grindiary guide — private preview gate.
 *
 * Static GitHub Pages cannot enforce server-side authentication. This gate keeps the
 * bilingual guide out of casual view and search engines; it is NOT a substitute for
 * real access control (assets remain on the public host).
 *
 * The password is never stored in this file: only a PBKDF2-SHA256 digest with a fixed
 * salt. Unlock lasts for the browser tab session (sessionStorage).
 */
(function () {
  'use strict';
  var STORE_KEY = 'grindiary-guide-preview-unlocked-v1';
  var SALT = 'grindiary-guide-v1';
  var ITERATIONS = 120000;
  var EXPECTED = 'e93da45579894a28b730e901d831708f10f5c9d9ebf4dc31648a865d341121a9';
  var zh = (document.documentElement.lang || '').toLowerCase().indexOf('zh') === 0;

  function byId(id) { return document.getElementById(id); }
  var gate = byId('guide-gate');
  var main = byId('guide-main');
  var form = byId('gate-form');
  var input = byId('gate-password');
  var err = byId('gate-error');
  if (!gate || !main || !form || !input) return;

  function unlock() {
    gate.hidden = true;
    main.hidden = false;
    document.documentElement.classList.remove('guide-locked');
  }
  function lockMessage(msg) { if (err) err.textContent = msg; }

  try {
    if (window.sessionStorage && sessionStorage.getItem(STORE_KEY) === '1') {
      unlock();
      return;
    }
  } catch (e) { /* private mode: ignore */ }
  document.documentElement.classList.add('guide-locked');

  function hex(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += ('0' + b[i].toString(16)).slice(-2);
    return s;
  }
  async function digest(password) {
    var enc = new TextEncoder();
    var key = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveBits']);
    var bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: enc.encode(SALT), iterations: ITERATIONS, hash: 'SHA-256' },
      key, 256
    );
    return hex(bits);
  }

  form.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    var value = input.value;
    if (!value) return;
    lockMessage('');
    try {
      if (!window.crypto || !crypto.subtle) {
        lockMessage(zh ? '当前浏览器无法校验密码，请用 HTTPS 打开本页。' : 'This browser cannot verify the password. Please open this page over HTTPS.');
        return;
      }
      var got = await digest(value);
      if (got === EXPECTED) {
        try { sessionStorage.setItem(STORE_KEY, '1'); } catch (e) { /* ignore */ }
        input.value = '';
        unlock();
        window.scrollTo(0, 0);
      } else {
        lockMessage(zh ? '密码不对，请重试。' : 'Incorrect password — please try again.');
        input.select();
      }
    } catch (e) {
      lockMessage(zh ? '校验失败，请刷新后重试。' : 'Verification failed — refresh and try again.');
    }
  });

  // Focus the password field when the gate is shown.
  setTimeout(function () { try { input.focus(); } catch (e) {} }, 80);
})();
