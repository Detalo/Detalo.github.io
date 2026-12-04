// Light or dark. Loaded in <head> without defer, so a saved choice is on <html>
// before the first paint - the page never flashes light before turning dark.
// Dark is the default; a visitor who picks light keeps it (in this browser only).
(function () {
  'use strict';
  var KEY = 'detalo-theme';
  var root = document.documentElement;
  var BAR = { light: '#dddbda', dark: '#1c1b1a' }; // the browser bar follows the page ground

  function saved() {
    try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; }
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', BAR[theme]);
  }

  apply(saved());
  root.classList.add('can-theme'); // the switch only shows where it can work

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('theme');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      // Colours cross-fade only for this one switch, never on load or on hover.
      root.classList.add('theming');
      apply(next);
      try { localStorage.setItem(KEY, next); } catch (e) { /* private mode: this visit only */ }
      setTimeout(function () { root.classList.remove('theming'); }, 320);
    });
  });
})();
