(function () {
  'use strict';
  var BASE = 'https://ia902801.us.archive.org/0/items/Abdel-Hamid_Kichk_Mawsoaa_Mp3_uP_bY_mUSLEm/';
  var audio = document.getElementById('audio');
  var listEl = document.getElementById('list');
  var tab = 'all', query = '', view = [], focusIdx = 0, zone = 'list', ctlIdx = 2, tabIdx = 0;
  var playingIdx = -1; // index in KISHK
  var favs = {}, positions = {};
  try { favs = JSON.parse(localStorage.getItem('kishk_favs') || '{}'); } catch (e) {}
  try { positions = JSON.parse(localStorage.getItem('kishk_pos') || '{}'); } catch (e) {}

  function $(s) { return document.querySelector(s); }
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  function save() { try { localStorage.setItem('kishk_favs', JSON.stringify(favs));
    localStorage.setItem('kishk_pos', JSON.stringify(positions)); } catch (e) {} }

  function rebuild() {
    view = [];
    for (var i = 0; i < KISHK.length; i++) {
      if (tab === 'fav' && !favs[i]) continue;
      if (query && KISHK[i].t.indexOf(query) < 0) continue;
      view.push(i);
    }
    if (focusIdx >= view.length) focusIdx = Math.max(0, view.length - 1);
    render();
  }
  var PAGE = 9;
  function render() {
    $('#count').textContent = KISHK.length + ' خطبة ومحاضرة';
    $('#empty').className = view.length ? 'hide' : '';
    var start = Math.max(0, Math.min(focusIdx - 4, view.length - PAGE));
    var html = '';
    for (var j = start; j < Math.min(start + PAGE, view.length); j++) {
      var i = view[j], k = KISHK[i];
      html += '<div class="row fc' + (i === playingIdx ? ' playing' : '') + '" data-j="' + j + '">' +
        '<span class="dur">' + fmt(k.d) + '</span>' +
        '<span class="num">' + (i + 1) + '</span>' +
        (favs[i] ? '<span class="star">★</span>' : '') +
        '<span class="title">' + k.t + '</span></div>';
    }
    listEl.innerHTML = html;
    var rows = listEl.children;
    for (var r = 0; r < rows.length; r++) {
      (function (row) { row.onclick = function () { focusIdx = +row.getAttribute('data-j'); zone = 'list'; play(view[focusIdx]); render(); }; })(rows[r]);
    }
    paintFocus();
  }
  function paintFocus() {
    var rows = listEl.children, start = Math.max(0, Math.min(focusIdx - 4, view.length - PAGE));
    for (var r = 0; r < rows.length; r++)
      rows[r].className = rows[r].className.replace(/ focused/g, '') + ((zone === 'list' && start + r === focusIdx) ? ' focused' : '');
    var tabs = document.querySelectorAll('.tab');
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].className = 'tab fc' + (tabs[t].getAttribute('data-tab') === tab ? ' active' : '') +
        ((zone === 'tabs' && t === tabIdx) ? ' focused' : '');
    }
    var ctls = document.querySelectorAll('.ctl');
    for (var c = 0; c < ctls.length; c++)
      ctls[c].className = ctls[c].className.replace(/ focused/g, '') + ((zone === 'ctl' && c === ctlIdx) ? ' focused' : '');
    $('#search').className = 'fc' + (zone === 'search' ? ' focused' : '');
  }
  function play(i) {
    if (i == null || i < 0 || i >= KISHK.length) return;
    if (playingIdx === i && audio.src) { toggle(); return; }
    playingIdx = i;
    audio.src = BASE + encodeURIComponent(KISHK[i].f.replace(/\.mp3$/, '.ogg'));
    $('#now-box').className = ''; document.body.className = 'has-now';
    $('#now-title').textContent = (i + 1) + '. ' + KISHK[i].t;
    $('#t-dur').textContent = fmt(KISHK[i].d);
    var resume = positions[i] || 0;
    audio.onloadedmetadata = function () {
      if (resume > 10 && resume < audio.duration - 30) audio.currentTime = resume;
    };
    audio.play();
    try { localStorage.setItem('kishk_last', String(i)); } catch (e) {}
    render();
  }
  function toggle() { if (!audio.src) return; if (audio.paused) audio.play(); else audio.pause(); }
  function step(d) { var j = view.indexOf(playingIdx); if (j < 0) j = focusIdx;
    j = Math.max(0, Math.min(view.length - 1, j + d)); focusIdx = j; play(view[j]); }
  audio.ontimeupdate = function () {
    if (playingIdx < 0) return;
    $('#t-cur').textContent = fmt(audio.currentTime);
    if (audio.duration) $('#bar').style.width = (audio.currentTime / audio.duration * 100) + '%';
    if (Math.floor(audio.currentTime) % 5 === 0) { positions[playingIdx] = Math.floor(audio.currentTime); save(); }
  };
  audio.onplay = function () { $('#c-play').textContent = '⏸'; };
  audio.onpause = function () { $('#c-play').textContent = '▶';
    if (playingIdx >= 0) { positions[playingIdx] = Math.floor(audio.currentTime); save(); } };
  audio.onended = function () { if (playingIdx >= 0) { delete positions[playingIdx]; save(); } step(1); };

  var ctlActions = [function () { step(-1); }, function () { audio.currentTime = Math.max(0, audio.currentTime - 60); },
    toggle, function () { audio.currentTime += 60; }, function () { step(1); }];
  var ctls = document.querySelectorAll('.ctl');
  for (var c = 0; c < ctls.length; c++) (function (n) { ctls[n].onclick = function () { zone = 'ctl'; ctlIdx = n; ctlActions[n](); paintFocus(); }; })(c);
  var tabs = document.querySelectorAll('.tab');
  for (var t = 0; t < tabs.length; t++) (function (n) { tabs[n].onclick = function () { setTab(tabs[n].getAttribute('data-tab')); }; })(t);
  function setTab(name) {
    if (name === 'search') { zone = 'search'; $('#search-box').className = ''; $('#search').focus(); paintFocus(); return; }
    tab = name; focusIdx = 0; rebuild();
  }
  $('#search').addEventListener('input', function () { query = this.value.trim(); focusIdx = 0; rebuild(); });

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    if (zone === 'search' && k !== 40 && k !== 13 && k !== 10009 && k !== 27) return;
    if (k === 38) { // up
      if (zone === 'list') { focusIdx = Math.max(0, focusIdx - 1); render(); }
      else if (zone === 'tabs') { tabIdx = Math.max(0, tabIdx - 1); paintFocus(); }
      else if (zone === 'ctl') { zone = 'tabs'; tabIdx = 2; paintFocus(); }
      e.preventDefault();
    } else if (k === 40) { // down
      if (zone === 'list') { focusIdx = Math.min(view.length - 1, focusIdx + 1); render(); }
      else if (zone === 'tabs') { if (tabIdx < 2) tabIdx++; else if (playingIdx >= 0) zone = 'ctl'; paintFocus(); }
      else if (zone === 'search') { zone = 'list'; $('#search').blur(); paintFocus(); }
      e.preventDefault();
    } else if (k === 39) { // right -> side panel
      if (zone === 'list') { zone = 'tabs'; tabIdx = 0; paintFocus(); }
      else if (zone === 'ctl') { ctlIdx = Math.min(4, ctlIdx + 1); paintFocus(); }
      e.preventDefault();
    } else if (k === 37) { // left -> list
      if (zone === 'tabs' || zone === 'ctl') { zone = 'list'; paintFocus(); }
      e.preventDefault();
    } else if (k === 13) { // OK
      if (zone === 'list' && view.length) play(view[focusIdx]);
      else if (zone === 'tabs') { setTab(tabs[tabIdx].getAttribute('data-tab')); if (zone === 'tabs') zone = 'list'; paintFocus(); }
      else if (zone === 'ctl') ctlActions[ctlIdx]();
      else if (zone === 'search') { zone = 'list'; $('#search').blur(); paintFocus(); }
      e.preventDefault();
    } else if (k === 403) { // red: favorite
      if (view.length) { var i = view[focusIdx]; if (favs[i]) delete favs[i]; else favs[i] = 1; save(); rebuild(); }
    } else if (k === 405) { setTab('search'); // yellow
    } else if (k === 415 || k === 19 || k === 10252) { toggle(); // media play/pause
    } else if (k === 417) { audio.currentTime += 60;
    } else if (k === 412) { audio.currentTime = Math.max(0, audio.currentTime - 60);
    } else if (k === 418) { step(1);
    } else if (k === 413) { step(-1);
    } else if (k === 10009 || k === 27) { // back
      if (zone === 'search') { zone = 'list'; $('#search-box').className = 'hide'; query = ''; $('#search').value = ''; rebuild(); }
      else if (window.tizen && tizen.application) tizen.application.getCurrentApplication().exit();
    }
  });

  try {
    var tvk = window.tizen && window.tizen.tvinputdevice;
    if (tvk && tvk.registerKey) ['MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaFastForward', 'MediaRewind',
      'MediaTrackNext', 'MediaTrackPrevious', 'ColorF0Red', 'ColorF2Yellow'].forEach(function (key) {
      try { tvk.registerKey(key); } catch (e) {} });
  } catch (e) {}

  rebuild();
  // restore last sermon (paused, ready to resume)
  try {
    var last = parseInt(localStorage.getItem('kishk_last'), 10);
    if (!isNaN(last) && KISHK[last]) {
      playingIdx = last; focusIdx = Math.max(0, view.indexOf(last));
      audio.src = BASE + encodeURIComponent(KISHK[last].f);
      $('#now-box').className = ''; document.body.className = 'has-now';
      $('#now-title').textContent = (last + 1) + '. ' + KISHK[last].t;
      $('#t-dur').textContent = fmt(KISHK[last].d);
      $('#t-cur').textContent = fmt(positions[last] || 0);
      var resume = positions[last] || 0;
      audio.onloadedmetadata = function () { if (resume > 10) audio.currentTime = resume; };
      render();
    }
  } catch (e) {}
})();
