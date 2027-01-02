(function () {
  'use strict';

  var activeKaraokeCancel = null;
  var activeKaraokeOnChunkEnd = null;
  var karaokeBridgeAttached = false;

  function ensureBridgeListener(bridge) {
    if (karaokeBridgeAttached || !bridge || !bridge.onMessage) return;
    karaokeBridgeAttached = true;
    bridge.onMessage(function (type, payload) {
      if (type === 'SPEECH_CHUNK_ENDED' && activeKaraokeOnChunkEnd) {
        activeKaraokeOnChunkEnd(payload);
      }
    });
  }

  function stopKaraoke() {
    activeKaraokeOnChunkEnd = null;
    if (activeKaraokeCancel) {
      var cancelFn = activeKaraokeCancel;
      activeKaraokeCancel = null;
      cancelFn();
    }
  }

  function playKaraokeSequence(nodes, bridge, opts) {
    stopKaraoke();
    var list = (nodes || []).filter(function (n) { return n && n.text && n.el; });
    if (list.length === 0) return;

    var options = opts || {};
    var slowMode = Boolean(options.slowMode);
    var cancelled = false;
    var timer = null;
    var currentIdx = 0;

    function clearHighlight() {
      for (var i = 0; i < list.length; i += 1) {
        list[i].el.classList.remove('karaoke-active');
      }
    }

    function cancel() {
      cancelled = true;
      activeKaraokeOnChunkEnd = null;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      clearHighlight();
      if (bridge && bridge.stopSpeech) bridge.stopSpeech();
      if (typeof options.onDone === 'function') options.onDone();
    }

    activeKaraokeCancel = cancel;

    function advance() {
      if (cancelled) return;
      if (currentIdx >= list.length) {
        stopKaraoke();
        return;
      }
      clearHighlight();
      var item = list[currentIdx];
      item.el.classList.add('karaoke-active');
      if (typeof item.el.scrollIntoView === 'function') {
        try {
          item.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } catch (_err) {
          // ignore
        }
      }
      var cleanText = String(item.text).replace(/[\u3105-\u312F\u02D9\u02CA\u02C7\u02CB]/g, '');
      var estMs = Math.max(1600, Math.min(8000, cleanText.length * (slowMode ? 280 : 210)));
      var moved = false;

      function nextOnce() {
        if (moved || cancelled) return;
        moved = true;
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        currentIdx += 1;
        advance();
      }

      timer = setTimeout(nextOnce, estMs + 400);
      if (bridge && bridge.post) {
        bridge.post('SPEAK_CHUNK', { chunkId: 'k-' + currentIdx, text: cleanText });
      }
    }

    ensureBridgeListener(bridge);
    activeKaraokeOnChunkEnd = function (payload) {
      if (cancelled) return;
      if (payload && payload.chunkId === ('k-' + currentIdx)) {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        currentIdx += 1;
        advance();
      }
    };

    advance();
  }

  function createGlossaryStrip(container, glossary, ctx) {
    if (!glossary || typeof glossary !== 'object') return;
    var keys = Object.keys(glossary);
    if (keys.length === 0) return;

    var el = ctx.primitives.el;
    var wrap = el('div', { className: 'univ-glossary-wrap' });
    var label = el('div', { className: 'univ-glossary-label' }, '📖 專有名詞小辭典（點一下看白話比喻）：');
    var chipRow = el('div', { className: 'univ-glossary-chips' });
    var popover = el('div', { className: 'univ-glossary-popover', role: 'region', 'aria-live': 'polite' });
    popover.hidden = true;
    var popText = el('div', { className: 'univ-glossary-pop-text' });
    var closeBtn = el('button', { type: 'button', className: 'univ-glossary-close' }, '懂了 ✓');
    var activeTerm = null;

    closeBtn.addEventListener('click', function () {
      ctx.bridge.sfx.tap();
      activeTerm = null;
      popover.hidden = true;
    });

    popover.appendChild(popText);
    popover.appendChild(closeBtn);

    keys.forEach(function (term, idx) {
      var def = String(glossary[term] || '').trim();
      if (!def) return;
      var chip = el('button', { type: 'button', className: 'glossary-term' });
      ctx.setZhuyinText(chip, 'gl-t-' + idx, term);
      chip.addEventListener('click', function () {
        ctx.bridge.sfx.tap();
        if (activeTerm === term && !popover.hidden) {
          activeTerm = null;
          popover.hidden = true;
          return;
        }
        activeTerm = term;
        popover.hidden = false;
        ctx.setZhuyinText(popText, 'gl-d-' + idx, term + '：' + def);
        ctx.bridge.speak(term + '，' + def);
      });
      chipRow.appendChild(chip);
    });

    wrap.appendChild(label);
    wrap.appendChild(chipRow);
    wrap.appendChild(popover);
    container.appendChild(wrap);
  }

  function createErrorHuntWidget(container, config, ctx) {
    if (!config || !Array.isArray(config.steps) || config.steps.length === 0) return;
    var el = ctx.primitives.el;
    var wrap = el('div', { className: 'eh-wrap' });
    var title = el('div', { className: 'eh-title' });
    ctx.setZhuyinText(title, 'eh-title', '🔍 幫小智抓錯：' + String(config.prompt || '點出哪一步怪怪的？'));
    wrap.appendChild(title);

    var fb = el('div', { className: 'eh-feedback', 'aria-live': 'polite' });
    fb.hidden = true;
    var list = el('div', { className: 'eh-steps' });
    var solved = false;
    var wrongIdx = typeof config.wrongStepIndex === 'number' ? config.wrongStepIndex : -1;

    config.steps.forEach(function (stepText, idx) {
      var btn = el('button', { type: 'button', className: 'eh-step-btn' });
      var badge = el('span', { className: 'eh-step-badge' }, String(idx + 1));
      var span = el('span');
      ctx.setZhuyinText(span, 'eh-s-' + idx, String(stepText));
      btn.appendChild(badge);
      btn.appendChild(span);

      btn.addEventListener('click', function () {
        if (solved) return;
        fb.hidden = false;
        if (idx === wrongIdx) {
          solved = true;
          btn.classList.add('is-caught');
          fb.className = 'eh-feedback is-ok';
          ctx.bridge.sfx.correct();
          var okMsg = String(config.explanation || '抓到了！這一步就是容易失分的地方！');
          ctx.setZhuyinText(fb, 'eh-fb-ok', '✓ ' + okMsg);
        } else {
          btn.classList.add('is-clean');
          fb.className = 'eh-feedback is-hint';
          ctx.bridge.sfx.tap();
          ctx.setZhuyinText(fb, 'eh-fb-h-' + idx, '這一步沒錯喔，再找找看哪一步偷懶或寫錯了？');
        }
      });
      list.appendChild(btn);
    });

    wrap.appendChild(list);
    wrap.appendChild(fb);
    container.appendChild(wrap);
  }

  window.EduUnivEnhancements = {
    playKaraokeSequence: playKaraokeSequence,
    stopKaraoke: stopKaraoke,
    createGlossaryStrip: createGlossaryStrip,
    createErrorHuntWidget: createErrorHuntWidget,
  };
})();
