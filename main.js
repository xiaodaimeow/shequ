(function () {
  'use strict';

  console.log('// 别刷新了，她每天都在。');

  var CLOCK_OFFSET = -4 * 60 * 1000;
  var WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var ONLINE_KEY = 'axl_online_v2';
  var VISITS_KEY = 'axl_visits_v1';
  var LAST_JUMP_KEY = 'axl_last_jump_v1';
  var STAFF_KEY = 'axl_staff_v1';
  var STAFF_ID = 'A-0921';
  var HOME_CLOCK_KEY = 'axl_home_clock_glitch';
  var ONLINE_GLITCH_KEY = 'axl_online_glitch';
  var ASSET_BASE = /\/archive\//.test(window.location.pathname) ? '../' : '';
  var VHS_CORRUPTION_KEY = 'axl_corruption';
  var VHS_CLEAN_KEY = 'axl_clean_session';
  var VHS_INIT_KEY = 'axl_v4_init';
  var AUDIO_UNLOCK_KEY = 'axl_audio_unlocked';
  var BGM_T_KEY = 'axl_bgm_t';
  var vhs = null;
  var gateOpen = false;

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function siteNow() {
    return new Date(Date.now() + CLOCK_OFFSET);
  }

  function fmtDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fmtTime(d) {
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function fmtDateTime(d) {
    return fmtDate(d) + ' ' + fmtTime(d);
  }

  function fmtCnDate(d) {
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEKDAYS[d.getDay()];
  }

  function formatNumber(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function safeGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function safeSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }

  function safeSessionGet(key) {
    try { return window.sessionStorage.getItem(key); } catch (e) { return null; }
  }

  function safeSessionSet(key, value) {
    try { window.sessionStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }

  function safeSessionRemove(key) {
    try { window.sessionStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  function wrapTables() {
    each(document.querySelectorAll('table'), function (table) {
      var parent = table.parentNode;
      if (!parent || !parent.insertBefore) return;
      if (parent.classList && parent.classList.contains('table-scroll')) return;
      var wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      parent.insertBefore(wrap, table);
      wrap.appendChild(table);
    });
  }

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  /* ---------------- 时钟 ---------------- */

  var footerClockOverride = null;

  function updateClocks() {
    var d = siteNow();
    var dt = footerClockOverride || fmtDateTime(d);
    var cctvDt = fmtDateTime(d);
    var cn = fmtCnDate(d);
    each(document.querySelectorAll('[data-clock]'), function (el) { el.textContent = dt; });
    each(document.querySelectorAll('[data-today]'), function (el) { el.textContent = cn; });
    each(document.querySelectorAll('[data-cctv-clock]'), function (el) {
      if (el.getAttribute('data-frozen') === '1') return;
      el.textContent = cctvDt;
    });
  }

  /* ---------------- 在线人数 / 今日访问 ---------------- */

  var online = parseInt(safeGet(ONLINE_KEY), 10);
  if (!online || isNaN(online)) online = 208;

  var visitsStore = null;
  try { visitsStore = JSON.parse(safeGet(VISITS_KEY) || 'null'); } catch (e) { visitsStore = null; }

  var visits = 486;
  var todayKey = fmtDate(siteNow());
  if (visitsStore && visitsStore.date === todayKey && typeof visitsStore.value === 'number') {
    visits = visitsStore.value;
  } else {
    visits = 486 + (siteNow().getDate() % 9);
    safeSet(VISITS_KEY, JSON.stringify({ date: todayKey, value: visits }));
  }

  var lastJump = safeGet(LAST_JUMP_KEY) || '';
  var visitsDate = todayKey;
  var nextRandom = Date.now() + 9000 + Math.random() * 7000;
  var onlineGlitch = safeSessionGet(ONLINE_GLITCH_KEY) === '1';

  function effectiveOnline() {
    return online + (onlineGlitch ? 1 : 0);
  }

  function renderCounters() {
    each(document.querySelectorAll('[data-online]'), function (el) { el.textContent = formatNumber(effectiveOnline()); });
    each(document.querySelectorAll('[data-visits]'), function (el) { el.textContent = formatNumber(visits); });
  }

  function jumpCounters() {
    var delta = Math.floor(Math.random() * 7) - 3;
    if (delta === 0) delta = 1;
    online = Math.max(196, Math.min(248, online + delta));
    visits += 1 + Math.floor(Math.random() * 5);
    safeSet(ONLINE_KEY, String(online));
    safeSet(VISITS_KEY, JSON.stringify({ date: fmtDate(siteNow()), value: visits }));
    renderCounters();
  }

  function tickCounters() {
    var d = siteNow();
    var dateKey = fmtDate(d);
    var mins = d.getHours() * 60 + d.getMinutes();
    var key = dateKey + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());

    if (dateKey !== visitsDate) {
      visitsDate = dateKey;
      visits = 486 + (d.getDate() % 9);
      safeSet(VISITS_KEY, JSON.stringify({ date: dateKey, value: visits }));
      renderCounters();
    }

    if (mins >= 0 && mins <= 244) {
      if (mins % 4 === 0 && key !== lastJump) {
        lastJump = key;
        safeSet(LAST_JUMP_KEY, key);
        jumpCounters();
      }
    } else if (Date.now() >= nextRandom) {
      jumpCounters();
      nextRandom = Date.now() + 9000 + Math.random() * 7000;
    }
  }

  /* ---------------- 首页 20 秒错误 / 小安浮窗 / 标题闪动 ---------------- */

  function initHomeGlitch() {
    if (vhs && vhs.isClean()) return;
    var home = document.querySelector('.page.home');
    if (!home) return;
    if (vhs && vhs.level < 2) {
      document.addEventListener('axl:level2', function () { initHomeGlitch(); }, { once: true });
      return;
    }
    if (safeSessionGet(HOME_CLOCK_KEY) === '1') return;

    setTimeout(function () {
      if (vhs && vhs.isClean()) return;
      safeSessionSet(HOME_CLOCK_KEY, '1');
      footerClockOverride = fmtDate(siteNow()) + ' 04:04:00';
      updateClocks();

      onlineGlitch = true;
      safeSessionSet(ONLINE_GLITCH_KEY, '1');
      renderCounters();

      setTimeout(function () {
        footerClockOverride = null;
        updateClocks();
      }, 1500);
    }, 20000);
  }

  function initXiaoanWidget() {
    if (vhs && vhs.isClean()) return;
    if (/kefu\.html$/.test(window.location.pathname)) return;

    var isSub = /\/archive\//.test(window.location.pathname);
    var href = (isSub ? '../' : '') + 'kefu.html';
    var widget = document.createElement('aside');
    widget.className = 'axl-widget';
    widget.setAttribute('aria-label', '在线客服小安');

    var link = document.createElement('a');
    link.className = 'axl-widget-link';
    link.href = href;
    link.setAttribute('aria-label', '打开在线客服小安');

    var bubble = document.createElement('span');
    bubble.className = 'axl-widget-bubble';
    bubble.id = 'axl-widget-bubble';
    bubble.setAttribute('aria-live', 'polite');
    bubble.hidden = true;

    var avatar = document.createElement('span');
    avatar.className = 'axl-widget-avatar';
    avatar.textContent = '安';

    var status = document.createElement('span');
    status.className = 'axl-widget-status';
    status.textContent = '在线';

    link.appendChild(bubble);
    link.appendChild(avatar);
    link.appendChild(status);
    widget.appendChild(link);
    document.body.appendChild(widget);

    var lines = ['你今天回来吗？', '…回来吗？', '…回吗？', '…在吗', '…'];
    var index = 0;

    function ask() {
      if (vhs && vhs.isClean()) return;
      if (index >= lines.length) return;
      bubble.textContent = lines[index];
      bubble.hidden = false;
      if (index === lines.length - 1) {
        widget.classList.add('is-offline');
        status.textContent = '离线';
      }
      index++;
      if (index < lines.length) setTimeout(ask, 25000);
    }

    function startAsking() {
      if (vhs && (vhs.isClean() || vhs.level < 2)) return;
      setTimeout(ask, 20000);
    }

    if (vhs && vhs.level >= 2) startAsking();
    else document.addEventListener('axl:level2', startAsking, { once: true });
  }

  function initTitleFlash() {
    if (vhs && (vhs.isClean() || vhs.level < 2)) return;
    var finalTitle = document.title;
    setTimeout(function () {
      if (vhs && vhs.isClean()) return;
      document.title = '安新里社区';
    }, 700);
    setTimeout(function () {
      if (vhs && vhs.isClean()) return;
      document.title = finalTitle;
    }, 1400);
  }

  /* ---------------- 进站声明 ---------------- */

  function initGate() {
    if (safeSessionGet('axl_gate') === '1') return;
    gateOpen = true;
    document.body.classList.add('vhs-gated');

    var gate = document.createElement('div');
    gate.className = 'vhs-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-label', '免责声明');
    gate.innerHTML = '<div class="vhs-gate-panel">' +
      '<h2>免责声明</h2>' +
      '<p>本网站为虚构创作作品，其中的社区、物业公司、机构、人物、事件、电话、注册号均为虚构，与任何现实存在的单位或个人无关。</p>' +
      '<p>站内含闪烁画面、突然的音效与惊悚内容，可能引起不适。心脏病、高血压、光敏性癫痫及对闪烁画面敏感者请勿继续浏览。</p>' +
      '<p>建议先把音量调低，并避免在深夜独自观看。</p>' +
      '<p>点击任意处表示你已知晓并继续。</p>' +
      '<div class="vhs-gate-start">点击任意处开始</div>' +
      '</div>';
    document.body.appendChild(gate);

    function dismiss() {
      if (!gateOpen) return;
      gateOpen = false;
      safeSessionSet('axl_gate', '1');
      document.body.classList.remove('vhs-gated');
      gate.classList.add('is-out');
      if (vhs && vhs.unlock) vhs.unlock();
      setTimeout(function () {
        if (gate.parentNode) gate.parentNode.removeChild(gate);
      }, 420);
    }

    gate.addEventListener('click', dismiss);
    window.addEventListener('keydown', function (e) {
      if (e.key) dismiss();
    }, { once: true });
  }

  /* ---------------- 录像带外壳 / 崩坏值 ---------------- */

  function createVHS(cleanMode) {
    var self = {
      clean: !!cleanMode,
      ended: false,
      corruption: 0,
      level: 1
    };

    var shell = null;
    var timeEl = null;
    var timeTimer = null;
    var timeWrong = false;
    var corruptionTimer = null;
    var timers = [];
    var activeFlashes = [];
    var glitchRestores = [];
    var glitching = new Set();
    var gen = 0;
    var stage2Started = false;
    var bottomDone = false;
    var lastClick = 0;
    var audioUnlocked = safeSessionGet(AUDIO_UNLOCK_KEY) === '1';
    var bgmStart = parseFloat(safeSessionGet(BGM_T_KEY)) || 0;
    var pendingAudio = [];
    var fades = {};
    var audioEls = {};
    var els = {};
    var VHS_IMAGES = [
      'vhs-announce-board', 'vhs-atrium-down', 'vhs-boxes', 'vhs-corridor-figure',
      'vhs-door-gap', 'vhs-hair-corner', 'vhs-lift-mirror', 'vhs-mailbox',
      'vhs-name-list', 'vhs-stair-face', 'vhs-tv-monitor', 'vhs-wall-prints'
    ];
    var VHS_FLASHES = [
      'vhs-announce-board', 'vhs-wall-prints', 'vhs-hair-corner', 'vhs-boxes',
      'vhs-atrium-down', 'vhs-name-list', 'vhs-stair-face', 'vhs-door-gap',
      'vhs-corridor-figure', 'vhs-tv-monitor'
    ];
    var GARBLE = ['霊', '歪', '眚', '囗'];
    var AUDIO_DEFS = {
      'bgm-bright': { file: 'bgm-bright.mp3', loop: true, volume: .22 },
      'tape-hiss': { file: 'tape-hiss.mp3', loop: true, volume: .06 },
      'drone-texture': { file: 'drone-texture.mp3', loop: true, volume: .24 },
      'drone-deep': { file: 'drone-deep.mp3', loop: true, volume: .32 },
      'heartbeat-slow': { file: 'heartbeat-slow.mp3', loop: true, volume: .15 },
      'elevator-ding': { file: 'elevator-ding.mp3', loop: false, volume: .35 },
      'door-creak-night': { file: 'door-creak-night.mp3', loop: false, volume: .30 },
      'phone-busy': { file: 'phone-busy.mp3', loop: false, volume: .30 },
      'tv-static': { file: 'tv-static.mp3', loop: false, volume: 1.0 }
    };

    function pick(list) {
      return list[Math.floor(Math.random() * list.length)];
    }

    function levelOf(n) {
      if (n >= 67) return 3;
      if (n >= 34) return 2;
      return 1;
    }

    function eyeInterval() {
      return Math.max(900, Math.min(9000, 9000 - (self.corruption - 34) * 90));
    }

    function eyeCount() {
      if (self.corruption < 67) return 1;
      return Math.min(3, 1 + Math.floor((self.corruption - 67) / 12));
    }

    function eyeSize() {
      return Math.min(180, 40 + (self.corruption - 34) * 2.2);
    }

    function shakeAmp() {
      var c = Math.max(34, Math.min(100, self.corruption));
      return 2 + ((c - 34) / 66) * 4;
    }

    function textRatio() {
      return Math.min(.12, Math.max(.02, .02 + ((self.corruption - 34) / 10) * .015));
    }

    function schedule(fn, ms) {
      var myGen = gen;
      var t = setTimeout(function () {
        if (myGen !== gen || self.clean || self.ended) return;
        fn();
      }, ms);
      timers.push(t);
      return t;
    }

    function updateTime() {
      if (!timeEl || timeWrong) return;
      var d = new Date();
      timeEl.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }

    function buildShell() {
      shell = document.createElement('div');
      shell.className = 'vhs-shell';
      shell.setAttribute('aria-hidden', 'true');

      var scan = document.createElement('div');
      scan.className = 'vhs-scanlines';
      var grain = document.createElement('div');
      grain.className = 'vhs-grain';
      var tear = document.createElement('div');
      tear.className = 'vhs-tear';

      var tl = document.createElement('div');
      tl.className = 'vhs-corner tl';
      tl.textContent = 'CAM';
      var tr = document.createElement('div');
      tr.className = 'vhs-corner tr';
      tr.textContent = 'SP';
      var bl = document.createElement('div');
      bl.className = 'vhs-corner bl';
      var play = document.createElement('span');
      play.className = 'vhs-play';
      play.textContent = '▶ PLAY';
      bl.appendChild(play);
      var br = document.createElement('div');
      br.className = 'vhs-corner br';
      var date = document.createElement('span');
      date.className = 'vhs-date';
      date.textContent = '2019-04-04';
      timeEl = document.createElement('span');
      timeEl.className = 'vhs-time';
      timeEl.textContent = '--:--:--';
      br.appendChild(date);
      br.appendChild(document.createTextNode(' '));
      br.appendChild(timeEl);

      shell.appendChild(scan);
      shell.appendChild(grain);
      shell.appendChild(tear);
      shell.appendChild(tl);
      shell.appendChild(tr);
      shell.appendChild(bl);
      shell.appendChild(br);
      document.body.appendChild(shell);
      els.tear = tear;
      updateTime();
      timeTimer = setInterval(updateTime, 1000);
    }

    function buildAudio() {
      Object.keys(AUDIO_DEFS).forEach(function (name) {
        var a = new Audio(ASSET_BASE + 'assets/audio/' + AUDIO_DEFS[name].file);
        a.preload = 'none';
        a.loop = !!AUDIO_DEFS[name].loop;
        a.volume = 0;
        audioEls[name] = a;
      });
      var bgm = audioEls['bgm-bright'];
      if (bgm) {
        bgm.addEventListener('loadedmetadata', function () {
          if (bgmStart > 0) {
            try {
              bgm.currentTime = Math.min(bgmStart, bgm.duration || bgmStart);
            } catch (e) { /* ignore */ }
          }
        }, { once: true });
      }
      window.addEventListener('pagehide', saveBgmPosition);
      window.addEventListener('beforeunload', saveBgmPosition);
    }

    function saveBgmPosition() {
      var a = audioEls['bgm-bright'];
      if (a && !a.paused) {
        safeSessionSet(BGM_T_KEY, String(a.currentTime));
      }
    }

    function fadeTo(name, target, ms) {
      var a = audioEls[name];
      if (!a) return;
      if (fades[name]) {
        clearInterval(fades[name]);
        fades[name] = null;
      }
      var from = a.volume;
      var steps = Math.max(1, Math.round(ms / 50));
      var i = 0;
      fades[name] = setInterval(function () {
        i++;
        a.volume = Math.max(0, Math.min(1, from + (target - from) * (i / steps)));
        if (i >= steps) {
          clearInterval(fades[name]);
          fades[name] = null;
          if (target === 0) a.pause();
        }
      }, 50);
    }

    function playLoop(name, target) {
      var a = audioEls[name];
      if (!a || !audioUnlocked || self.ended) return;
      if (self.clean && name !== 'bgm-bright') return;
      a.loop = true;
      if (a.paused) {
        a.volume = 0;
        var p = a.play();
        if (p && p.catch) p.catch(function () { audioUnlocked = false; });
      }
      fadeTo(name, target, 600);
    }

    function stopLoop(name, ms) {
      var a = audioEls[name];
      if (!a) return;
      if (ms) fadeTo(name, 0, ms);
      else {
        a.pause();
        a.volume = 0;
      }
    }

    function playOnce(name, volume, force) {
      if (self.clean) return;
      if (self.ended && !force) return;
      if (!audioUnlocked) {
        pendingAudio.push({ name: name, volume: volume });
        return;
      }
      var a = audioEls[name];
      if (!a) return;
      try {
        a.pause();
        a.currentTime = 0;
      } catch (e) { /* ignore */ }
      a.loop = false;
      a.volume = Math.min(1, volume);
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    }

    function applyAudioLevel() {
      if (self.ended) return;
      if (self.clean) {
        stopLoop('tape-hiss', 300);
        stopLoop('drone-texture', 300);
        stopLoop('drone-deep', 300);
        stopLoop('heartbeat-slow', 300);
        if (audioUnlocked) playLoop('bgm-bright', .22);
        return;
      }
      if (!audioUnlocked) return;
      if (self.level < 2) {
        playLoop('bgm-bright', .22);
        stopLoop('tape-hiss', 400);
        stopLoop('drone-texture', 400);
        stopLoop('drone-deep', 400);
        stopLoop('heartbeat-slow', 400);
        return;
      }
      stopLoop('bgm-bright', 600);
      playLoop('tape-hiss', .06);
      playLoop('drone-texture', .24);
      playLoop('drone-deep', .32);
      if (self.level >= 3) playLoop('heartbeat-slow', .15);
      else stopLoop('heartbeat-slow', 400);
    }

    function stopAllAudio(keepHiss) {
      Object.keys(audioEls).forEach(function (name) {
        if (keepHiss && name === 'tape-hiss') return;
        var a = audioEls[name];
        if (!a) return;
        if (fades[name]) {
          clearInterval(fades[name]);
          fades[name] = null;
        }
        a.pause();
        a.volume = 0;
      });
      if (!keepHiss) {
        var h = audioEls['tape-hiss'];
        if (h) {
          h.pause();
          h.volume = 0;
        }
      }
    }

    function unlockAudio() {
      if (audioUnlocked || self.ended) return;
      audioUnlocked = true;
      safeSessionSet(AUDIO_UNLOCK_KEY, '1');
      if (self.clean) {
        applyAudioLevel();
        pendingAudio = [];
        return;
      }
      applyAudioLevel();
      pendingAudio.forEach(function (p) { playOnce(p.name, p.volume); });
      pendingAudio = [];
    }

    function startAudioUnlock() {
      ['pointerdown', 'scroll', 'keydown'].forEach(function (ev) {
        window.addEventListener(ev, unlockAudio, { once: true, passive: true });
      });
    }

    function showSearchStatus(text) {
      var el = document.querySelector('.vhs-search-status');
      if (!el) {
        el = document.createElement('div');
        el.className = 'vhs-search-status';
        document.body.appendChild(el);
      }
      el.textContent = text;
      el.classList.add('is-visible');
      if (showSearchStatus._t) clearTimeout(showSearchStatus._t);
      showSearchStatus._t = setTimeout(function () { el.classList.remove('is-visible'); }, 2000);
    }

    function acceptCode(raw) {
      var s = String(raw || '')
        .replace(/[\uFF10-\uFF19]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
        .replace(/[\uFF0D\u2013\u2014\u2015]/g, '-')
        .replace(/[\s\u3000]/g, '')
        .toLowerCase();
      if (s === '401' || s === '4401' || s === '4-401' || s === '4-4-1' || s === '2-4-401') return true;
      var digits = s.replace(/\D/g, '');
      return digits === '4401' || digits === '441';
    }

    function injectCreepyNotice() {
      if (self.clean) return;
      var text = self.level < 2
        ? '如果您看到这一行，说明您已经在本站停留超过 40 分钟。'
        : pick([
          '4-401 住户反映楼道异味，物业已于 2019 年 4 月 4 日上门处理，结果：无需处理。',
          '请居民于 04:04 前回到室内。本通知长期有效。',
          '本平台今日访问 1 次。',
          '如果您看到这一行，说明您已经在本站停留超过 40 分钟。',
          '门牌号写错的人，请不要敲门。'
        ]);

      var list = document.querySelector('.notice-list');
      if (list) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = 'notice.html';
        var cat = document.createElement('span');
        cat.className = 'notice-cat cat-notice';
        cat.textContent = '通知';
        var title = document.createElement('span');
        title.className = 'notice-title';
        title.textContent = text;
        var time = document.createElement('time');
        time.textContent = '04-04';
        a.appendChild(cat);
        a.appendChild(title);
        a.appendChild(time);
        li.appendChild(a);
        var items = list.children;
        var idx = 1 + Math.floor(Math.random() * Math.max(1, items.length - 1));
        list.insertBefore(li, items[idx] || null);
      }

      var tbody = document.querySelector('.notice-table tbody');
      if (tbody) {
        var tr = document.createElement('tr');
        tr.setAttribute('data-cat', '通知公告');
        tr.innerHTML = '<td><span class="notice-cat cat-notice">通知</span></td>' +
          '<td><a class="title-link" href="notice.html"></a></td>' +
          '<td class="col-dept">社区居委会</td>' +
          '<td class="col-date">2019-04-04</td>' +
          '<td class="col-views">1</td>';
        tr.querySelector('.title-link').textContent = text;
        var rows = tbody.children;
        var ridx = 1 + Math.floor(Math.random() * Math.max(1, rows.length - 1));
        tbody.insertBefore(tr, rows[ridx] || null);
      }
    }

    function injectSearch() {
      var side = document.querySelector('.masthead-side');
      if (side && !side.querySelector('.vhs-top-search')) {
        var form = document.createElement('form');
        form.className = 'vhs-search vhs-top-search';
        form.innerHTML = '<input type="text" name="q" placeholder="站内搜索" aria-label="站内搜索"><button type="submit">搜索</button>';
        side.insertBefore(form, side.firstChild);
      }
      var caption = document.querySelector('.home-banner-caption');
      if (caption && !caption.querySelector('.vhs-home-search')) {
        var hf = document.createElement('form');
        hf.className = 'vhs-search vhs-home-search';
        hf.innerHTML = '<input type="text" name="q" placeholder="站内搜索" aria-label="站内搜索"><button type="submit">搜索</button>';
        caption.appendChild(hf);
      }
    }

    function clearFlashes() {
      activeFlashes.forEach(function (node) {
        if (node.parentNode) node.parentNode.removeChild(node);
      });
      activeFlashes = [];
    }

    function clearGlitches() {
      glitchRestores.forEach(function (rec) {
        try { rec.node.nodeValue = rec.orig; } catch (e) { /* ignore */ }
      });
      glitchRestores = [];
      glitching.clear();
    }

    function clearEffects() {
      gen++;
      timers.forEach(function (t) { clearTimeout(t); });
      timers = [];
      clearFlashes();
      clearGlitches();
      document.body.classList.remove('vhs-shake');
      if (els.tear) els.tear.classList.remove('is-active');
    }

    function doTear() {
      if (!els.tear || self.clean || self.ended) return;
      els.tear.style.top = (10 + Math.random() * 80) + 'vh';
      els.tear.style.transform = 'translateX(' + (Math.random() * 24 - 12) + 'px)';
      els.tear.classList.add('is-active');
      setTimeout(function () { if (els.tear) els.tear.classList.remove('is-active'); }, 100);
    }

    function doShake() {
      if (self.clean || self.ended) return;
      var amp = shakeAmp();
      var y = (Math.random() < .5 ? -1 : 1) * amp;
      document.body.style.setProperty('--vhs-shake-y', y + 'px');
      document.body.classList.add('vhs-shake');
      setTimeout(function () { document.body.classList.remove('vhs-shake'); }, 100);
      if (Math.random() < .55) doTear();
    }

    function randomEdgePos() {
      var x = 4 + Math.random() * 92;
      var y = 8 + Math.random() * 84;
      if (x > 35 && x < 65 && y > 35 && y < 65) {
        x = x < 50 ? 8 + Math.random() * 20 : 72 + Math.random() * 20;
      }
      return { x: x, y: y };
    }

    function flashEyes() {
      if (self.level < 2 || self.clean || self.ended) return;
      var count = eyeCount();
      var size = eyeSize();
      for (var i = 0; i < count; i++) {
        var img = document.createElement('img');
        img.className = 'vhs-eye';
        img.alt = '';
        img.src = ASSET_BASE + 'assets/eyes/eye-' + pad(1 + Math.floor(Math.random() * 12)) + '.png';
        var pos = randomEdgePos();
        img.style.left = pos.x + '%';
        img.style.top = pos.y + '%';
        img.style.width = size + 'px';
        img.style.transform = 'translate(-50%,-50%) rotate(' + (Math.random() * 24 - 12) + 'deg)';
        document.body.appendChild(img);
        activeFlashes.push(img);
        (function (node) {
          setTimeout(function () {
            if (node.parentNode) node.parentNode.removeChild(node);
            var idx = activeFlashes.indexOf(node);
            if (idx !== -1) activeFlashes.splice(idx, 1);
          }, 60 + Math.random() * 80);
        })(img);
      }
    }

    function flashVhsImage() {
      if (self.level < 2 || self.clean || self.ended) return;
      var img = document.createElement('img');
      img.className = 'vhs-vhs-flash';
      img.alt = '';
      img.src = ASSET_BASE + 'assets/' + pick(VHS_FLASHES) + '.jpg';
      img.style.width = (20 + Math.random() * 20) + 'vw';
      img.style.left = (Math.random() * 80) + 'vw';
      img.style.top = (Math.random() * 80) + 'vh';
      img.style.transform = 'rotate(' + (Math.random() * 6 - 3) + 'deg)';
      document.body.appendChild(img);
      activeFlashes.push(img);
      setTimeout(function () {
        if (img.parentNode) img.parentNode.removeChild(img);
        var idx = activeFlashes.indexOf(img);
        if (idx !== -1) activeFlashes.splice(idx, 1);
      }, 60);
    }

    function glitchText() {
      if (self.level < 2 || self.clean || self.ended) return;
      var root = document.querySelector('main.page') || document.querySelector('main');
      if (!root) return;
      var nodes = [];
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (node) {
          var p = node.parentNode;
          if (!p || p.nodeType !== 1) return NodeFilter.FILTER_REJECT;
          if (/^(SCRIPT|STYLE|NOSCRIPT|INPUT|TEXTAREA|SELECT|OPTION|PRE|CODE)$/.test(p.tagName)) return NodeFilter.FILTER_REJECT;
          if (p.closest && p.closest('.vhs-shell,.vhs-ending,.vhs-clean-card,.axl-widget,.vhs-search,.photo-modal,.result-box,.cam-overlay,table')) return NodeFilter.FILTER_REJECT;
          if (glitching.has(node)) return NodeFilter.FILTER_REJECT;
          if (!/[\u4e00-\u9fa5]/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var n;
      while ((n = walker.nextNode())) nodes.push(n);
      if (!nodes.length) return;
      var all = [];
      nodes.forEach(function (node) {
        var text = node.nodeValue;
        for (var i = 0; i < text.length; i++) {
          if (/[\u4e00-\u9fa5]/.test(text[i])) all.push({ node: node, idx: i });
        }
      });
      if (!all.length) return;
      var target = Math.max(1, Math.round(all.length * textRatio()));
      var byNode = new Map();
      for (var k = 0; k < target && all.length; k++) {
        var item = all.splice(Math.floor(Math.random() * all.length), 1)[0];
        if (!byNode.has(item.node)) byNode.set(item.node, { orig: item.node.nodeValue, idx: [] });
        byNode.get(item.node).idx.push(item.idx);
      }
      byNode.forEach(function (rec, node) {
        var arr = rec.orig.split('');
        rec.idx.forEach(function (i) { arr[i] = GARBLE[Math.floor(Math.random() * GARBLE.length)]; });
        node.nodeValue = arr.join('');
        glitching.add(node);
        var entry = { node: node, orig: rec.orig };
        glitchRestores.push(entry);
        setTimeout(function () {
          try { node.nodeValue = rec.orig; } catch (e) { /* ignore */ }
          glitching.delete(node);
          var idx = glitchRestores.indexOf(entry);
          if (idx !== -1) glitchRestores.splice(idx, 1);
        }, 1000 + Math.random() * 1000);
      });
    }

    function startTimecodeLoop() {
      var myGen = gen;
      function tick() {
        if (myGen !== gen || self.clean || self.ended) return;
        if (timeEl) {
          timeWrong = true;
          timeEl.textContent = pick(['04:04:04', '00:00:00', '23:58:00', '19:04:04']);
          timeEl.classList.add('is-wrong');
          setTimeout(function () {
            timeWrong = false;
            if (timeEl) timeEl.classList.remove('is-wrong');
          }, 1000);
        }
        schedule(tick, 20000 + Math.random() * 20000);
      }
      schedule(tick, 16000 + Math.random() * 20000);
    }

    function startShakeLoop() {
      var myGen = gen;
      function tick() {
        if (myGen !== gen || self.clean || self.ended) return;
        doShake();
        var delay = self.level >= 3 ? 2000 + Math.random() * 3000 : 8000 + Math.random() * 7000;
        schedule(tick, delay);
      }
      var first = self.level >= 3 ? 2000 + Math.random() * 3000 : 8000 + Math.random() * 7000;
      schedule(tick, first);
    }

    function startEyeLoop() {
      if (self.level < 2) return;
      var myGen = gen;
      function tick() {
        if (myGen !== gen || self.clean || self.ended) return;
        flashEyes();
        schedule(tick, eyeInterval());
      }
      schedule(tick, eyeInterval());
    }

    function startTextLoop() {
      if (self.level < 2) return;
      var myGen = gen;
      function tick() {
        if (myGen !== gen || self.clean || self.ended) return;
        glitchText();
        schedule(tick, 1000 + Math.random() * 1000);
      }
      schedule(tick, 800 + Math.random() * 800);
    }

    function startImageFlashLoop() {
      if (self.level < 2) return;
      var myGen = gen;
      function tick() {
        if (myGen !== gen || self.clean || self.ended) return;
        flashVhsImage();
        var delay = self.level >= 3 ? 10000 + Math.random() * 10000 : 18000 + Math.random() * 17000;
        schedule(tick, delay);
      }
      schedule(tick, 12000 + Math.random() * 15000);
    }

    function applyLevel3Images() {
      if (self.level < 3) return;
      var imgs = document.querySelectorAll('.home-banner img, .article-photo img');
      each(imgs, function (img) {
        if (!img.getAttribute('data-vhs-original')) {
          img.setAttribute('data-vhs-original', img.getAttribute('src'));
        }
        img.src = ASSET_BASE + 'assets/' + pick(VHS_IMAGES) + '.jpg';
        img.classList.add('vhs-level3-image');
      });
    }

    function restoreImages() {
      each(document.querySelectorAll('[data-vhs-original]'), function (img) {
        img.src = img.getAttribute('data-vhs-original');
        img.removeAttribute('data-vhs-original');
        img.classList.remove('vhs-level3-image');
      });
    }

    function startImageSwapLoop() {
      if (self.level < 3) return;
      applyLevel3Images();
      var myGen = gen;
      function tick() {
        if (myGen !== gen || self.clean || self.ended) return;
        applyLevel3Images();
        schedule(tick, 10000 + Math.random() * 8000);
      }
      schedule(tick, 10000 + Math.random() * 8000);
    }

    function activateStage2() {
      if (self.level < 2) return;
      if (!stage2Started) {
        stage2Started = true;
        if (!shell) buildShell();
        document.body.classList.add('vhs-on');
        document.body.classList.remove('vhs-stage-1');
        document.dispatchEvent(new CustomEvent('axl:level2'));
      }
      document.body.classList.remove('vhs-level-1', 'vhs-level-2', 'vhs-level-3');
      document.body.classList.add('vhs-level-' + self.level);
    }

    function restartEffects() {
      clearEffects();
      if (self.clean || self.ended || self.level < 2) return;
      startTimecodeLoop();
      startShakeLoop();
      startEyeLoop();
      startTextLoop();
      startImageFlashLoop();
      if (self.level >= 3) startImageSwapLoop();
      else restoreImages();
    }

    function add(n) {
      if (self.clean || self.ended) return;
      self.corruption = Math.max(0, Math.min(100, self.corruption + n));
      safeSessionSet(VHS_CORRUPTION_KEY, String(self.corruption));
      var newLevel = levelOf(self.corruption);
      if (newLevel !== self.level) {
        self.level = newLevel;
        activateStage2();
        restartEffects();
        applyAudioLevel();
      }
      if (self.corruption >= 100) triggerEnding();
    }

    function startCorruptionClock() {
      corruptionTimer = setInterval(function () { add(4); }, 10000);
    }

    function startClickCounter() {
      document.addEventListener('click', function () {
        if (gateOpen || self.clean || self.ended) return;
        var now = Date.now();
        if (now - lastClick < 300) return;
        lastClick = now;
        add(1);
      }, true);
    }

    function startBottomWatch() {
      window.addEventListener('scroll', function () {
        if (bottomDone || self.clean || self.ended) return;
        var doc = document.documentElement;
        if (window.innerHeight + window.pageYOffset >= doc.scrollHeight - 8) {
          bottomDone = true;
          add(2);
        }
      }, { passive: true });
    }

    function buildEndingEyes(container) {
      if (!container) return;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var count = Math.max(24, Math.min(80, Math.ceil(vw * vh / 9000)));
      var maxSize = Math.max(60, Math.min(300, vw * .6));
      var minSize = Math.max(30, Math.min(60, vw * .12));
      var centerSize = Math.min(300, vw * .7);
      var center = document.createElement('img');
      center.className = 'is-center';
      center.src = ASSET_BASE + 'assets/eyes/eye-' + pad(1 + Math.floor(Math.random() * 12)) + '.png';
      center.style.left = '50%';
      center.style.top = '50%';
      center.style.width = centerSize + 'px';
      center.style.setProperty('--rot', '0deg');
      container.appendChild(center);
      for (var i = 0; i < count - 1; i++) {
        var img = document.createElement('img');
        img.src = ASSET_BASE + 'assets/eyes/eye-' + pad(1 + Math.floor(Math.random() * 12)) + '.png';
        img.style.left = (Math.random() * 100) + '%';
        img.style.top = (Math.random() * 100) + '%';
        img.style.width = (minSize + Math.random() * (maxSize - minSize)) + 'px';
        img.style.setProperty('--rot', (Math.random() * 24 - 12) + 'deg');
        if (Math.random() < .3) img.classList.add('is-breath');
        container.appendChild(img);
      }
    }

    function playBoom() {
      stopAllAudio(true);
      playOnce('tv-static', 1.0, true);
      playOnce('drone-deep', 1.0, true);
    }

    function triggerEnding() {
      if (self.ended || self.clean) return;
      self.ended = true;
      clearEffects();
      if (corruptionTimer) {
        clearInterval(corruptionTimer);
        corruptionTimer = null;
      }
      if (timeTimer) {
        clearInterval(timeTimer);
        timeTimer = null;
      }
      stopAllAudio(true);
      if (shell) shell.style.display = 'none';

      var overlay = document.createElement('div');
      overlay.className = 'vhs-ending';
      overlay.innerHTML = '<div class="vhs-ending-white"></div>' +
        '<div class="vhs-ending-eyes"></div>' +
        '<div class="vhs-ending-text">这里没有异常。</div>' +
        '<div class="vhs-ending-end">' +
        '<span class="vhs-ending-time">2019-04-04 04:04:04</span>' +
        '<a class="vhs-ending-back" href="' + ASSET_BASE + 'index.html">返回</a>' +
        '</div>';
      document.body.appendChild(overlay);
      overlay.classList.add('is-visible');

      setTimeout(function () {
        playBoom();
        overlay.classList.add('is-white');
        setTimeout(function () { overlay.classList.remove('is-white'); }, 80);
        setTimeout(function () {
          buildEndingEyes(overlay.querySelector('.vhs-ending-eyes'));
          overlay.classList.add('is-eyes');
        }, 160);
        setTimeout(function () {
          var eyes = overlay.querySelector('.vhs-ending-eyes');
          if (eyes) eyes.classList.add('is-fading');
        }, 6160);
        setTimeout(function () { overlay.classList.add('is-end'); }, 7260);
      }, 600);

      var back = overlay.querySelector('.vhs-ending-back');
      back.addEventListener('click', function (e) {
        e.preventDefault();
        safeSessionSet(VHS_CORRUPTION_KEY, '0');
        safeSessionRemove(VHS_CLEAN_KEY);
        window.location.href = ASSET_BASE + 'index.html';
      });
    }

    function showCleanCard() {
      var card = document.createElement('div');
      card.className = 'vhs-clean-card';
      card.innerHTML = '<div class="vhs-clean-panel">' +
        '<h2>异常已解除</h2>' +
        '<p class="vhs-clean-sub">安新里社区智慧便民服务平台 · 制作人</p>' +
        '<p class="vhs-clean-name">由莉</p>' +
        '<img alt="由莉">' +
        '<p class="vhs-clean-thanks">谢谢您还记得门牌号。</p>' +
        '<button class="vhs-clean-back" type="button">继续浏览</button>' +
        '</div>';
      var img = card.querySelector('img');
      img.src = ASSET_BASE + 'assets/yuri.png';
      img.onerror = function () { this.style.display = 'none'; };
      card.querySelector('.vhs-clean-back').addEventListener('click', function () {
        card.style.display = 'none';
      });
      document.body.appendChild(card);
    }

    function triggerClean() {
      if (self.clean || self.ended) return;
      self.clean = true;
      safeSessionSet(VHS_CLEAN_KEY, '1');
      safeSessionSet(VHS_CORRUPTION_KEY, '0');
      clearEffects();
      stopAllAudio(false);
      pendingAudio = [];
      if (audioUnlocked) playLoop('bgm-bright', .22);
      if (corruptionTimer) {
        clearInterval(corruptionTimer);
        corruptionTimer = null;
      }
      if (timeTimer) {
        clearInterval(timeTimer);
        timeTimer = null;
      }
      if (shell) shell.style.display = 'none';
      var widget = document.querySelector('.axl-widget');
      if (widget && widget.parentNode) widget.parentNode.removeChild(widget);
      safeSessionRemove(HOME_CLOCK_KEY);
      safeSessionRemove(ONLINE_GLITCH_KEY);
      onlineGlitch = false;
      footerClockOverride = null;
      updateClocks();
      renderCounters();
      document.body.classList.remove('vhs-on', 'vhs-stage-1', 'vhs-shake', 'vhs-level-1', 'vhs-level-2', 'vhs-level-3');
      document.body.classList.add('vhs-clean');
      restoreImages();
      clearFlashes();
      clearGlitches();
      showCleanCard();
    }

    function start() {
      if (self.clean) {
        document.body.classList.add('vhs-clean');
        buildAudio();
        injectSearch();
        startAudioUnlock();
        if (audioUnlocked) applyAudioLevel();
        return;
      }

      var stored = parseInt(safeSessionGet(VHS_CORRUPTION_KEY), 10);
      self.corruption = isNaN(stored) ? 0 : Math.max(0, Math.min(100, stored));
      var path = window.location.pathname;
      if (/cctv\.html$/.test(path)) self.corruption = Math.min(100, self.corruption + 6);
      if (/notice\.html$/.test(path) && new URLSearchParams(window.location.search).get('n') === '7') {
        self.corruption = Math.min(100, self.corruption + 8);
      }
      safeSessionSet(VHS_CORRUPTION_KEY, String(self.corruption));
      self.level = levelOf(self.corruption);

      buildAudio();
      injectSearch();
      injectCreepyNotice();
      startAudioUnlock();
      startCorruptionClock();
      startBottomWatch();
      startClickCounter();

      if (self.level >= 2) {
        activateStage2();
        restartEffects();
      } else {
        document.body.classList.add('vhs-stage-1');
        document.body.classList.add('vhs-level-1');
      }
      if (audioUnlocked) applyAudioLevel();
      if (self.corruption >= 100) setTimeout(triggerEnding, 400);
    }

    self.start = start;
    self.add = add;
    self.acceptCode = acceptCode;
    self.showSearchStatus = showSearchStatus;
    self.triggerClean = triggerClean;
    self.isClean = function () { return self.clean; };
    self.unlock = unlockAudio;
    self.audio = {
      once: function (name, volume) {
        if (self.clean || self.ended || self.level < 2) return;
        playOnce(name, volume);
      }
    };
    return self;
  }

  function initVHS() {
    if (safeSessionGet(VHS_INIT_KEY) !== '1') {
      safeSessionSet(VHS_INIT_KEY, '1');
      safeSessionSet(VHS_CORRUPTION_KEY, '0');
      safeSessionRemove(VHS_CLEAN_KEY);
      safeSessionRemove(HOME_CLOCK_KEY);
      safeSessionRemove(ONLINE_GLITCH_KEY);
      onlineGlitch = false;
      footerClockOverride = null;
    }
    var clean = safeSessionGet(VHS_CLEAN_KEY) === '1';
    vhs = createVHS(clean);
    vhs.start();

    var lastEggAt = 0;
    function fieldOf(form) {
      return form.querySelector('input[type=text], input:not([type]), textarea');
    }
    function tryEgg(raw) {
      if (!vhs.acceptCode(raw)) return false;
      var now = Date.now();
      if (now - lastEggAt < 400) return true;
      lastEggAt = now;
      vhs.triggerClean();
      return true;
    }

    document.addEventListener('submit', function (e) {
      if (gateOpen) return;
      var form = e.target;
      if (!form || form.tagName !== 'FORM') return;
      if (form.id === 'pay-form') return;
      var field = fieldOf(form);
      if (!field) return;
      if (tryEgg(field.value)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (form.classList.contains('vhs-search')) {
        e.preventDefault();
        vhs.showSearchStatus('未找到相关结果。');
        field.value = '';
      }
    }, true);

    document.addEventListener('keydown', function (e) {
      if (gateOpen) return;
      if (e.key !== 'Enter' && e.keyCode !== 13) return;
      var t = e.target;
      if (!t || !t.matches) return;
      if (!t.matches('input[type=text], input:not([type]), textarea')) return;
      if (t.closest && t.closest('#pay-form')) return;
      if (tryEgg(t.value)) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  /* ---------------- 物业公告 ---------------- */

  var NOTICES = {
    1: {
      cat: '停水停电', catClass: 'cat-water', date: '2026-11-28', dept: '物业服务部',
      doc: '恒佳物业〔2026〕21号', views: '1,286',
      title: '关于 11 月 29 日 2 号楼 4 单元停水的通知',
      body: '<p>因 2 号楼 4 单元供水管道检修，定于 2026 年 11 月 29 日 08:00 至 17:00 停水。请相关住户提前储水。</p><p>恢复供水后可能出现短时水质浑浊，放水片刻即可。给您带来不便，敬请谅解。</p>'
    },
    2: {
      cat: '通知公告', catClass: 'cat-notice', date: '2026-11-27', dept: '物业服务部',
      doc: '恒佳物业〔2026〕20号', views: '986',
      title: '关于冬季供暖试压的温馨提示',
      body: '<p>定于 11 月 30 日 09:00 至 16:00 对 1、2、3 号楼供暖系统进行试压。请家中留人，检查暖气阀门及管道接口。</p><p>如发现渗漏，请及时关闭阀门并联系物业值班室。</p>'
    },
    3: {
      cat: '安全提示', catClass: 'cat-safe', date: '2026-11-26', dept: '社区居委会',
      doc: '安新里社区〔2026〕9号', views: '1,104',
      title: '关于规范电动车充电的通告',
      body: '<p>严禁在楼道、门厅、地下室停放电动车或飞线充电。集中充电棚位于 3 号楼西侧，24 小时开放。</p><p>请居民相互转告，共同维护楼道通行与消防安全。</p>'
    },
    4: {
      cat: '物业收费', catClass: 'cat-fee', date: '2026-11-25', dept: '物业服务部',
      doc: '恒佳物业〔2026〕19号', views: '742',
      title: '2026 年 11 月物业费缴纳提醒',
      body: '<p>2026 年 11 月物业费缴纳期限为 12 月 10 日。可通过「便民缴费」页面输入户号查询，或到物业前台办理。</p><p>请居民按时缴纳，以免影响公共设施正常维护。</p>'
    },
    5: {
      cat: '设备维护', catClass: 'cat-equip', date: '2026-11-24', dept: '物业服务部',
      doc: '恒佳物业〔2026〕18号', views: '658',
      title: '关于 3 号楼单元门禁维修的通知',
      body: '<p>3 号楼 1 单元门禁主机故障，定于 12 月 1 日 09:00 至 12:00 维修。维修期间单元门保持常开，请居民随手关门。</p><p>如需帮助，请联系值班室。</p>'
    },
    6: {
      cat: '通知公告', catClass: 'cat-notice', date: '2026-11-21', dept: '社区居委会',
      doc: '安新里社区〔2026〕8号', views: '1,530',
      title: '关于开展楼道杂物清理的通知',
      body: '<p>11 月 25 日至 30 日集中清理楼道、管道井及消防通道内的杂物。请居民自行收回有用物品。</p><p>逾期未清理的物品将按无主杂物统一处理。</p>'
    },
    7: {
      cat: '设备维护', catClass: 'cat-equip', date: '2026-11-20', dept: '物业服务部',
      doc: '恒佳物业〔2026〕17号', views: '2,041',
      listTitle: '关于电梯年检的通知',
      title: '关于 2 号楼 4-401 室长期欠缴及入户核查的情况说明',
      body: '<p>2 号楼 4 单元 401 室（户号 2-4-401，建筑面积 61.4 平方米）自 1996 年 4 月起未缴纳物业服务费。截至 2026 年 4 月，欠费已满 30 年，累计人民币 18,720.00 元。经社区居委会与物业服务部研究，该笔费用已按历史遗留问题程序全额减免。</p>' +
        '<p>2019 年 4 月，该室在智慧社区改造中改为设备间（编号 B-04），不再作为住宅使用；2021 年 4 月，相关档案完成封存。</p>' +
        '<p>2019-04-04 23:58，物业服务部按年度核查计划对该室进行入户核查。室内无人员居住，设备运行正常，水表、电表读数均为 0。核查记录已归档。</p>' +
        '<table class="info-table">' +
        '<tr><th>户号</th><td>2-4-401</td><th>建筑面积</th><td>61.4 平方米</td></tr>' +
        '<tr><th>欠费起始</th><td>1996 年 4 月</td><th>欠费年限</th><td>30 年</td></tr>' +
        '<tr><th>应缴金额</th><td>18,720.00 元</td><th>减免金额</th><td>18,720.00 元</td></tr>' +
        '<tr><th>实缴金额</th><td>0.00 元</td><th>缴费人</th><td>本人</td></tr>' +
        '<tr><th>房屋状态</th><td>设备间 B-04（2019-04 起）</td><th>档案状态</th><td>已封存（2021-04）</td></tr>' +
        '</table>' +
        '<p>特此说明。</p>' +
        '<p class="sign">安新里社区居委会物业服务部<br>2026 年 11 月 20 日</p>' +
        '<figure class="article-photo">' +
        '<img src="assets/day-corridor.jpg" alt="2 号楼 4 单元 4 层走廊">' +
        '<figcaption>2 号楼 4 单元 4 层走廊</figcaption>' +
        '</figure>'
    },
    8: {
      cat: '设备维护', catClass: 'cat-equip', date: '2026-11-18', dept: '物业服务部',
      doc: '恒佳物业〔2026〕16号', views: '1,872',
      title: '关于小区监控系统升级的说明',
      body: '<p>11 月 19 日 00:00 至 04:04 对监控系统进行升级，期间部分通道短时中断。升级后画面如有异常，请联系值班室。</p><p>公共区域监控画面可在「小区监控」页面查看。</p>'
    },
    9: {
      cat: '通知公告', catClass: 'cat-notice', date: '2026-11-14', dept: '物业服务部',
      doc: '恒佳物业〔2026〕15号', views: '436',
      title: '失物招领：黑色雨伞一把',
      body: '<p>11 月 13 日，保洁人员在 1 号楼门厅拾到黑色雨伞一把，请失主到物业前台认领。</p><p>认领时请说明雨伞特征。</p>'
    },
    10: {
      cat: '安全提示', catClass: 'cat-safe', date: '2026-11-10', dept: '社区居委会',
      doc: '安新里社区〔2026〕7号', views: '1,218',
      title: '关于禁止高空抛物的通告',
      body: '<p>近日 2 号楼发生一起高空抛物事件，未造成人员受伤。请居民勿向窗外抛掷物品，违者将移交公安机关处理。</p><p>请家长看护好家中儿童，共同维护楼下行人安全。</p>'
    },
    11: {
      cat: '通知公告', catClass: 'cat-notice', date: '2026-11-06', dept: '社区居委会',
      doc: '安新里社区〔2026〕6号', views: '892',
      title: '社区老年助餐点恢复营业的通知',
      body: '<p>社区老年助餐点自 11 月 10 日起恢复营业，每日 11:00 至 13:00，地点为社区活动室。</p><p>请就餐居民携带本人身份证件登记。</p>'
    },
    12: {
      cat: '设备维护', catClass: 'cat-equip', date: '2026-11-03', dept: '物业服务部',
      doc: '恒佳物业〔2026〕14号', views: '705',
      title: '关于 1 号楼屋面防水施工的通知',
      body: '<p>1 号楼屋面防水施工定于 11 月 5 日至 15 日进行。施工期间请勿在楼下停留，顶层住户如发现渗漏请及时联系物业。</p><p>施工时间：每日 08:00 至 17:30。</p>'
    }
  };

  function initNotice() {
    var listView = document.getElementById('notice-list-view');
    if (!listView) return;

    var detailView = document.getElementById('notice-detail-view');
    var params = new URLSearchParams(window.location.search);
    var n = params.get('n');

    function addReportForm(view) {
      if (!view || view.querySelector('.vhs-report')) return;
      var box = document.createElement('div');
      box.className = 'vhs-report';
      box.innerHTML = '<h3>报修</h3>' +
        '<p>如发现公共设施损坏，请填写门牌号，值班人员会尽快处理。</p>' +
        '<form class="vhs-search vhs-report-form">' +
        '<input type="text" name="q" placeholder="请输入门牌号" aria-label="门牌号">' +
        '<button type="submit">提交</button>' +
        '</form>';
      view.appendChild(box);
    }

    if (n && NOTICES[n]) {
      renderNoticeDetail(n, detailView);
      listView.hidden = true;
      detailView.hidden = false;
      if (n === '7') {
        if (vhs) vhs.audio.once('door-creak-night', 0.30);
        addReportForm(detailView);
      }
      return;
    }

    var buttons = document.querySelectorAll('.filter-bar button');
    var rows = listView.querySelectorAll('tbody tr[data-cat]');
    var count = document.getElementById('notice-count');

    each(buttons, function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter');
        each(buttons, function (b) { b.classList.toggle('is-active', b === btn); });
        var visible = 0;
        each(rows, function (row) {
          var show = filter === '全部' || row.getAttribute('data-cat') === filter;
          row.hidden = !show;
          if (show) visible++;
        });
        if (count) count.textContent = String(visible);
      });
    });
  }

  function renderNoticeDetail(n, detailView) {
    var item = NOTICES[n];
    if (!detailView || !item) return;

    var title = document.getElementById('detail-title');
    var meta = document.getElementById('detail-meta');
    var body = document.getElementById('detail-body');
    var related = document.getElementById('detail-related');

    if (title) title.textContent = item.title;
    if (meta) {
      meta.innerHTML = '<span>发布部门：' + item.dept + '</span>' +
        '<span>发布日期：' + item.date + '</span>' +
        '<span>文号：' + item.doc + '</span>' +
        '<span>阅读：' + item.views + '</span>';
    }
    if (body) body.innerHTML = item.body;
    document.title = item.title + ' | 物业公告 | 安新里社区智慧便民服务平台';

    if (related) {
      var order = ['1', '2', '4', '8'];
      var html = '';
      each(order, function (key) {
        if (key === String(n)) return;
        var it = NOTICES[key];
        html += '<a href="notice.html?n=' + key + '"><time>' + it.date.slice(5) + '</time>' + it.title + '</a>';
      });
      related.innerHTML = html;
    }
  }

  /* ---------------- 便民缴费 ---------------- */

  var ACCOUNTS = {
    '1-2-301': { owner: '王秀兰', room: '1 号楼 2 单元 301 室', area: '64.2' },
    '2-2-201': { owner: '李建国', room: '2 号楼 2 单元 201 室', area: '78.6' },
    '2-3-502': { owner: '陈志强', room: '2 号楼 3 单元 502 室', area: '78.6' },
    '3-1-102': { owner: '赵海涛', room: '3 号楼 1 单元 102 室', area: '61.8' },
    '3-3-401': { owner: '周敏', room: '3 号楼 3 单元 401 室', area: '70.1' }
  };

  function initPay() {
    var form = document.getElementById('pay-form');
    if (!form) return;

    var input = document.getElementById('household-id');
    var result = document.getElementById('pay-result');
    var banner = document.getElementById('result-banner');
    var resultBody = document.getElementById('result-body');
    var sync = document.getElementById('sync-note');
    var autoNote = document.getElementById('auto-note');
    var empty = document.getElementById('pay-empty');

    function showEmpty(text) {
      if (empty) {
        empty.textContent = text;
        empty.classList.add('is-visible');
      }
      if (result) result.classList.remove('is-visible');
    }

    function showResult() {
      if (result) result.classList.add('is-visible');
      if (empty) empty.classList.remove('is-visible');
      if (result && result.scrollIntoView) {
        result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    function renderSpecial() {
      banner.className = 'result-banner is-special';
      banner.textContent = '欠费 30 年 · 已减免 · 缴费人：本人';
      resultBody.innerHTML =
        '<table class="result-table">' +
        '<tr><th>户号</th><td>2-4-401</td><th>房屋</th><td>2 号楼 4 单元 401 室</td></tr>' +
        '<tr><th>建筑面积</th><td>61.4 平方米</td><th>欠费年限</th><td>30 年</td></tr>' +
        '<tr><th>应缴金额</th><td class="money">￥18,720.00</td><th>减免金额</th><td class="money">￥18,720.00</td></tr>' +
        '<tr><th>实缴金额</th><td class="money">￥0.00</td><th>缴费人</th><td>本人</td></tr>' +
        '<tr><th>房屋状态</th><td>设备间 B-04（2019-04 起）</td><th>档案状态</th><td>已封存（2021-04）</td></tr>' +
        '</table>';
      wrapTables();
      sync.hidden = false;
      sync.textContent = '本次查询记录已同步至 2019-04-04 值班日志';
      if (autoNote) {
        autoNote.hidden = false;
        autoNote.textContent = '该户 2019 年 4 月起的账单由系统自动生成，无人工录入记录。';
      }
      showResult();
    }

    function renderAccount(key) {
      var a = ACCOUNTS[key];
      banner.className = 'result-banner';
      banner.textContent = '查询成功 · 本期应缴 ￥66.00';
      resultBody.innerHTML =
        '<table class="result-table">' +
        '<tr><th>户号</th><td>' + key + '</td><th>房屋</th><td>' + a.room + '</td></tr>' +
        '<tr><th>建筑面积</th><td>' + a.area + ' 平方米</td><th>户主</th><td>' + a.owner + '</td></tr>' +
        '<tr><th>费用所属期</th><td>2026-11</td><th>缴费期限</th><td>2026-12-10</td></tr>' +
        '<tr><th>物业费</th><td class="money">￥52.00</td><th>生活垃圾处理费</th><td class="money">￥8.00</td></tr>' +
        '<tr><th>公共能耗费</th><td class="money">￥6.00</td><th>应缴合计</th><td class="money">￥66.00</td></tr>' +
        '<tr><th>状态</th><td colspan="3">未缴</td></tr>' +
        '</table>';
      wrapTables();
      sync.hidden = false;
      sync.textContent = '本次查询记录已同步至物业收费系统。';
      if (autoNote) autoNote.hidden = true;
      showResult();
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var raw = input.value.trim();
      var key = raw.replace(/\s+/g, '').replace(/[－—–]/g, '-').toUpperCase();

      if (!key) {
        showEmpty('请输入户号后再查询。');
        return;
      }
      if (vhs && vhs.acceptCode(raw)) {
        renderSpecial();
        setTimeout(function () {
          if (vhs) vhs.triggerClean();
        }, 600);
        return;
      }
      if (key === '2-4-401' || key === '4-401') {
        renderSpecial();
        return;
      }
      if (ACCOUNTS[key]) {
        renderAccount(key);
        return;
      }
      showEmpty('未查询到该户号，请核对后重试。');
    });
  }

  /* ---------------- 小区监控 ---------------- */

  function initCctv() {
    var screen = document.getElementById('cctv-screen');
    if (!screen) return;

    document.body.classList.add('cctv-page');

    var photo = document.getElementById('cam-photo');
    var video = document.getElementById('cam-video');
    var camClock = document.getElementById('cam-clock');
    var label = document.getElementById('cam-label');
    var status = document.getElementById('cam-status');
    var feed = document.getElementById('cam-feed');
    var name = document.getElementById('cam-name');
    var code = document.getElementById('cam-code');
    var buttons = document.querySelectorAll('.cam-item');

    var channels = {
      '1': { code: 'CAM-01', name: '1号楼南门', img: 'assets/day-entry.jpg', mode: 'normal' },
      '2': { code: 'CAM-02', name: '2号楼门厅', img: 'assets/day-lift.jpg', mode: 'normal' },
      '3': { code: 'CAM-03', name: '3号楼西侧', img: 'assets/day-corridor.jpg', mode: 'normal' },
      '4': { code: 'CAM-04B', listCode: 'CAM-04', name: '2号楼4单元 · 设备间通道', img: 'assets/cam04-corridor.jpg', mode: 'lost' }
    };

    var currentMode = 'normal';
    var camTimers = [];
    var jitterTimer = null;
    var lastVideoTime = 0;
    var loopCount = 0;

    function clearCamTimers() {
      each(camTimers, function (t) { clearTimeout(t); });
      camTimers = [];
      if (jitterTimer) {
        clearTimeout(jitterTimer);
        jitterTimer = null;
      }
      screen.classList.remove('is-jitter');
    }

    function resetScreen() {
      screen.classList.remove('is-black', 'is-flash', 'is-video', 'is-lost', 'is-jitter', 'noise-1', 'noise-2', 'noise-3');
      if (video) {
        video.pause();
        video.hidden = true;
        try { video.currentTime = 0; } catch (e) { /* ignore */ }
      }
      if (photo) photo.hidden = false;
    }

    function liveClock() {
      if (!camClock) return;
      camClock.removeAttribute('data-frozen');
      camClock.textContent = fmtDateTime(siteNow());
    }

    function freezeClock(text) {
      if (!camClock) return;
      camClock.setAttribute('data-frozen', '1');
      camClock.textContent = text;
    }

    function scheduleJitter() {
      jitterTimer = setTimeout(function () {
        if (currentMode !== 'normal') return;
        screen.classList.add('is-jitter');
        setTimeout(function () { screen.classList.remove('is-jitter'); }, 80);
        scheduleJitter();
      }, 4000 + Math.random() * 5000);
    }

    function select(id) {
      var ch = channels[id];
      if (!ch) return;

      clearCamTimers();
      resetScreen();
      currentMode = ch.mode === 'lost' ? 'lost' : 'normal';

      each(buttons, function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-cam') === id);
      });

      name.textContent = ch.name;

      if (ch.mode !== 'lost') {
        photo.src = ch.img;
        photo.hidden = false;
        label.textContent = ch.code;
        status.textContent = '实时画面';
        feed.textContent = '码流 2048 Kbps';
        code.textContent = '通道 ' + ch.code + ' · 在线';
        liveClock();
        scheduleJitter();
        return;
      }

      photo.src = ch.img;
      photo.hidden = true;
      screen.classList.add('is-black', 'is-lost');
      label.textContent = ch.listCode || ch.code;
      status.textContent = '信号丢失';
      feed.textContent = '—';
      code.textContent = '通道 ' + (ch.listCode || ch.code) + ' · 无信号';
      freezeClock(fmtDateTime(siteNow()));
      if (vhs) vhs.audio.once('elevator-ding', 0.35);

      camTimers.push(setTimeout(function () {
        screen.classList.remove('is-black');
        screen.classList.add('is-flash');
        photo.hidden = false;
      }, 2000));

      camTimers.push(setTimeout(function () {
        screen.classList.remove('is-flash');
        screen.classList.add('is-black');
        photo.hidden = true;
      }, 2200));

      camTimers.push(setTimeout(function () {
        screen.classList.remove('is-black');
        screen.classList.add('is-video');
        video.hidden = false;
        lastVideoTime = 0;
        loopCount = 0;
        try { video.currentTime = 0; } catch (e) { /* ignore */ }
        var p = video.play();
        if (p && p.catch) p.catch(function () { /* ignore */ });
        label.textContent = 'CAM-04B';
        status.textContent = '信号丢失';
        feed.textContent = '最后在线 2019-04-04 23:58';
        code.textContent = '通道 CAM-04B · 无信号';
        freezeClock('2019-04-04 04:04:04');
      }, 3700));
    }

    if (video) {
      video.addEventListener('timeupdate', function () {
        if (currentMode !== 'lost' || video.hidden) return;
        if (video.currentTime + 0.3 < lastVideoTime) {
          loopCount = Math.min(3, loopCount + 1);
          screen.classList.remove('noise-1', 'noise-2', 'noise-3');
          if (loopCount > 0) screen.classList.add('noise-' + loopCount);
        }
        lastVideoTime = video.currentTime;
      });
    }

    each(buttons, function (btn) {
      btn.addEventListener('click', function () { select(btn.getAttribute('data-cam')); });
    });

    select('1');
  }

  /* ---------------- 住户档案 ---------------- */

  function initArchive() {
    var app = document.getElementById('archive-app');
    if (!app) return;

    var gate = document.getElementById('archive-gate');
    var dash = document.getElementById('archive-dashboard');
    var form = document.getElementById('archive-form');
    var input = document.getElementById('staff-id');
    var error = document.getElementById('gate-error');
    var logout = document.getElementById('archive-logout');
    var onlineEl = document.getElementById('archive-online');

    function showDashboard() {
      if (gate) gate.hidden = true;
      if (dash) dash.hidden = false;
    }

    function showGate() {
      if (dash) dash.hidden = true;
      if (gate) gate.hidden = false;
      if (input) { input.value = ''; input.focus(); }
      if (error) error.hidden = true;
    }

    if (safeSessionGet(STAFF_KEY) === STAFF_ID) showDashboard();

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var value = input.value.trim().replace(/\s+/g, '').toUpperCase();
        if (value === STAFF_ID || value === 'A0921') {
          safeSessionSet(STAFF_KEY, STAFF_ID);
          showDashboard();
        } else {
          if (error) error.hidden = false;
          input.focus();
        }
      });
    }

    if (logout) {
      logout.addEventListener('click', function () {
        safeSessionRemove(STAFF_KEY);
        showGate();
      });
    }

    var photoModal = document.getElementById('photo-modal');
    var photoRow = document.querySelector('.archive-photo-row');
    var photoOpeners = document.querySelectorAll('[data-photo-open]');
    var photoClosers = document.querySelectorAll('[data-photo-close]');

    function openPhotoModal() {
      if (!photoModal) return;
      photoModal.hidden = false;
      document.body.classList.add('modal-open');
      var close = photoModal.querySelector('.photo-modal-close');
      if (close) close.focus();
    }

    function closePhotoModal() {
      if (!photoModal) return;
      photoModal.hidden = true;
      document.body.classList.remove('modal-open');
    }

    if (photoRow) photoRow.addEventListener('click', openPhotoModal);
    each(photoOpeners, function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openPhotoModal();
      });
    });
    each(photoClosers, function (el) {
      el.addEventListener('click', closePhotoModal);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && photoModal && !photoModal.hidden) closePhotoModal();
    });

    function updateArchiveOnline() {
      if (!onlineEl) return;
      var d = siteNow();
      var mins = d.getHours() * 60 + d.getMinutes();
      onlineEl.textContent = (mins >= 244 && mins < 360) ? '188' : '187';
    }

    updateArchiveOnline();
    setInterval(updateArchiveOnline, 1000);
  }

  /* ---------------- 在线客服 ---------------- */

  function initKefu() {
    var log = document.getElementById('chat-log');
    if (!log) return;

    var form = document.getElementById('chat-form');
    var input = document.getElementById('chat-input');
    var quick = document.getElementById('chat-quick');
    var typing = document.getElementById('chat-typing');
    var locked = false;

    var DARK_WORDS = ['4-401', '401', '那间房', '回来', '值班', '半夜', '深夜', '敲门', '2019', '封存', '设备间', '档案', 'b-04'];

    var RULES = [
      {
        keys: ['物业费', '缴费', '水费', '电费', '账单', '多少钱'],
        text: '您好，物业费可在「便民缴费」页面输入户号查询。夜间值班以系统记录为准，那间房的账单会单独核对。'
      },
      {
        keys: ['电梯', '报修', '维修', '坏了', '漏水', '停电', '没水'],
        text: '您好，已为您登记报修。值班师傅会在 04:04 后上门，请留在那间房内待候。'
      },
      {
        keys: ['停水', '来水', '供水'],
        text: '您好，停水通知以「物业公告」为准。值班人员正在处理，请您回来后留意门口通知。'
      },
      {
        keys: ['监控', '摄像头', '录像'],
        text: '您好，公共区域监控可在「小区监控」页面查看。值班室每晚都有人，那间房的通道请走东门。'
      },
      {
        keys: ['门禁', '门卡', '钥匙', '访客'],
        text: '您好，门禁与档案问题请到「住户档案」页面核对。值班人员会在今晚巡查，那间房需要本人回来办理。'
      },
      {
        keys: ['投诉', '噪音', '扰民', '卫生', '垃圾'],
        text: '您好，已记录您的意见。值班人员会在今晚巡查，那间房的情况我们会继续跟进。'
      }
    ];

    var DEFAULT_REPLY = '您好，小安已收到您的问题。建议您联系值班室，或待候工作人员回复。';

    function timeNow() {
      var d = siteNow();
      return pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function addMessage(who, text) {
      var wrap = document.createElement('div');
      wrap.className = 'msg ' + (who === 'user' ? 'msg-user' : 'msg-bot');

      var avatar = document.createElement('span');
      avatar.className = 'msg-avatar';
      avatar.textContent = who === 'user' ? '我' : '安';

      var body = document.createElement('div');
      body.className = 'msg-body';

      var name = document.createElement('div');
      name.className = 'msg-name';
      name.textContent = who === 'user' ? '我' : '小安';

      var bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.textContent = text;

      var time = document.createElement('div');
      time.className = 'msg-time';
      time.textContent = timeNow();

      body.appendChild(name);
      body.appendChild(bubble);
      body.appendChild(time);
      wrap.appendChild(avatar);
      wrap.appendChild(body);

      log.appendChild(wrap);
      log.scrollTop = log.scrollHeight;
    }

    function botReply(text, keepTyping) {
      if (typing) typing.classList.add('is-visible');
      log.scrollTop = log.scrollHeight;

      setTimeout(function () {
        if (typing) typing.classList.remove('is-visible');
        addMessage('bot', text);
        if (keepTyping) {
          setTimeout(function () {
            if (typing) {
              typing.classList.add('is-visible');
              log.scrollTop = log.scrollHeight;
            }
          }, 500);
        }
      }, 520);
    }

    function respond(text) {
      if (locked) return;

      var value = text.trim();
      if (!value) return;

      var lower = value.toLowerCase();
      var dark = DARK_WORDS.some(function (word) { return lower.indexOf(word) !== -1; });
      if (dark) {
        locked = true;
        if (vhs) vhs.audio.once('phone-busy', 0.30);
        botReply('你今天回来吗？', true);
        return;
      }

      var rule = null;
      for (var i = 0; i < RULES.length; i++) {
        if (RULES[i].keys.some(function (word) { return value.indexOf(word) !== -1; })) {
          rule = RULES[i];
          break;
        }
      }
      botReply(rule ? rule.text : DEFAULT_REPLY, false);
    }

    function send(text) {
      var value = text.trim();
      if (!value) return;
      addMessage('user', value);
      if (input) input.value = '';
      respond(value);
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        send(input.value);
      });
    }

    if (quick) {
      quick.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button[data-q]') : null;
        if (!btn) return;
        send(btn.getAttribute('data-q'));
      });
    }

    addMessage('bot', '您好，我是小安。请问有什么可以帮您？');

    var topic = new URLSearchParams(window.location.search).get('topic');
    if (topic === 'repair') {
      setTimeout(function () { send('电梯坏了怎么办？'); }, 600);
    } else if (topic === 'pay') {
      setTimeout(function () { send('物业费怎么交？'); }, 600);
    }
  }

  /* ---------------- 启动 ---------------- */

  ready(function () {
    initGate();
    initVHS();

    updateClocks();
    setInterval(updateClocks, 1000);

    renderCounters();
    tickCounters();
    setInterval(tickCounters, 1000);

    initNotice();
    initPay();
    initCctv();
    initArchive();
    initKefu();
    wrapTables();

    var hashId = window.location.hash.slice(1);
    if (hashId) {
      var hashTarget = document.getElementById(hashId);
      if (hashTarget && hashTarget.tagName === 'DETAILS') hashTarget.open = true;
    }

    initTitleFlash();
    initHomeGlitch();
    initXiaoanWidget();
  });
})();
