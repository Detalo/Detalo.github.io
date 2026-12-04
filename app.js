// Loads the public profile and repositories live from the GitHub API,
// so every repository made public shows up here without a new deploy.
(function () {
  'use strict';
  var USER = 'Detalo';
  var API = 'https://api.github.com';
  var SELF = (USER + '.github.io').toLowerCase();
  var CACHE_KEY = 'detalo-gh-v1';
  var CACHE_MS = 10 * 60 * 1000; // the unauthenticated API allows 60 requests an hour per visitor

  var $ = function (id) { return document.getElementById(id); };

  // Entrances, once per element; without the observer everything stays visible
  document.documentElement.classList.add('js');
  document.addEventListener('DOMContentLoaded', function () {
    var items = document.querySelectorAll('[data-rise]');
    if (!('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  });

  // Only plain http(s) links from the API are used as hrefs.
  function safeUrl(value) {
    try {
      var u = new URL(value);
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : null;
    } catch (e) { return null; }
  }

  function getJson(path) {
    return fetch(API + path, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
      if (!r.ok) throw new Error('GitHub answered ' + r.status);
      return r.json();
    });
  }

  function load() {
    try {
      var hit = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (hit && Date.now() - hit.at < CACHE_MS) return Promise.resolve(hit.data);
    } catch (e) { /* storage blocked: just fetch */ }
    return Promise.all([
      getJson('/users/' + USER),
      getJson('/users/' + USER + '/repos?type=owner&sort=pushed&per_page=100')
    ]).then(function (res) {
      var data = { user: res[0], repos: res[1] };
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: data })); } catch (e) { /* ignore */ }
      return data;
    });
  }

  // Reads og:image from a project page on this same domain; anything off-domain is ignored.
  function ownPicture(site, img) {
    fetch(site).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      // shortcut: a regex instead of DOMParser, which would trip this page's CSP on the other page's inline styles
      var m = /<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i.exec(html);
      var src = m && safeUrl(new URL(m[1], site).href);
      if (src && new URL(src).hostname === location.hostname) img.src = src;
    }).catch(function () { /* keep GitHub's card */ });
  }

  var dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  function renderUser(u) {
    if (u.name) $('name').textContent = u.name;
    if (u.bio) $('bio').textContent = u.bio;
    var since = u.created_at ? new Date(u.created_at).getFullYear() : null;
    if (since) $('meta').textContent = 'On GitHub since ' + since + '.';
    var av = safeUrl(u.avatar_url);
    if (av && new URL(av).hostname === 'avatars.githubusercontent.com') $('avatar').src = av + (av.indexOf('?') < 0 ? '?' : '&') + 's=240';
  }

  function renderRepos(repos) {
    var list = $('list');
    var tpl = $('row');
    var shown = repos.filter(function (r) {
      return !r.private && !r.fork && !r.archived && r.name.toLowerCase() !== SELF;
    });
    list.textContent = '';
    shown.forEach(function (r, i) {
      var row = tpl.content.firstElementChild.cloneNode(true);
      var ref = function (n) { return row.querySelector('[data-ref="' + n + '"]'); };
      var repoUrl = safeUrl(r.html_url);
      var site = safeUrl(r.homepage);

      ref('name').textContent = r.name;
      if (repoUrl) ref('name').href = repoUrl;
      ref('desc').textContent = r.description || '';

      var facts = [];
      if (r.language) facts.push(r.language);
      if (r.license && r.license.spdx_id && r.license.spdx_id !== 'NOASSERTION') facts.push(r.license.spdx_id + ' licence');
      if (r.stargazers_count) facts.push(r.stargazers_count + (r.stargazers_count === 1 ? ' star' : ' stars'));
      if (r.pushed_at) facts.push('updated ' + dateFmt.format(new Date(r.pushed_at)));
      ref('facts').textContent = facts.join(' · ');
      ref('topics').textContent = (r.topics || []).join(', ');

      // GitHub's own preview card for the repository (or the custom one set in its settings);
      // a project site on this domain gets its own preview picture instead.
      // The first path part is only a cache key: with a fixed one, GitHub keeps serving the card it
      // made the first time, old description and all. The time of the last change makes a new one.
      var img = ref('img');
      var card = function (k) { return 'https://opengraph.githubassets.com/' + k + '/' + encodeURIComponent(USER) + '/' + encodeURIComponent(r.name); };
      var key = String(Date.parse(r.updated_at || r.pushed_at || '') || 1);
      // A fresh card has to be made first, and GitHub sometimes refuses that (429) -
      // then the card it already has is better than a broken picture.
      if (key !== '1') img.addEventListener('error', function () { img.src = card(1); }, { once: true });
      img.src = card(key);
      if (site && new URL(site).hostname === location.hostname) ownPicture(site, img);
      ref('picLink').href = site || repoUrl || '#';

      var links = ref('links');
      if (site) {
        var a = document.createElement('a');
        a.className = 'btn'; a.href = site; a.textContent = 'Website';
        links.appendChild(a);
      }
      if (repoUrl) {
        var b = document.createElement('a');
        b.className = site ? 'textlink' : 'btn'; b.href = repoUrl; b.textContent = 'Source code';
        links.appendChild(b);
      }

      row.classList.add('enter');
      row.style.setProperty('--i', String(i));
      list.appendChild(row);
    });
    list.setAttribute('aria-busy', 'false');
    $('count').textContent = shown.length === 0 ? 'None yet' : shown.length === 1 ? 'One so far' : shown.length + ' so far';
  }

  load().then(function (d) {
    renderUser(d.user);
    renderRepos(d.repos);
  }).catch(function () {
    $('list').textContent = '';
    $('list').setAttribute('aria-busy', 'false');
    $('error').hidden = false;
  });
})();
