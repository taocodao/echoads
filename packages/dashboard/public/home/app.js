/* ArenzaTV landing page interactions.
   The demo loop rebuilds the arenza.tv/game phone preview with simulated data. */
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
    var main = $('#appMain'), qText = $('#qText'), qPts = $('#qPts'), qBar = $('#qBar');
    var pickA = $('#pickA'), pickB = $('#pickB'), hint = $('.q-hint', stage);
    var resCard = $('.card-result', stage), resTitle = $('#resTitle'), resSub = $('#resSub');
    var fly = $('#fly'), ptsEl = $('#pts'), prizeDone = $('#prizeDone');
    var scoreA = $('#scoreA'), scoreB = $('#scoreB'), ball = $('#ball'), flash = $('#tvFlash'), tvLead = $('#tvLead');
    var clockEls = [$('#clock'), $('#clock2')];
    var statPlayers = $('#statPlayers'), statRedeem = $('#statRedeem'), statOpt = $('#statOpt');
    var rows = {};
    $$('#boardRows .row').forEach(function (r) { rows[r.dataset.id] = r; });
    var tvNames = { dana: 'Dana R.', marcus: 'Marcus', you: 'Table 12', priya: 'Priya' };

    var SCEN = [
      { q: 'Does this drive end in a touchdown?', a: 'Yes', b: 'No', correct: 'a', pts: 150, from: 62, mid: 34, to: 5, flash: 'Touchdown', team: 'a', add: 7 },
      { q: 'Next play: run or pass?', a: 'Run', b: 'Pass', correct: 'b', pts: 100, from: 22, mid: 26, to: 58, flash: '22-yard pass', team: null, add: 0 },
      { q: 'Is the 42-yard field goal good?', a: 'Yes', b: 'No', correct: 'a', pts: 120, from: 58, mid: 60, to: 97, flash: 'Field goal', team: 'b', add: 3 }
    ];
    var st, offscreen = false, userPaused = false, paused = false, pickResolve = null, secs;
    var demoStatus = $('#demoStatus'), demoToggle = $('#demoToggle');
    function syncPause() { paused = offscreen || userPaused; }

    function reset() {
      st = { pts: 1250, a: 17, b: 20, prize: false, board: { dana: 1520, marcus: 1380, you: 1250, priya: 1190 } };
      secs = 8 * 60 + 44;
      ptsEl.textContent = fmt(st.pts);
      scoreA.textContent = st.a; scoreB.textContent = st.b;
      statPlayers.textContent = '37'; statRedeem.textContent = '10'; statOpt.textContent = '26';
      prizeDone.classList.remove('show');
      renderBoard(); renderClock();
    }
    function renderBoard() {
      var ids = Object.keys(st.board).sort(function (x, y) { return st.board[y] - st.board[x]; });
      ids.forEach(function (id, i) {
        var r = rows[id];
        r.style.setProperty('--i', i);
        $('i', r).textContent = i + 1;
        $('b', r).textContent = fmt(st.board[id]);
      });
      tvLead.textContent = '1 ' + tvNames[ids[0]] + ' ' + fmt(st.board[ids[0]]) + '  \u00B7  2 ' + tvNames[ids[1]] + ' ' + fmt(st.board[ids[1]]);
    }
    function renderClock() {
      var m = Math.floor(secs / 60), s = secs % 60, t = m + ':' + (s < 10 ? '0' : '') + s;
      clockEls.forEach(function (el) { if (el) el.textContent = t; });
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
    function waitPick(autoMs, autoPick) {
      return new Promise(function (res) {
        pickResolve = res;
        if (reduce) return; // wait for a real tap
        wait(autoMs).then(function () {
          if (pickResolve === res) { pickResolve = null; res({ pick: autoPick, user: false }); }
        });
      });
    }
    [pickA, pickB].forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!pickResolve) return;
        var r = pickResolve; pickResolve = null;
        r({ pick: btn.dataset.pick, user: true });
      });
    });
    function bump(el, val) { el.textContent = val; restart(el, 'bump'); }
    function setState(s) { main.dataset.state = s; }

    async function round(sc, idx) {
      // 1. "Next pick incoming"
      setState('incoming');
      ball.style.setProperty('--x', sc.from);
      if (idx === 1) { bump(statPlayers, '38'); bump(statOpt, '27'); }
      await wait(2300);

      // 2. Question with countdown
      qText.textContent = sc.q; qPts.textContent = sc.pts;
      pickA.textContent = sc.a; pickB.textContent = sc.b;
      [pickA, pickB].forEach(function (b) { b.classList.remove('sel', 'dim'); b.disabled = false; });
      hint.textContent = 'Tap to try it. Free to play.';
      qBar.style.animationPlayState = 'running';
      qBar.style.setProperty('--dur', '5s');
      restart(qBar, 'run');
      setState('question');
      ball.style.setProperty('--x', sc.mid);
      var res = await waitPick(3300, sc.correct);
      var chosen = res.pick === 'a' ? pickA : pickB, other = res.pick === 'a' ? pickB : pickA;
      chosen.classList.add('sel'); other.classList.add('dim');
      pickA.disabled = pickB.disabled = true;
      qBar.style.animationPlayState = 'paused';
      hint.textContent = res.user ? 'Pick locked in.' : 'Auto-picked for the demo.';
      await wait(1200);

      // 3. The play happens on the TV
      ball.style.setProperty('--x', sc.to);
      await wait(900);
      flash.textContent = sc.flash; restart(flash, 'show');
      if (sc.team === 'a') { st.a += sc.add; bump(scoreA, st.a); }
      if (sc.team === 'b') { st.b += sc.add; bump(scoreB, st.b); }
      await wait(700);

      // 4. Result, points fly up, standings move
      var hit = res.pick === sc.correct;
      resCard.classList.toggle('hit', hit); resCard.classList.toggle('miss', !hit);
      resTitle.textContent = hit ? 'Correct' : 'Not this time';
      resSub.textContent = hit ? 'You called it. Standings updated.' : 'No points this round. Next pick is coming.';
      if (res.user && demoStatus) demoStatus.textContent = hit ? 'Correct. Plus ' + sc.pts + ' points.' : 'Not this time. No points this round.';
      setState('result');
      if (hit) {
        fly.textContent = '+' + sc.pts + ' PTS'; restart(fly, 'go');
        var from = st.pts; st.pts += sc.pts; st.board.you = st.pts;
        tween(from, st.pts, 900, function (v) { ptsEl.textContent = fmt(v); });
        await wait(500);
        renderBoard();
      }
      await wait(2300);

      // 5. Venue prize, then redemption logged on the venue side
      if (hit && !st.prize) {
        st.prize = true;
        prizeDone.classList.remove('show');
        setState('prize');
        await wait(2400);
        prizeDone.classList.add('show');
        bump(statRedeem, '11');
        await wait(2600);
      }
    }
    async function loop() {
      for (;;) {
        reset();
        for (var i = 0; i < SCEN.length; i++) await round(SCEN[i], i);
        await wait(1200);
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
    if (!reduce) setInterval(function () { if (paused) return; secs = secs > 0 ? secs - 1 : 8 * 60 + 44; renderClock(); }, 1000);
    loop();
  }

  /* ---------- Game night pipeline ---------- */
  var pipe = $('#pipe');
  if (pipe) {
    var pnodes = $$('.pnode', pipe), plines = $$('.pline', pipe), logBody = $('#logBody'), replay = $('#replay');
    var LOG = [
      ['6:40 PM', 'Tent cards out on 14 tables'],
      ['6:55 PM', 'Table 12 scans in. Four players join'],
      ['7:10 PM', 'Kickoff. First pick drops'],
      ['7:48 PM', 'Leaderboard up on TV 3. Table 7 leads'],
      ['9:36 PM', 'Final whistle. 11 prizes redeemed'],
      ['Mon 8 AM', 'Report sent: 38 players, 27 opted in']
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
    if (replay) replay.addEventListener('click', runPipe);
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

  /* ---------- Trial form: composes an email, no backend ---------- */
  var form = $('#trialForm'), note = $('#formNote');
  if (form) form.noValidate = true;
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, f = form.elements;
    ['venue', 'city', 'email'].forEach(function (n) {
      var bad = !f[n].value.trim() || (n === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f[n].value.trim()));
      f[n].classList.toggle('bad', bad);
      f[n].setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && ok) { f[n].focus(); ok = false; }
    });
    if (!ok) { note.textContent = 'Please fill in your venue, city and a valid email.'; return; }
    var body = 'Venue: ' + f.venue.value.trim() + '\nCity and state: ' + f.city.value.trim() + '\nEmail: ' + f.email.value.trim() + '\nScreens showing games: ' + f.screens.value + '\n\nI would like to start the 30-day free trial.';
    window.location.href = 'mailto:eric@arenza.tv?subject=' + encodeURIComponent('Founding venue trial: ' + f.venue.value.trim()) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Your email app should open with your details filled in. If it does not, write to eric@arenza.tv.';
  });
})();
