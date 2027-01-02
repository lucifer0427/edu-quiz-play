(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function clearEl(el) {
    while (el && el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i += 1) {
        var k = keys[i];
        var v = attrs[k];
        if (v === undefined || v === null) continue;
        if (k === 'className') node.className = String(v);
        else node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function svgEl(tag, attrs, children) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i += 1) {
        var k = keys[i];
        var v = attrs[k];
        if (v === undefined || v === null) continue;
        node.setAttribute(k, String(v));
      }
    }
    if (Array.isArray(children)) {
      for (var j = 0; j < children.length; j += 1) {
        if (children[j]) node.appendChild(children[j]);
      }
    } else if (typeof children === 'string' || typeof children === 'number') {
      node.textContent = String(children);
    }
    return node;
  }

  function prefersReducedMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_err) {
      return false;
    }
  }

  function animateValue(opts) {
    var from = Number(opts.from);
    var to = Number(opts.to);
    var duration = Number(opts.duration || 420);
    var onUpdate = opts.onUpdate || function () {};
    var onDone = opts.onDone || function () {};
    if (prefersReducedMotion() || duration <= 0 || from === to) {
      onUpdate(to);
      onDone();
      return function () {};
    }
    var cancelled = false;
    var startTs = performance.now();
    var rafId = 0;
    function tick(now) {
      if (cancelled) return;
      var raw = Math.min(1, Math.max(0, (now - startTs) / duration));
      var eased = 1 - Math.pow(1 - raw, 3);
      onUpdate(from + (to - from) * eased);
      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onDone();
      }
    }
    rafId = requestAnimationFrame(tick);
    return function cancel() {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }

  function createSliderLab(container, opts) {
    var bridge = window.EduExplainerBridge;
    var min = Number(opts.min);
    var max = Number(opts.max);
    var step = Number(opts.step || 1);
    var value = Number(opts.initial !== undefined ? opts.initial : min);
    var format = opts.format || function (v) {
      return String(v);
    };
    var onChange = opts.onChange || function () {};

    var wrap = el('div', { className: 'exp-slider-lab' });
    var top = el('div', { className: 'exp-slider-top' });
    var labelEl = el('span', { className: 'exp-slider-label' }, opts.label || '調整數值');
    var valueEl = el('span', { className: 'exp-slider-value', 'aria-live': 'polite' }, format(value));
    top.appendChild(labelEl);
    top.appendChild(valueEl);

    var row = el('div', { className: 'exp-slider-row' });
    var minusBtn = el('button', {
      type: 'button',
      className: 'exp-slider-step',
      'aria-label': '減少 ' + (opts.label || '數值'),
    }, '−');
    var input = el('input', {
      type: 'range',
      className: 'exp-slider-input',
      min: min,
      max: max,
      step: step,
      value: value,
      'aria-label': opts.label || '調整數值',
    });
    var plusBtn = el('button', {
      type: 'button',
      className: 'exp-slider-step',
      'aria-label': '增加 ' + (opts.label || '數值'),
    }, '+');
    row.appendChild(minusBtn);
    row.appendChild(input);
    row.appendChild(plusBtn);

    wrap.appendChild(top);
    wrap.appendChild(row);

    var presetBtns = [];
    if (Array.isArray(opts.presets) && opts.presets.length > 0) {
      var presetsRow = el('div', { className: 'exp-presets' });
      for (var i = 0; i < opts.presets.length; i += 1) {
        (function (preset) {
          var pBtn = el('button', {
            type: 'button',
            className: 'exp-preset-btn',
            'aria-pressed': String(preset.value === value),
          }, preset.label);
          pBtn.addEventListener('click', function () {
            if (bridge) bridge.sfx.tap();
            setValue(preset.value, true);
          });
          presetBtns.push({ btn: pBtn, value: preset.value });
          presetsRow.appendChild(pBtn);
        })(opts.presets[i]);
      }
      wrap.appendChild(presetsRow);
    }

    function syncUi() {
      input.value = String(value);
      valueEl.textContent = format(value);
      for (var i = 0; i < presetBtns.length; i += 1) {
        presetBtns[i].btn.setAttribute('aria-pressed', String(presetBtns[i].value === value));
      }
    }

    function setValue(nextVal, notify) {
      var clamped = Math.min(max, Math.max(min, Number(nextVal)));
      value = clamped;
      syncUi();
      if (notify) onChange(value);
    }

    input.addEventListener('input', function () {
      setValue(Number(input.value), true);
    });
    minusBtn.addEventListener('click', function () {
      if (bridge) bridge.sfx.tap();
      setValue(value - step, true);
    });
    plusBtn.addEventListener('click', function () {
      if (bridge) bridge.sfx.tap();
      setValue(value + step, true);
    });

    container.appendChild(wrap);
    onChange(value);
    return { setValue: setValue, getValue: function () { return value; } };
  }

  function createExperimentToggle(container, opts) {
    var bridge = window.EduExplainerBridge;
    var options = opts.options || [];
    var current = opts.initial !== undefined ? opts.initial : (options[0] && options[0].value);
    var onChange = opts.onChange || function () {};

    var group = el('div', {
      className: 'exp-toggle-group',
      role: 'radiogroup',
      'aria-label': opts.label || '切換實驗條件',
    });
    var buttons = [];

    function syncUi() {
      for (var i = 0; i < buttons.length; i += 1) {
        var active = buttons[i].value === current;
        buttons[i].btn.setAttribute('aria-checked', String(active));
      }
    }

    function setValue(next, notify) {
      current = next;
      syncUi();
      if (notify) onChange(current);
    }

    for (var i = 0; i < options.length; i += 1) {
      (function (opt) {
        var btn = el('button', {
          type: 'button',
          className: 'exp-toggle-btn',
          role: 'radio',
          'aria-checked': String(opt.value === current),
        }, opt.label);
        btn.addEventListener('click', function () {
          if (bridge) bridge.sfx.tap();
          setValue(opt.value, true);
        });
        buttons.push({ btn: btn, value: opt.value });
        group.appendChild(btn);
      })(options[i]);
    }

    container.appendChild(group);
    onChange(current);
    return { setValue: setValue, getValue: function () { return current; } };
  }

  function createTapOrDragClassifier(container, opts) {
    var bridge = window.EduExplainerBridge;
    var categories = opts.categories || [];
    var items = opts.items || [];
    var setZhuyinText = opts.setZhuyinText;
    var onComplete = opts.onComplete || function () {};
    var onAttempt = opts.onAttempt || function () {};

    var selectedItemId = null;
    var wrongItemId = null;
    var placedByItem = {};
    var wrongByItem = {};
    var attempts = 0;
    var mistakes = 0;
    var completed = false;

    var root = el('div', { className: 'exp-clf' });
    var hintEl = el('div', { className: 'exp-clf-feedback' });
    var poolEl = el('div', { className: 'exp-clf-pool', 'aria-label': '待分類項目' });
    var bucketsEl = el('div', { className: 'exp-clf-buckets' });
    var feedbackEl = el('div', { className: 'exp-clf-feedback', 'aria-live': 'polite' });

    function setText(node, key, text) {
      if (setZhuyinText) setZhuyinText(node, key, text);
      else node.textContent = text;
    }

    setText(hintEl, 'clf-hint', opts.hintText || '點選或拖曳一張卡片，再放進正確的分類籃。');

    function placeItem(itemId, categoryId) {
      if (completed) return;
      var item = null;
      for (var i = 0; i < items.length; i += 1) {
        if (items[i].id === itemId) item = items[i];
      }
      if (!item || placedByItem[itemId]) return;
      attempts += 1;
      if (item.categoryId === categoryId) {
        placedByItem[itemId] = categoryId;
        selectedItemId = null;
        wrongItemId = null;
        if (bridge) bridge.sfx.correct();
        var msgOk = item.feedbackCorrect || '答對了！歸類正確。';
        feedbackEl.className = 'exp-clf-feedback is-ok';
        setText(feedbackEl, 'clf-fb-ok-' + item.id, msgOk);
        onAttempt({ itemId: itemId, categoryId: categoryId, correct: true, attempts: attempts, mistakes: mistakes });
        if (Object.keys(placedByItem).length === items.length) {
          completed = true;
          var firstTryCount = items.length - Object.keys(wrongByItem).length;
          var doneMsg = mistakes === 0
            ? (opts.completeText || '全部歸類正確！已解鎖 +10 XP，可以進入實戰測驗。')
            : ('完成 ' + items.length + ' 題歸類！首次答對 ' + firstTryCount + ' / ' + items.length + ' 題（共修正 ' + mistakes + ' 次），已解鎖 +10 XP，可以進入實戰測驗。');
          feedbackEl.className = 'exp-clf-feedback is-ok';
          setText(feedbackEl, 'clf-done', doneMsg);
          onComplete({ attempts: attempts, mistakes: mistakes, firstTryClean: mistakes === 0, firstTryCount: firstTryCount });
        }
      } else {
        mistakes += 1;
        wrongByItem[itemId] = true;
        wrongItemId = itemId;
        selectedItemId = itemId;
        if (bridge) bridge.sfx.wrong();
        var msgErr = item.feedbackRetry || '再想一想，這個例子不符合這個分類喔。';
        feedbackEl.className = 'exp-clf-feedback is-err';
        setText(feedbackEl, 'clf-fb-err-' + item.id, msgErr);
        onAttempt({ itemId: itemId, categoryId: categoryId, correct: false, attempts: attempts, mistakes: mistakes });
      }
      render();
    }

    function render() {
      clearEl(poolEl);
      clearEl(bucketsEl);

      var remaining = 0;
      for (var i = 0; i < items.length; i += 1) {
        (function (item) {
          if (placedByItem[item.id]) return;
          remaining += 1;
          var cls = 'exp-clf-item';
          if (selectedItemId === item.id) cls += ' is-selected';
          if (wrongItemId === item.id) cls += ' is-wrong';
          var btn = el('button', {
            type: 'button',
            className: cls,
            draggable: 'true',
            'aria-pressed': String(selectedItemId === item.id),
            'data-item-id': item.id,
          });
          setText(btn, 'clf-item-' + item.id, item.text);
          btn.addEventListener('click', function () {
            if (bridge) bridge.sfx.tap();
            wrongItemId = null;
            selectedItemId = selectedItemId === item.id ? null : item.id;
            render();
          });
          btn.addEventListener('dragstart', function (ev) {
            selectedItemId = item.id;
            if (ev.dataTransfer) {
              ev.dataTransfer.setData('text/plain', item.id);
            }
          });
          poolEl.appendChild(btn);
        })(items[i]);
      }

      if (remaining === 0) {
        var emptyDone = el('span', { className: 'exp-progress-text' });
        setText(emptyDone, 'clf-empty', '所有卡片都已成功分類！');
        poolEl.appendChild(emptyDone);
      }

      for (var j = 0; j < categories.length; j += 1) {
        (function (cat) {
          var box = el('div', {
            className: 'exp-clf-bucket' + (selectedItemId ? ' is-target' : ''),
            'data-category-id': cat.id,
          });
          var catBtn = el('button', {
            type: 'button',
            className: 'exp-clf-bucket-btn',
            'data-bucket-btn': cat.id,
          });
          setText(catBtn, 'clf-cat-' + cat.id, cat.label);
          catBtn.addEventListener('click', function () {
            if (selectedItemId) {
              placeItem(selectedItemId, cat.id);
            } else {
              feedbackEl.className = 'exp-clf-feedback';
              setText(feedbackEl, 'clf-pick-first', '請先點選上方一張待分類卡片，再點分類籃。');
            }
          });
          box.addEventListener('dragover', function (ev) {
            ev.preventDefault();
          });
          box.addEventListener('drop', function (ev) {
            ev.preventDefault();
            var id = (ev.dataTransfer && ev.dataTransfer.getData('text/plain')) || selectedItemId;
            if (id) placeItem(id, cat.id);
          });

          var placedList = el('div', { className: 'exp-clf-placed-list' });
          for (var k = 0; k < items.length; k += 1) {
            if (placedByItem[items[k].id] === cat.id) {
              var chip = el('div', { className: 'exp-clf-placed' });
              setText(chip, 'clf-placed-' + items[k].id, '✓ ' + items[k].text);
              placedList.appendChild(chip);
            }
          }

          box.appendChild(catBtn);
          box.appendChild(placedList);
          bucketsEl.appendChild(box);
        })(categories[j]);
      }
    }

    root.appendChild(hintEl);
    root.appendChild(poolEl);
    root.appendChild(bucketsEl);
    root.appendChild(feedbackEl);
    container.appendChild(root);
    render();
  }

  function createHotspotScene(stageEl, controlsEl, opts) {
    var bridge = window.EduExplainerBridge;
    var hotspots = opts.hotspots || [];
    var setZhuyinText = opts.setZhuyinText;
    var renderScene = opts.renderScene || function () {};
    var onSelect = opts.onSelect || function () {};
    var onAllVisited = opts.onAllVisited || function () {};
    var selectedId = opts.initialId || (hotspots[0] && hotspots[0].id) || null;
    var visited = {};
    if (selectedId) visited[selectedId] = true;
    var notifiedAll = false;

    var svg = svgEl('svg', {
      viewBox: opts.viewBox || '0 0 640 280',
      role: 'img',
      'aria-label': opts.ariaLabel || '互動探索圖',
    });
    stageEl.appendChild(svg);

    var metaEl = el('div', { className: 'exp-hotspot-meta', 'aria-live': 'polite' });
    var barEl = el('div', { className: 'exp-hotspot-bar', role: 'group', 'aria-label': opts.ariaLabel || '重點按鈕' });
    var cardEl = el('div', { className: 'exp-hotspot-card' });
    var titleEl = el('div', { className: 'exp-hotspot-title' });
    var bodyEl = el('div', { className: 'exp-hotspot-body' });
    cardEl.appendChild(titleEl);
    cardEl.appendChild(bodyEl);
    controlsEl.appendChild(metaEl);
    controlsEl.appendChild(barEl);
    controlsEl.appendChild(cardEl);

    function setText(node, key, text) {
      if (setZhuyinText) setZhuyinText(node, key, text);
      else node.textContent = text;
    }

    function select(id) {
      var target = null;
      for (var i = 0; i < hotspots.length; i += 1) {
        if (hotspots[i].id === id) target = hotspots[i];
      }
      if (!target) return;
      selectedId = id;
      visited[id] = true;
      if (bridge) bridge.sfx.tap();
      draw();
      onSelect(target);
      var vCount = Object.keys(visited).length;
      if (!notifiedAll && hotspots.length > 0 && vCount >= hotspots.length) {
        notifiedAll = true;
        onAllVisited();
      }
    }

    function draw() {
      var sApi = { svgEl: svgEl, clearEl: clearEl, animateValue: animateValue, prefersReducedMotion: prefersReducedMotion };
      clearEl(svg);
      renderScene(svg, sApi, selectedId, visited);

      for (var i = 0; i < hotspots.length; i += 1) {
        (function (hs, idx) {
          var isSel = hs.id === selectedId;
          var isVis = Boolean(visited[hs.id]);
          var g = svgEl('g', {
            role: 'button',
            tabindex: '0',
            'aria-label': hs.label,
            'data-hotspot-pin': hs.id,
            style: 'cursor:pointer;',
          });
          if (isSel) {
            g.appendChild(svgEl('circle', { cx: hs.x, cy: hs.y, r: 22, fill: '#fbbf24', opacity: '0.35' }));
          }
          g.appendChild(svgEl('circle', {
            cx: hs.x,
            cy: hs.y,
            r: isSel ? 15 : 13,
            fill: isSel ? '#0284c7' : isVis ? '#059669' : '#f59e0b',
            stroke: '#ffffff',
            'stroke-width': 3,
          }));
          g.appendChild(svgEl('text', {
            x: hs.x,
            y: hs.y + 5,
            'text-anchor': 'middle',
            fill: '#ffffff',
            'font-size': 13,
            'font-weight': 900,
          }, hs.badge || String(idx + 1)));
          g.addEventListener('click', function () { select(hs.id); });
          g.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              select(hs.id);
            }
          });
          svg.appendChild(g);
        })(hotspots[i], i);
      }

      var vCount = Object.keys(visited).length;
      metaEl.textContent = '已探索 ' + vCount + ' / ' + hotspots.length + ' 個重點（點選圖上圓點或下方按鈕）';

      clearEl(barEl);
      var active = null;
      for (var j = 0; j < hotspots.length; j += 1) {
        (function (hs) {
          var isSel = hs.id === selectedId;
          var isVis = Boolean(visited[hs.id]);
          if (isSel) active = hs;
          var btn = el('button', {
            type: 'button',
            className: 'exp-hotspot-pill' + (isSel ? ' is-active' : isVis ? ' is-done' : ''),
            'aria-pressed': String(isSel),
            'data-hotspot-btn': hs.id,
          }, (isVis && !isSel ? '✓ ' : '') + hs.label);
          btn.addEventListener('click', function () { select(hs.id); });
          barEl.appendChild(btn);
        })(hotspots[j]);
      }

      if (active) {
        setText(titleEl, 'hs-title-' + active.id, active.title || active.label);
        setText(bodyEl, 'hs-body-' + active.id, active.body || '');
      }
    }

    draw();
    return { select: select };
  }

  window.EduExplainerPrimitives = {
    el: el,
    clearEl: clearEl,
    createSliderLab: createSliderLab,
    createExperimentToggle: createExperimentToggle,
    createTapOrDragClassifier: createTapOrDragClassifier,
    createHotspotScene: createHotspotScene,
    svgAnim: {
      svgEl: svgEl,
      clearEl: clearEl,
      animateValue: animateValue,
      prefersReducedMotion: prefersReducedMotion,
    },
  };
})();
