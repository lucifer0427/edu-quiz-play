(function () {
  'use strict';

  function setPlainText(el, text) {
    el.classList.remove('zhuyin-ruby-wrap');
    el.removeAttribute('aria-label');
    el.textContent = text;
  }

  function renderSegmentsInto(el, segments, plainText) {
    while (el.firstChild) el.removeChild(el.firstChild);
    el.classList.add('zhuyin-ruby-wrap');
    for (var i = 0; i < segments.length; i += 1) {
      var seg = segments[i];
      if (!seg || typeof seg.text !== 'string') continue;
      if (seg.zhuyin) {
        var wrap = document.createElement('ruby');
        wrap.className = 'zhuyin-ruby zy-word';
        var ch = document.createElement('span');
        ch.className = 'zy-char';
        ch.textContent = seg.text;
        var bp = document.createElement('rt');
        bp.className = 'zy-bopomofo';
        bp.setAttribute('aria-hidden', 'true');
        bp.textContent = seg.zhuyin;
        wrap.appendChild(ch);
        wrap.appendChild(bp);
        el.appendChild(wrap);
      } else {
        el.appendChild(document.createTextNode(seg.text));
      }
    }
    if (plainText && /^H[1-6]$/.test(el.tagName)) {
      el.setAttribute('aria-label', plainText);
    }
  }

  function mount(config) {
    var bridge = window.EduExplainerBridge;
    var primitives = window.EduExplainerPrimitives;
    var el = primitives.el;
    var clearEl = primitives.clearEl;

    var allBeats = (config.steps || []).slice();
    if (config.checkpoint) {
      allBeats.push(
        Object.assign({ isCheckpoint: true }, config.checkpoint),
      );
    }

    var state = {
      index: 0,
      visited: { 0: true },
      checkpointPassed: false,
      takeawayRevealed: false,
      alreadyCompleted: false,
      showZhuyin: false,
      autoPlaying: false,
      speechSlowMode: false,
      fontScale: 'md',
    };

    var autoTimer = null;
    var zhuyinCache = {};
    var registeredNodes = [];
    var cleanupFns = [];

    var root = document.getElementById('app') || document.body;
    clearEl(root);

    var shell = el('main', { className: 'exp-shell' });
    var header = el('header', { className: 'exp-header' });
    var titleGroup = el('div', { className: 'exp-title-group' });
    var badgeEl = el('span', { className: 'exp-badge' }, config.badge || '互動解說');
    var titleEl = el('h1', { className: 'exp-title' }, config.title || '互動微課程');
    titleGroup.appendChild(badgeEl);
    titleGroup.appendChild(titleEl);

    var progWrap = el('div', { className: 'exp-progress-wrap' });
    var progText = el('span', { className: 'exp-progress-text' });
    var progBar = el('div', { className: 'exp-progress-bar' });
    var progFill = el('div', { className: 'exp-progress-fill' });
    progBar.appendChild(progFill);
    progWrap.appendChild(progText);
    progWrap.appendChild(progBar);
    header.appendChild(titleGroup);
    header.appendChild(progWrap);

    var navEl = el('nav', { className: 'exp-steps-nav', 'aria-label': '互動解說步驟' });
    var stepHeading = el('h2', { className: 'exp-step-heading' });
    var stageEl = el('section', { id: 'explainer-stage', className: 'exp-stage' });
    var controlsEl = el('div', { id: 'explainer-controls', className: 'exp-controls' });
    var captionEl = el('div', { className: 'exp-caption-box' });
    var takeawayEl = el('div', { className: 'exp-takeaway-box' });

    var toolbarEl = el('div', { className: 'exp-toolbar' });
    var speakBtn = el('button', { type: 'button', className: 'exp-btn exp-btn-violet' }, '🔊 朗讀這一步');
    var autoBtn = el('button', { type: 'button', className: 'exp-btn' }, '▶ 自動播放');
    toolbarEl.appendChild(speakBtn);
    toolbarEl.appendChild(autoBtn);

    var footerEl = el('footer', { className: 'exp-footer' });
    var prevBtn = el('button', { type: 'button', className: 'exp-btn' }, '← 上一步');
    var footerRight = el('div', { className: 'exp-footer-right' });
    footerEl.appendChild(prevBtn);
    footerEl.appendChild(footerRight);

    shell.appendChild(header);
    shell.appendChild(navEl);
    shell.appendChild(stepHeading);
    shell.appendChild(stageEl);
    shell.appendChild(controlsEl);
    shell.appendChild(captionEl);
    shell.appendChild(takeawayEl);
    shell.appendChild(toolbarEl);
    shell.appendChild(footerEl);
    root.appendChild(shell);

    var zyScheduled = false;
    function scheduleZhuyinRefresh() {
      if (!state.showZhuyin || zyScheduled) return;
      zyScheduled = true;
      setTimeout(function () {
        zyScheduled = false;
        if (state.showZhuyin) applyZhuyin();
      }, 0);
    }

    function registerZhuyinText(node, key, plainText) {
      var text = String(plainText || '');
      registeredNodes = registeredNodes.filter(function (it) {
        return it.node !== node;
      });
      registeredNodes.push({ node: node, key: key, text: text });
      if (state.showZhuyin && zhuyinCache[text]) {
        renderSegmentsInto(node, zhuyinCache[text], text);
      } else {
        setPlainText(node, text);
        if (state.showZhuyin && text.trim()) scheduleZhuyinRefresh();
      }
    }

    function applyZhuyin() {
      registeredNodes = registeredNodes.filter(function (it) {
        return it.node && it.node.isConnected !== false;
      });
      if (!state.showZhuyin) {
        for (var i = 0; i < registeredNodes.length; i += 1) {
          var item = registeredNodes[i];
          setPlainText(item.node, item.text);
        }
        reportSize();
        return;
      }
      var missingMap = {};
      var hasMissing = false;
      for (var j = 0; j < registeredNodes.length; j += 1) {
        var entry = registeredNodes[j];
        if (!zhuyinCache[entry.text] && entry.text.trim()) {
          missingMap[entry.text] = entry.text;
          hasMissing = true;
        }
      }
      function paintAll() {
        for (var k = 0; k < registeredNodes.length; k += 1) {
          var r = registeredNodes[k];
          var segs = zhuyinCache[r.text];
          if (state.showZhuyin && segs && segs.length > 0) {
            renderSegmentsInto(r.node, segs, r.text);
          } else {
            setPlainText(r.node, r.text);
          }
        }
        reportSize();
      }
      if (!hasMissing) {
        paintAll();
        return;
      }
      bridge.requestZhuyin(missingMap).then(function (segmentsByKey) {
        var keys = Object.keys(segmentsByKey || {});
        for (var m = 0; m < keys.length; m += 1) {
          zhuyinCache[keys[m]] = segmentsByKey[keys[m]];
        }
        paintAll();
      });
    }

    function stopAutoPlay() {
      if (autoTimer) {
        clearTimeout(autoTimer);
        autoTimer = null;
      }
      state.autoPlaying = false;
      autoBtn.textContent = '▶ 自動播放';
    }

    function scheduleAutoPlay() {
      if (!state.autoPlaying) return;
      if (state.index >= allBeats.length - 1) {
        stopAutoPlay();
        return;
      }
      autoTimer = setTimeout(function () {
        if (!state.autoPlaying) return;
        goTo(state.index + 1);
        scheduleAutoPlay();
      }, 4200);
    }

    function reportSize() {
      var rect = shell.getBoundingClientRect();
      bridge.reportResize(Math.max(480, rect.height + 24));
    }

    function renderFooter() {
      clearEl(footerRight);
      prevBtn.disabled = state.index === 0;
      var isLast = state.index >= allBeats.length - 1;
      var current = allBeats[state.index];
      if (!isLast) {
        var nextBtn = el('button', { type: 'button', className: 'exp-btn exp-btn-primary' }, '下一步 →');
        nextBtn.addEventListener('click', function () {
          stopAutoPlay();
          bridge.sfx.step();
          goTo(state.index + 1);
        });
        footerRight.appendChild(nextBtn);
        return;
      }

      if (current && current.isCheckpoint && !state.checkpointPassed) {
        var lockedBtn = el('button', { type: 'button', className: 'exp-btn', disabled: 'true' }, '請先完成上方檢查點（解鎖 +10 XP）');
        var skipBtn = el('button', { type: 'button', className: 'exp-btn' }, '跳過檢查點，直接挑戰測驗');
        skipBtn.addEventListener('click', function () {
          stopAutoPlay();
          bridge.stopSpeech();
          bridge.sfx.tap();
          bridge.post('REQUEST_SKIP_TO_QUIZ', { slug: config.slug });
        });
        footerRight.appendChild(lockedBtn);
        footerRight.appendChild(skipBtn);
        return;
      }

      var exitBtn = el('button', { type: 'button', className: 'exp-btn' }, '完成並返回地圖');
      exitBtn.addEventListener('click', function () {
        stopAutoPlay();
        bridge.stopSpeech();
        bridge.sfx.tap();
        bridge.post('REQUEST_EXIT_COMPLETED', { slug: config.slug });
      });
      var quizLabel = '完成學習，進入實戰驗證！' + (!state.alreadyCompleted ? ' (+10 XP)' : '');
      var quizBtn = el('button', { type: 'button', className: 'exp-btn exp-btn-amber' }, quizLabel);
      quizBtn.addEventListener('click', function () {
        stopAutoPlay();
        bridge.stopSpeech();
        bridge.sfx.correct();
        bridge.post('REQUEST_START_QUIZ', { slug: config.slug });
      });
      footerRight.appendChild(exitBtn);
      footerRight.appendChild(quizBtn);
    }

    function renderNav() {
      clearEl(navEl);
      for (var i = 0; i < allBeats.length; i += 1) {
        (function (beat, idx) {
          var pill = el('button', {
            type: 'button',
            className: 'exp-step-pill' + (state.visited[idx] ? ' is-done' : ''),
            'aria-current': idx === state.index ? 'step' : undefined,
          }, (idx + 1) + '. ' + beat.label);
          pill.addEventListener('click', function () {
            stopAutoPlay();
            bridge.sfx.tap();
            goTo(idx);
          });
          navEl.appendChild(pill);
        })(allBeats[i], i);
      }
    }

    function runCleanup() {
      for (var i = 0; i < cleanupFns.length; i += 1) {
        try {
          cleanupFns[i]();
        } catch (_err) {
          // ignore
        }
      }
      cleanupFns = [];
    }

    function syncFontScale(scale) {
      var val = scale === 'sm' || scale === 'lg' ? scale : 'md';
      state.fontScale = val;
      document.documentElement.dataset.fontScale = val;
    }

    function updateTakeawayVisibility(beat) {
      if (!beat || !beat.takeaway) {
        takeawayEl.hidden = true;
        takeawayEl.classList.add('is-takeaway-hidden');
        takeawayEl.textContent = '';
        return;
      }
      var locked = Boolean(
        (beat.isCheckpoint || beat.hideTakeawayUntilAnswered) &&
        !state.checkpointPassed &&
        !state.takeawayRevealed,
      );
      if (locked) {
        takeawayEl.hidden = true;
        takeawayEl.classList.add('is-takeaway-hidden');
        takeawayEl.textContent = '';
      } else {
        takeawayEl.hidden = false;
        takeawayEl.classList.remove('is-takeaway-hidden');
        registerZhuyinText(takeawayEl, 'beat-tk-' + beat.id, '一句話記住：' + beat.takeaway);
      }
    }

    function goTo(nextIdx) {
      var clamped = Math.max(0, Math.min(allBeats.length - 1, nextIdx));
      runCleanup();
      bridge.stopSpeech();
      state.index = clamped;
      state.visited[clamped] = true;
      registeredNodes = [];

      var beat = allBeats[clamped];
      var pct = Math.round(((clamped + 1) / allBeats.length) * 100);
      progText.textContent = '第 ' + (clamped + 1) + ' / ' + allBeats.length + ' 拍';
      progFill.style.width = pct + '%';

      registerZhuyinText(titleEl, 'main-title', config.title || '互動微課程');
      registerZhuyinText(stepHeading, 'beat-title-' + beat.id, beat.title || beat.label);
      registerZhuyinText(captionEl, 'beat-cap-' + beat.id, beat.caption || '');
      updateTakeawayVisibility(beat);

      clearEl(stageEl);
      clearEl(controlsEl);
      renderNav();

      var ctx = {
        bridge: bridge,
        primitives: primitives,
        registerCleanup: function (fn) {
          if (typeof fn === 'function') cleanupFns.push(fn);
        },
        setZhuyinText: function (node, key, text) {
          registerZhuyinText(node, beat.id + ':' + key, text);
        },
        revealTakeaway: function () {
          state.takeawayRevealed = true;
          updateTakeawayVisibility(beat);
          applyZhuyin();
          reportSize();
        },
        notifyCheckpointAttempt: function (info) {
          bridge.post('CHECKPOINT_RESULT', Object.assign({ slug: config.slug, beatId: beat.id }, info || {}));
        },
        notifyCheckpointPassed: function (summary) {
          if (!state.checkpointPassed) {
            state.checkpointPassed = true;
            bridge.post('COMPLETED', { slug: config.slug, summary: summary || {} });
          }
          updateTakeawayVisibility(beat);
          renderFooter();
          reportSize();
        },
      };

      if (typeof beat.render === 'function') {
        beat.render(stageEl, controlsEl, ctx);
      }

      renderFooter();
      applyZhuyin();
      bridge.post('PROGRESS', {
        slug: config.slug,
        beatIndex: clamped,
        totalBeats: allBeats.length,
        beatId: beat.id,
      });
      setTimeout(reportSize, 60);
    }

    prevBtn.addEventListener('click', function () {
      stopAutoPlay();
      bridge.sfx.tap();
      goTo(state.index - 1);
    });

    speakBtn.addEventListener('click', function () {
      bridge.sfx.tap();
      var beat = allBeats[state.index];
      var includeTakeaway = beat.takeaway && !(
        (beat.isCheckpoint || beat.hideTakeawayUntilAnswered) &&
        !state.checkpointPassed &&
        !state.takeawayRevealed
      );
      var speech = [beat.title, beat.caption, includeTakeaway ? beat.takeaway : ''].filter(Boolean).join('。');
      bridge.speak(speech);
    });

    autoBtn.addEventListener('click', function () {
      bridge.sfx.tap();
      if (state.autoPlaying) {
        stopAutoPlay();
      } else {
        if (state.index >= allBeats.length - 1) goTo(0);
        state.autoPlaying = true;
        autoBtn.textContent = '⏸ 暫停播放';
        scheduleAutoPlay();
      }
    });

    window.addEventListener('keydown', function (ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (ev.key === 'ArrowRight') {
        stopAutoPlay();
        goTo(state.index + 1);
      } else if (ev.key === 'ArrowLeft') {
        stopAutoPlay();
        goTo(state.index - 1);
      }
    });

    bridge.onMessage(function (type, payload) {
      if (type === 'INIT_PREFS' || type === 'PREFS_UPDATE') {
        if (typeof payload.alreadyCompleted === 'boolean') {
          state.alreadyCompleted = payload.alreadyCompleted;
          renderFooter();
        }
        if (typeof payload.speechSlowMode === 'boolean') {
          state.speechSlowMode = payload.speechSlowMode;
        }
        if (payload.fontScale) {
          syncFontScale(payload.fontScale);
          reportSize();
        }
        if (typeof payload.showZhuyin === 'boolean' && payload.showZhuyin !== state.showZhuyin) {
          state.showZhuyin = payload.showZhuyin;
          applyZhuyin();
        }
      }
    });

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        reportSize();
      });
      ro.observe(shell);
    }

    var initPrefs = config.initialPrefs || {};
    if (typeof initPrefs.alreadyCompleted === 'boolean') {
      state.alreadyCompleted = initPrefs.alreadyCompleted;
    }
    if (typeof initPrefs.speechSlowMode === 'boolean') {
      state.speechSlowMode = initPrefs.speechSlowMode;
    }
    if (typeof initPrefs.showZhuyin === 'boolean') {
      state.showZhuyin = initPrefs.showZhuyin;
    }
    syncFontScale(initPrefs.fontScale);

    goTo(0);
    if (!config.skipReady) {
      bridge.post('READY', { slug: config.slug, totalBeats: allBeats.length });
    }
  }

  window.EduExplainerCore = { mount: mount };
})();
