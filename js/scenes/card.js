/* js/scenes/card.js · scene 6 `card`: Keepsake Polaroid Letter Card
   Brings the warm frosted-cream Polaroid portrait + poetic slide/full-letter card
   from the custom redesign into Shizu-ka's "Your Name in Lights" show, keeping
   full compatibility with config.js, letter.js ("Save as Picture"), the receded
   marquee sign, flip SFX, swipe/keyboard controls, and the curtain finale. */
(function (BDAY) {
  'use strict';
  var DEF, C = null, stage = null, cardEl = null, slides = [];
  var viewport = null, fullLetter = null, progressWrap = null, progressFill = null;
  var chapterEl = null, prevBtn = null, nextBtn = null, autoBtn = null, fullBtn = null, saveBtn = null;
  var offBtn = null, k = 1, autoplay = true, fullOpen = false, timer = 0, rawCards = [];
  var AUTO_MS = 6800;

  function U() { return BDAY.util; }
  function total() { return slides.length; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function tx(key, fallback) {
    var v = BDAY.t(key);
    return v === null || v === undefined ? fallback : v;
  }
  function still(el) {
    if (!el || typeof el.getAnimations !== 'function') return;
    try { el.getAnimations().forEach(function (a) { a.cancel(); }); } catch (e) { /* ignore */ }
  }
  function focusTo(el) {
    if (!el || el.hidden) return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* ignore */ } }
  }

  /* Avoid repeating the card's title/subtitle when card 1 matches them */
  function buildSlides(list) {
    var h = String(tx('card.heading', '')).trim().toLowerCase();
    var sh = String(tx('card.subheading', '')).trim().toLowerCase();
    if (list.length > 1) {
      var first = list[0] || [];
      var joined = first.map(function (l) { return String(l).trim().toLowerCase(); });
      if (joined.length <= 2 && h && joined[0] === h && (!sh || !joined[1] || joined[1] === sh)) {
        return list.slice(1);
      }
    }
    return list.slice();
  }

  function isQuoteLine(text) {
    var s = String(text || '').trim();
    return (s.charAt(0) === '"' && s.charAt(s.length - 1) === '"') ||
           (s.charAt(0) === '“' && s.charAt(s.length - 1) === '”');
  }

  function isClosingCard(idx, n) {
    return idx === n - 1;
  }

  function stopTimer() {
    if (timer) {
      window.clearInterval(timer);
      timer = 0;
    }
  }

  function startTimer() {
    stopTimer();
    if (!autoplay || fullOpen || k >= total()) return;
    timer = window.setInterval(function () {
      if (k < total()) {
        goTo(C, k + 1, false);
      } else {
        stopTimer();
      }
    }, AUTO_MS);
  }

  function placeSpot() {
    if (!cardEl || !cardEl.getClientRects().length) return;
    var r = cardEl.getBoundingClientRect();
    var half = Math.sqrt(r.width * r.width + r.height * r.height) / 2;
    BDAY.room.place({ spot: { x: r.left + r.width / 2, y: r.top + r.height / 2, r: (half + 120) / 0.72 } });
  }

  function announce() {
    var lines = rawCards[k - 1] || [];
    var label = BDAY.t('card.cardLabel', { n: k, total: total() });
    BDAY.ui.say((label ? label + '\n' : '') + lines.join('\n'));
  }

  function updateUI(ctx, fromUser) {
    var n = total();
    slides.forEach(function (el, i) {
      var active = (i + 1) === k;
      el.classList.toggle('is-active', active);
      if (active) el.removeAttribute('aria-hidden');
      else el.setAttribute('aria-hidden', 'true');
    });

    if (chapterEl) {
      chapterEl.textContent = fullOpen ? tx('card.readFull', 'Full Note') : (pad2(k) + ' / ' + pad2(n));
    }
    if (progressFill) {
      progressFill.style.width = (Math.max(1, k) / Math.max(1, n) * 100).toFixed(2) + '%';
    }
    if (prevBtn) prevBtn.disabled = k <= 1;
    if (nextBtn) nextBtn.disabled = k >= n;

    var atEnd = k >= n;
    if (autoBtn) {
      if (atEnd) autoBtn.textContent = tx('card.replayNotes', 'Replay');
      else autoBtn.textContent = autoplay ? tx('card.pause', 'Pause') : tx('card.play', 'Auto-play');
    }

    if (offBtn) {
      if (atEnd || fullOpen) BDAY.ui.show(offBtn, { focus: fromUser && atEnd });
      else offBtn.hidden = true;
    }

    if (saveBtn) {
      saveBtn.hidden = !(atEnd || fullOpen);
    }

    BDAY.state.card = { n: k, total: n };
    if (ctx && typeof ctx.phase === 'function') {
      ctx.phase('card-' + Math.max(1, k));
    }
    if (!fullOpen) announce();
  }

  function goTo(ctx, target, fromUser) {
    var n = total();
    if (!n || target < 1 || target > n || target === k) return;
    var forward = target > k;
    k = target;
    BDAY.sfx.play('flip');
    updateUI(ctx, fromUser);
    if (autoplay && !fullOpen) startTimer();
    if (forward && k === n) {
      stopTimer();
      autoplay = false;
      if (autoBtn) autoBtn.textContent = tx('card.replayNotes', 'Replay');
      if (ctx && !ctx.reduced && BDAY.sign && typeof BDAY.sign.chaseOnce === 'function') {
        var p = BDAY.sign.chaseOnce();
        if (p && typeof p.then === 'function') p.then(null, function (err) { U().fault('scene:card', err); });
      }
    }
  }

  function toggleFullLetter(ctx, openState) {
    fullOpen = (typeof openState === 'boolean') ? openState : !fullOpen;
    if (fullOpen) {
      stopTimer();
      viewport.hidden = true;
      progressWrap.hidden = true;
      prevBtn.hidden = true;
      nextBtn.hidden = true;
      autoBtn.hidden = true;
      fullLetter.hidden = false;
      fullLetter.scrollTop = 0;
      fullBtn.textContent = tx('card.backToSlides', 'Back to Slides');
    } else {
      viewport.hidden = false;
      progressWrap.hidden = false;
      prevBtn.hidden = false;
      nextBtn.hidden = false;
      autoBtn.hidden = false;
      fullLetter.hidden = true;
      fullBtn.textContent = tx('card.readFull', 'Read Full Letter');
      if (autoplay) startTimer();
    }
    updateUI(ctx, false);
    placeSpot();
  }

  function mount(root, ctx) {
    var el = U().el;
    C = ctx;
    rawCards = buildSlides(BDAY.cfg.cards || []);
    DEF.phases = rawCards.length ? rawCards.map(function (x, i) { return 'card-' + (i + 1); }) : ['card-1'];

    stage = el('div', { class: 'keepsake-stage' });
    cardEl = el('div', { class: 'keepsake-card' });

    /* Wax-seal heart badge */
    cardEl.appendChild(el('div', { class: 'keepsake-seal', 'aria-hidden': 'true', text: '♥' }));

    var layout = el('div', { class: 'keepsake-layout' });

    /* Keepsake Polaroid Portrait */
    var portraitSrc = BDAY.cfg.portrait || '';
    if (portraitSrc) {
      var fig = el('figure', { class: 'keepsake-polaroid' });
      fig.appendChild(el('span', { class: 'keepsake-tape', 'aria-hidden': 'true' }));
      var win = el('div', { class: 'keepsake-photo-win' });
      var img = el('img', {
        src: portraitSrc,
        alt: BDAY.cfg.name || 'Birthday Portrait',
        loading: 'eager'
      });
      img.addEventListener('error', function () { fig.hidden = true; layout.classList.add('no-portrait'); });
      win.appendChild(img);
      fig.appendChild(win);
      var capText = tx('card.portraitCaption', 'Keep blooming. ♡');
      if (capText) fig.appendChild(el('figcaption', { class: 'keepsake-caption', text: capText }));
      layout.appendChild(fig);
    } else {
      layout.classList.add('no-portrait');
    }

    /* Right column: letter header, slides, full letter, progress, controls */
    var content = el('div', { class: 'keepsake-content' });

    var header = el('div', { class: 'keepsake-header' });
    var titles = el('div', { class: 'keepsake-titles' });
    titles.appendChild(el('span', {
      class: 'keepsake-to',
      text: tx('card.heading', "To the girl who's living her dreams...")
    }));
    var subText = tx('card.subheading', 'A little something for your special day.');
    if (subText) titles.appendChild(el('span', { class: 'keepsake-sub', text: subText }));
    chapterEl = el('span', { class: 'keepsake-counter', text: '01 / ' + pad2(rawCards.length) });
    header.appendChild(titles);
    header.appendChild(chapterEl);
    content.appendChild(header);

    /* Animated Slides */
    viewport = el('div', { class: 'keepsake-viewport' });
    slides = [];
    rawCards.forEach(function (lines, idx) {
      var closing = isClosingCard(idx, rawCards.length);
      var slide = el('div', {
        class: 'keepsake-slide' + (idx === 0 ? ' is-active' : ''),
        role: 'group',
        'aria-label': BDAY.t('card.cardLabel', { n: idx + 1, total: rawCards.length })
      });
      lines.forEach(function (line, li) {
        var cls = '';
        if (closing && /happy birthday/i.test(line)) cls = 'keepsake-grand';
        else if (closing && li === lines.length - 1) cls = 'keepsake-closing';
        else if (isQuoteLine(line)) cls = 'keepsake-quote';
        else if (lines.length >= 2 && (li === lines.length - 1 && /allah|living it|beginning|look at you now|take a moment|unfolded/i.test(line))) cls = 'keepsake-emphasis';
        else if (/^may allah/i.test(line)) cls = 'keepsake-emphasis';
        slide.appendChild(el('p', { class: cls || null, text: line }));
      });
      slides.push(slide);
      viewport.appendChild(slide);
    });
    content.appendChild(viewport);

    /* Inline Full Letter View */
    fullLetter = el('div', { class: 'keepsake-full', hidden: true });
    rawCards.forEach(function (lines, idx) {
      var closing = isClosingCard(idx, rawCards.length);
      if (closing) {
        var pSign = el('p', { class: 'keepsake-signoff' });
        lines.forEach(function (line, li) {
          if (/happy birthday/i.test(line)) {
            pSign.appendChild(el('span', { text: line }));
          } else {
            pSign.appendChild(el('em', { text: line }));
          }
          if (li < lines.length - 1) pSign.appendChild(document.createElement('br'));
        });
        fullLetter.appendChild(pSign);
      } else {
        var para = el('p', { class: 'keepsake-stanza' });
        lines.forEach(function (line, li) {
          if (isQuoteLine(line)) {
            para.appendChild(el('span', { class: 'keepsake-quote-inline', text: line }));
          } else if (/^look at you now|^you're living it\.?|^may allah|^it's just another beginning/i.test(line)) {
            para.appendChild(el('strong', { text: line }));
          } else {
            para.appendChild(document.createTextNode(line));
          }
          if (li < lines.length - 1) para.appendChild(document.createTextNode(' '));
        });
        fullLetter.appendChild(para);
      }
    });
    content.appendChild(fullLetter);

    /* Progress bar */
    progressWrap = el('div', { class: 'keepsake-progress', 'aria-hidden': 'true' });
    progressFill = el('span', { class: 'keepsake-progress-fill' });
    progressWrap.appendChild(progressFill);
    content.appendChild(progressWrap);

    /* Card Controls */
    var controls = el('div', { class: 'keepsake-controls' });
    prevBtn = el('button', { type: 'button', class: 'k-chip', text: tx('card.back', '← Prev') });
    autoBtn = el('button', { type: 'button', class: 'k-chip', text: tx('card.pause', 'Pause') });
    nextBtn = el('button', { type: 'button', class: 'k-chip', text: tx('card.next', 'Next →') });
    fullBtn = el('button', { type: 'button', class: 'k-chip k-chip--accent', text: tx('card.readFull', 'Read Full Letter') });
    saveBtn = BDAY.ui.tape('card.saveLetter', 'read-all', { variant: 'gaffer' });
    saveBtn.classList.add('k-save-tape');
    saveBtn.hidden = true;

    controls.appendChild(prevBtn);
    controls.appendChild(autoBtn);
    controls.appendChild(nextBtn);
    controls.appendChild(fullBtn);
    content.appendChild(controls);

    layout.appendChild(content);
    cardEl.appendChild(layout);
    stage.appendChild(cardEl);
    root.appendChild(stage);

    /* Bottom Dock: Turn off the lights + Save as Picture (reuses letter.js) */
    offBtn = BDAY.ui.tape('card.lightsOff', 'lights-off');
    ctx.dock.appendChild(el('div', { class: 'keepsake-dock-row' }, offBtn, saveBtn));

    /* Events & Actions */
    prevBtn.addEventListener('click', function (e) { e.stopPropagation(); goTo(ctx, k - 1, true); });
    nextBtn.addEventListener('click', function (e) { e.stopPropagation(); goTo(ctx, k + 1, true); });
    autoBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (k >= total()) {
        k = 1;
        autoplay = true;
        updateUI(ctx, true);
        startTimer();
        return;
      }
      autoplay = !autoplay;
      autoBtn.textContent = autoplay ? tx('card.pause', 'Pause') : tx('card.play', 'Auto-play');
      if (autoplay) startTimer(); else stopTimer();
    });
    fullBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleFullLetter(ctx); });

    /* Tapping the active slide area advances smoothly */
    viewport.addEventListener('click', function () {
      if (!fullOpen && k < total()) goTo(ctx, k + 1, true);
    });

    /* Swipe left / right */
    BDAY.ui.swipe(viewport, {
      onLeft: function () { if (!fullOpen) goTo(ctx, k + 1, true); },
      onRight: function () { if (!fullOpen) goTo(ctx, k - 1, true); }
    });

    ctx.action('next-card', function () { if (!fullOpen) goTo(ctx, k + 1, true); });
    ctx.action('prev-card', function () { if (!fullOpen) goTo(ctx, k - 1, true); });
    ctx.action('lights-off', function () { stopTimer(); ctx.next(); });

    stage.style.opacity = '0';
    BDAY.state.card = { n: 0, total: total() };
  }

  function enter(ctx) {
    k = 1;
    autoplay = !ctx.reduced;
    fullOpen = false;
    stopTimer();
    still(stage);
    still(ctx.dock);
    ctx.dock.style.opacity = '';
    stage.style.opacity = '0';

    viewport.hidden = false;
    progressWrap.hidden = false;
    prevBtn.hidden = false;
    nextBtn.hidden = false;
    autoBtn.hidden = false;
    fullLetter.hidden = true;
    fullBtn.textContent = tx('card.readFull', 'Read Full Letter');
    offBtn.hidden = true;
    saveBtn.hidden = true;

    BDAY.room.cue('spot');
    if (BDAY.sign && typeof BDAY.sign.glow === 'function') BDAY.sign.glow(0.3);
    BDAY.ui.chrome.mode('on');
    BDAY.audio.duck(0.5, 1000);
    updateUI(ctx, false);
    placeSpot();

    ctx.at(320, function () {
      stage.style.opacity = '';
      U().animate(
        stage,
        ctx.reduced
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [{ opacity: 0, translate: '0 34px', scale: '0.97' }, { opacity: 1, translate: '0 0', scale: '1' }],
        { ms: ctx.reduced ? 220 : 620, easing: U().EASE.out, fill: 'none', reduced: 'run' }
      );
      placeSpot();
      focusTo(nextBtn);
    });

    if (autoplay) {
      ctx.at(950, function () { startTimer(); });
    }
  }

  function exit(ctx) {
    stopTimer();
    var o = { ms: ctx.reduced ? 200 : 550, easing: U().EASE.out, fill: 'forwards', reduced: 'run' };
    return Promise.all([
      U().animate(stage, [{ opacity: 1 }, { opacity: 0 }], o),
      U().animate(ctx.dock, [{ opacity: 1 }, { opacity: 0 }], o)
    ]);
  }

  function reset() {
    stopTimer();
    k = 0;
    autoplay = true;
    fullOpen = false;
    still(stage);
    still(C && C.dock);
    if (C && C.dock) C.dock.style.opacity = '';
    if (stage) stage.style.opacity = '0';
    if (offBtn) offBtn.hidden = true;
    if (saveBtn) saveBtn.hidden = true;
    BDAY.state.card = { n: 0, total: total() };
  }

  DEF = {
    phases: ['card-1'],
    entry: { action: 'open-card', label: 'peak.openCard', via: 'recede' },
    keys: { next: 'next-card', prev: 'prev-card', space: 'next-card' },
    available: function (cfg) { return !!(cfg && cfg.cards && cfg.cards.length); },
    mount: mount,
    enter: enter,
    exit: exit,
    reset: reset,
    resize: function () { placeSpot(); }
  };
  BDAY.scene('card', DEF);
})(window.BDAY = window.BDAY || {});
