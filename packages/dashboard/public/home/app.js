/* ArenzaTV split-window landing page interactions.
   The demo loop uses simulated data only. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  function tween(from, to, ms, onStep) {
    if (reduce || ms <= 0) { onStep(to); return; }
    var t0 = performance.now();
    (function frame(now) {
      var k = Math.min(1, (now - t0) / ms);
      onStep(from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(frame);
    })(t0);
  }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  /* ---------- Scroll progress + nav ---------- */
  var bar = $('#progressBar'), nav = $('#nav'), ticking = false;
  var fillEl = $('#fillText'), words = [];
  if (fillEl) {
    var parts = fillEl.textContent.trim().split(/\s+/);
    fillEl.textContent = '';
    parts.forEach(function (w, i) {
      var sp = document.createElement('span');
      sp.className = 'w'; sp.textContent = w;
      fillEl.appendChild(sp);
      if (i < parts.length - 1) fillEl.appendChild(document.createTextNode(' '));
      words.push(sp);
    });
  }
  function onScroll() {
    ticking = false;
    var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (nav) nav.classList.toggle('stuck', y > 24);
    if (fillEl) {
      var r = fillEl.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * 0.88 - r.top) / (vh * 0.5 + r.height * 0.6);
      var n = Math.round(Math.max(0, Math.min(1, p)) * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < n);
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Reveal on scroll, with stagger ---------- */
  ['.stats', '.bento', '.plans', '.rules', '.partner-cards'].forEach(function (sel) {
    $$(sel).forEach(function (group) {
      $$(':scope > .reveal', group).forEach(function (el, i) { el.style.setProperty('--d', (i * 0.08) + 's'); });
    });
  });
  function runCounts(root) {
    $$('.count', root).forEach(function (el) {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      var to = parseFloat(el.dataset.to);
      tween(0, to, 1400, function (v) { el.textContent = fmt(v); });
    });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add('in');
        runCounts(el);
        io.unobserve(el);
        setTimeout(function () { el.style.removeProperty('--d'); }, 1400);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); runCounts(el); });
  }

  /* ---------- Hero demo loop ---------- */
  var stage = $('#stage');
  if (stage) {
    var panel = $('#panel'), cueEl = $('#aiCue'), stripLabel = $('#stripLabel'), stripRight = $('#stripRight');
    var clockEl = $('#clock'), clockWrap = $('#clockWrap'), adBar = $('#adBar');
    var ctaClaim = $('#ctaClaim'), ctaJoin = $('#ctaJoin'), ctaOrder = $('#ctaOrder');
    var badgeClub = $('#badgeClub'), badgeOrder = $('#badgeOrder'), passDone = $('#passDone');
    var tabOffers = $('#tabOffers'), tabWallet = $('#tabWallet');
    var statShown = $('#statShown'), statClaim = $('#statClaim'), statJoin = $('#statJoin'), statConf = $('#statConf');
    var demoStatus = $('#demoStatus'), demoToggle = $('#demoToggle');
    var ai = [0, 1, 2].map(function (i) {
      return { row: $('#aiRow' + i), who: $('#aiWho' + i), why: $('#aiWhy' + i), pill: $('#aiPill' + i) };
    });

    var SCEN = [
      { cue: 'Timeout cue from the game clock', ad: true, rows: [
        { who: 'Viewer 1 (this phone)', why: 'Lapsed diner, 1.4 mi, opted in', dec: 'show', pill: 'SHOW 91' },
        { who: 'Viewer 2', why: 'Outside the service area', dec: 'skip', pill: 'SKIP' },
        { who: 'Viewer 3', why: 'Personalized ads turned off', dec: 'generic', pill: 'GENERIC' } ] },
      { cue: 'Quarter break cue from the schedule', ad: false, rows: [
        { who: 'Viewer 1 (this phone)', why: 'No nearby offer fits this break', dec: 'skip', pill: 'SKIP' },
        { who: 'Viewer 2', why: 'Regular guest, 0.8 mi, opted in', dec: 'show', pill: 'SHOW 88' },
        { who: 'Viewer 3', why: 'Personalized ads turned off', dec: 'generic', pill: 'GENERIC' } ] }
    ];
    var secs, offscreen = false, userPaused = false, paused = false, actResolve = null, acts, scenIdx = 0;
    var BASE = { shown: 128, claim: 19, join: 7, conf: 4 };
    var counts;
    function syncPause() { paused = offscreen || userPaused; }

    function setState(s) {
      panel.dataset.state = s;
      var wallet = s === 'pass';
      tabOffers.classList.toggle('on', !wallet); tabWallet.classList.toggle('on', wallet);
    }
    function renderClock() {
      var m = Math.floor(secs / 60), s = secs % 60;
      clockEl.textContent = m + ':' + (s < 10 ? '0' : '') + s;
    }
    function bump(el, val) { el.textContent = val; restart(el, 'bump'); }
    function resetAi(rows, cue) {
      cueEl.textContent = cue || 'Waiting for a break';
      ai.forEach(function (a, i) {
        a.row.className = 'ai-row' + (i === 0 ? ' me' : '');
        if (rows) { a.who.textContent = rows[i].who; a.why.textContent = rows[i].why; a.pill.textContent = rows[i].pill; }
      });
    }
    function reset() {
      secs = 8 * 60 + 44;
      counts = { shown: BASE.shown, claim: BASE.claim, join: BASE.join, conf: BASE.conf };
      statShown.textContent = counts.shown; statClaim.textContent = counts.claim;
      statJoin.textContent = counts.join; statConf.textContent = counts.conf;
      resetAi(SCEN[0].rows, null);
      setState('idle');
      renderClock();
    }
    function wait(ms) {
      if (reduce) ms = Math.min(ms, 1800);
      return new Promise(function (res) {
        var left = ms;
        var id = setInterval(function () {
          if (paused) return;
          left -= 100;
          if (left <= 0) { clearInterval(id); res(); }
        }, 100);
      });
    }
    function setCta(btn, on) { btn.classList.toggle('done', on); }
    function waitActs(autoMs) {
      return new Promise(function (res) {
        actResolve = res;
        if (reduce) return;
        wait(autoMs).then(function () {
          if (actResolve === res) { actResolve = null; res({ claim: true, join: true, auto: true }); }
        });
      });
    }
    [ctaClaim, ctaJoin, ctaOrder].forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!panel.dataset.state || panel.dataset.state !== 'ad') return;
        var act = btn.dataset.act;
        acts[act] = true;
        setCta(btn, true);
        if (act === 'claim' && actResolve) { var r = actResolve; actResolve = null; r(acts); }
      });
    });

    async function round(sc) {
      acts = { claim: false, join: false, order: false };
      [ctaClaim, ctaJoin, ctaOrder].forEach(function (b) { setCta(b, false); });
      badgeClub.classList.remove('show'); badgeOrder.classList.remove('show'); passDone.classList.remove('show');

      // 1. Stream plays, nothing happens in the panel
      resetAi(sc.rows, 'Waiting for a break');
      setState('idle');
      stripLabel.textContent = 'Live stream'; stripRight.textContent = 'Offers at breaks';
      clockWrap.classList.remove('brk');
      await wait(2600);

      // 2. A break cue fires, AI checks each viewer
      clockWrap.classList.add('brk');
      stripLabel.textContent = 'Break'; stripRight.textContent = 'Matching';
      cueEl.textContent = sc.cue;
      setState('match');
      await wait(1200);
      for (var i = 0; i < 3; i++) {
        ai[i].row.classList.add('decided', sc.rows[i].dec);
        await wait(700);
      }
      bump(statShown, ++counts.shown);
      await wait(500);

      // 3. Matched viewer sees the offer, others do not
      if (!sc.ad) {
        stripLabel.textContent = 'Break'; stripRight.textContent = 'No offer for you';
        setState('skip');
        if (demoStatus) demoStatus.textContent = 'No offer matched this viewer. No ad shown.';
        await wait(3600);
        return;
      }
      stripLabel.textContent = 'Sponsored'; stripRight.textContent = 'Local, 17s';
      setState('ad');
      adBar.style.setProperty('--dur', '6s');
      restart(adBar, 'run');
      var res = await waitActs(4200);
      if (res.auto) { acts.claim = true; setCta(ctaClaim, true); await wait(500); if (!acts.join) { acts.join = true; setCta(ctaJoin, true); } }
      await wait(res.auto ? 700 : 1700);

      // 4. Claim saves a pass to the wallet, join adds the club badge
      bump(statClaim, ++counts.claim);
      if (acts.join) { bump(statJoin, ++counts.join); badgeClub.classList.add('show'); }
      if (acts.order) badgeOrder.classList.add('show');
      stripLabel.textContent = 'Wallet'; stripRight.textContent = 'Offer saved';
      if (demoStatus) demoStatus.textContent = 'Offer claimed and saved to the wallet.';
      setState('pass');
      await wait(2800);

      // 5. Staff confirm at the counter, sponsor count moves
      passDone.classList.add('show');
      bump(statConf, ++counts.conf);
      await wait(3000);
    }
    async function loop() {
      for (;;) {
        reset();
        for (var i = 0; i < SCEN.length; i++) { scenIdx = i; await round(SCEN[i]); }
        await wait(1000);
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { offscreen = !e[0].isIntersecting || document.hidden; syncPause(); }, { threshold: 0.05 }).observe(stage);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) offscreen = true; else { var r = stage.getBoundingClientRect(); offscreen = r.bottom < 0 || r.top > window.innerHeight; } syncPause(); });
    if (demoToggle) demoToggle.addEventListener('click', function () {
      userPaused = !userPaused; syncPause();
      document.documentElement.classList.toggle('motion-paused', userPaused);
      demoToggle.textContent = userPaused ? 'Play demo' : 'Pause demo';
      demoToggle.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
    });
    if (!reduce) setInterval(function () {
      if (paused || panel.dataset.state !== 'idle') return;
      secs = secs > 0 ? secs - 1 : 8 * 60 + 44; renderClock();
    }, 1000);
    loop();
  }

  /* ---------- Break pipeline ---------- */
  var pipe = $('#pipe');
  if (pipe) {
    var pnodes = $$('.pnode', pipe), plines = $$('.pline', pipe), logBody = $('#logBody'), replay = $('#replay');
    var LOG = [
      ['Setup', 'Stream link added. Embed check passes'],
      ['Setup', 'Split window opens. Stream on top'],
      ['Q2 4:10', 'Timeout cue fires from the game clock'],
      ['Q2 4:09', 'Matching: 1 offer, 1 skip, 1 generic ad'],
      ['Q2 3:52', 'Viewer claims the offer and joins the club'],
      ['Mon 8 AM', 'Staff confirmed 21 of 58 claims. Report sent']
    ];
    var runId = 0;
    var pause = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    function logLine(i) {
      var p = document.createElement('p'), t = document.createElement('span');
      t.textContent = LOG[i][0];
      p.appendChild(t); p.appendChild(document.createTextNode(LOG[i][1]));
      logBody.appendChild(p);
    }
    async function runPipe() {
      var id = ++runId;
      pnodes.forEach(function (n) { n.classList.remove('active', 'done'); });
      plines.forEach(function (l) { l.classList.remove('flowing', 'done'); });
      logBody.textContent = '';
      if (reduce) {
        pnodes.forEach(function (n) { n.classList.add('done'); });
        plines.forEach(function (l) { l.classList.add('done'); });
        LOG.forEach(function (_, i) { logLine(i); });
        return;
      }
      for (var i = 0; i < pnodes.length; i++) {
        pnodes[i].classList.add('active');
        if (window.__followPipe) {
          var nr = pnodes[i].getBoundingClientRect(), hh = (nav ? nav.offsetHeight : 110) + 16;
          if (nr.bottom > window.innerHeight - 60) window.scrollBy({ top: nr.bottom - window.innerHeight + 140, behavior: 'smooth' });
          else if (nr.top < hh) window.scrollBy({ top: nr.top - hh - 40, behavior: 'smooth' });
        }
        await pause(350); if (id !== runId) return;
        logLine(i);
        await pause(950); if (id !== runId) return;
        pnodes[i].classList.remove('active'); pnodes[i].classList.add('done');
        if (plines[i]) {
          plines[i].classList.add('flowing');
          await pause(650); if (id !== runId) return;
          plines[i].classList.remove('flowing'); plines[i].classList.add('done');
        }
      }
    }
    window.__runPipe = runPipe;
    if (replay) replay.addEventListener('click', function () { window.__followPipe = false; runPipe(); });
    if ('IntersectionObserver' in window) {
      var pio = new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { runPipe(); pio.disconnect(); }
      }, { threshold: 0.3 });
      pio.observe(pipe);
    } else { runPipe(); }
  }

  /* ---------- Pricing toggle ---------- */
  var tg = $$('.toggle button');
  tg.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var k = btn.dataset.bill;
      tg.forEach(function (b) { var on = b === btn; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      $$('.price').forEach(function (p) {
        var b = $('b', p), s = $('small', p);
        b.textContent = b.dataset[k]; s.textContent = s.dataset[k];
        restart(b, 'swap');
      });
    });
  });

  /* ---------- Cursor spotlight on tiles and the rules section ---------- */
  if (window.matchMedia('(hover: hover)').matches) {
    $$('.tile').forEach(function (t) {
      t.addEventListener('pointermove', function (e) {
        var r = t.getBoundingClientRect();
        t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        t.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    var rules = $('.sec-rules'), spot = $('.spot');
    if (rules && spot) rules.addEventListener('pointermove', function (e) {
      var r = rules.getBoundingClientRect();
      spot.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      spot.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }

  /* ---------- Demo request form: composes an email, no backend ---------- */
  var form = $('#trialForm'), note = $('#formNote');
  if (form) form.noValidate = true;
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, f = form.elements;
    ['org', 'email'].forEach(function (n) {
      var bad = !f[n].value.trim() || (n === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f[n].value.trim()));
      f[n].classList.toggle('bad', bad);
      f[n].setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && ok) { f[n].focus(); ok = false; }
    });
    if (!ok) { note.textContent = 'Please fill in your organization and a valid email.'; return; }
    var body = 'Organization: ' + f.org.value.trim() + '\nStream link: ' + (f.stream.value.trim() || 'not provided') + '\nEmail: ' + f.email.value.trim() + '\nI am a: ' + f.role.value + '\n\nI would like a demo of the split window.';
    window.location.href = 'mailto:eric@arenza.tv?subject=' + encodeURIComponent('Split window demo: ' + f.org.value.trim()) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Your email app should open with your details filled in. If it does not, write to eric@arenza.tv.';
  });

  /* ---------- Section links: active underline, tight scroll, replay ---------- */
  (function () {
    var links = $$('.az-sub a');
    if (!links.length) return;
    var navEl = $('#nav'), lock = 0, current = null;
    function secOf(a) { var h = a.getAttribute('href'); return h === '#top' ? $('#top') : $(h); }
    function setActive(a) {
      current = a;
      links.forEach(function (l) { var on = l === a; l.classList.toggle('on', on); if (on) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current'); });
    }
    function spy() {
      if (Date.now() < lock) return;
      var line = (navEl ? navEl.offsetHeight : 110) + 60, best = links[0];
      links.forEach(function (a) {
        var s = secOf(a); if (!s || a.getAttribute('href') === '#top') return;
        if (s.getBoundingClientRect().top <= line) best = a;
      });
      if (window.scrollY < 200) best = links[0];
      if (best !== current) setActive(best);
    }
    window.addEventListener('scroll', spy, { passive: true });
    spy();
    links.forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var sec = secOf(a); if (!sec) return;
        ev.preventDefault();
        setActive(a); lock = Date.now() + 1200;
        var isHome = a.getAttribute('href') === '#top';
        var hh = navEl ? navEl.offsetHeight : 110;
        var top = isHome ? 0 : sec.getBoundingClientRect().top + window.scrollY + (parseFloat(getComputedStyle(sec).paddingTop) || 0) - hh - 14;
        var rv = isHome ? [] : $$('.reveal', sec);
        rv.forEach(function (el) { el.classList.remove('in'); });
        $$('.count', sec).forEach(function (c) { delete c.dataset.done; });
        window.__followPipe = false;
        window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
        try { history.replaceState(null, '', isHome ? location.pathname : a.getAttribute('href')); } catch (e) {}
        setTimeout(function () {
          rv.forEach(function (el, i) {
            el.style.setProperty('--d', (i * 0.06) + 's');
            el.classList.add('in'); runCounts(el);
            setTimeout(function () { el.style.removeProperty('--d'); }, 1400);
          });
          if (a.getAttribute('href') === '#how' && window.__runPipe) { window.__followPipe = true; window.__runPipe(); }
        }, reduce ? 0 : 650);
      });
    });
  })();
})();
