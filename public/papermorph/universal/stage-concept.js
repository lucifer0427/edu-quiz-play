(function () {
  'use strict';

  function renderConceptCompare(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var el = ctx.primitives.el;
    var leftPts = Array.isArray(p.leftPoints) ? p.leftPoints : [];
    var rightPts = Array.isArray(p.rightPoints) ? p.rightPoints : [];

    var grid = el('div', { className: 'univ-compare-grid' });
    var colL = el('div', { className: 'univ-compare-col' });
    var tL = el('h3', { className: 'univ-compare-title' });
    ctx.setZhuyinText(tL, 'cc-lt', String(p.leftTitle || '概念 A'));
    var ulL = el('ul', { className: 'univ-compare-list' });
    leftPts.forEach(function (item, idx) {
      var li = el('li');
      ctx.setZhuyinText(li, 'cc-lp-' + idx, String(item));
      ulL.appendChild(li);
    });
    colL.appendChild(tL);
    colL.appendChild(ulL);

    var colR = el('div', { className: 'univ-compare-col is-right' });
    var tR = el('h3', { className: 'univ-compare-title' });
    ctx.setZhuyinText(tR, 'cc-rt', String(p.rightTitle || '概念 B'));
    var ulR = el('ul', { className: 'univ-compare-list' });
    rightPts.forEach(function (item, idx) {
      var li = el('li');
      ctx.setZhuyinText(li, 'cc-rp-' + idx, String(item));
      ulR.appendChild(li);
    });
    colR.appendChild(tR);
    colR.appendChild(ulR);

    grid.appendChild(colL);
    grid.appendChild(colR);
    stageEl.appendChild(grid);

    var summary = el('div', { className: 'univ-analogy' });
    controlsEl.appendChild(summary);
    ctx.primitives.createExperimentToggle(controlsEl, {
      label: '聚焦比較重點',
      initial: 'both',
      options: [
        { value: 'both', label: '兩邊並列對照' },
        { value: 'left', label: '只看左側' },
        { value: 'right', label: '只看右側' },
      ],
      onChange: function (v) {
        colL.hidden = v === 'right';
        colR.hidden = v === 'left';
        var msg = v === 'left'
          ? '先仔細記住「' + String(p.leftTitle || '左側') + '」的特徵！'
          : v === 'right'
            ? '再對比「' + String(p.rightTitle || '右側') + '」有什麼不同！'
            : '比較兩側關鍵差異，更容易在測驗中辨別陷阱。';
        ctx.setZhuyinText(summary, 'cc-sum-' + v, msg);
      },
    });
  }

  function renderFlowCause(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var nodes = Array.isArray(p.nodes) && p.nodes.length > 0 ? p.nodes : ['原因', '經過', '結果'];
    var svg = svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '因果流程圖' });
    stageEl.appendChild(svg);

    var noteEl = ctx.primitives.el('div', { className: 'univ-analogy' });
    controlsEl.appendChild(noteEl);

    function draw(active) {
      clearEl(svg);
      svg.appendChild(svgEl('rect', { x: 12, y: 12, width: 616, height: 140, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      var count = Math.min(5, nodes.length);
      var gap = 22;
      var boxW = (568 - gap * (count - 1)) / count;
      for (var i = 0; i < count; i += 1) {
        var bx = 36 + i * (boxW + gap);
        var isSel = i === active;
        svg.appendChild(svgEl('rect', {
          x: bx,
          y: 44,
          width: boxW,
          height: 76,
          rx: 14,
          fill: isSel ? '#0284c7' : '#ffffff',
          stroke: isSel ? '#0369a1' : '#94a3b8',
          'stroke-width': isSel ? 3 : 2,
        }));
        var txt = String(nodes[i]);
        if (txt.length > 10) txt = txt.slice(0, 10) + '…';
        svg.appendChild(svgEl('text', {
          x: bx + boxW / 2,
          y: 74,
          'text-anchor': 'middle',
          fill: isSel ? '#bae6fd' : '#0369a1',
          'font-size': 12,
          'font-weight': 900,
        }, '步驟 ' + (i + 1)));
        svg.appendChild(svgEl('text', {
          x: bx + boxW / 2,
          y: 98,
          'text-anchor': 'middle',
          fill: isSel ? '#ffffff' : '#0f172a',
          'font-size': 13,
          'font-weight': 900,
        }, txt));
        if (i < count - 1) {
          var ax = bx + boxW + 4;
          svg.appendChild(svgEl('text', { x: ax + 7, y: 88, 'text-anchor': 'middle', fill: '#f59e0b', 'font-size': 18, 'font-weight': 900 }, '→'));
        }
      }
      ctx.setZhuyinText(noteEl, 'fc-note-' + active, '步驟 ' + (active + 1) + '：' + String(nodes[active] || ''));
    }

    ctx.primitives.createExperimentToggle(controlsEl, {
      label: '點擊查看每一步',
      initial: '0',
      options: nodes.slice(0, 5).map(function (_n, idx) {
        return { value: String(idx), label: '第 ' + (idx + 1) + ' 步' };
      }),
      onChange: function (v) { draw(Number(v)); },
    });
  }

  function renderPhraseAudioCards(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var el = ctx.primitives.el;
    var cards = Array.isArray(p.cards) ? p.cards : [];
    var lang = String(p.lang || '');
    var isHakka = lang === 'hakka';
    var isMinnan = lang === 'minnan';

    var grid = el('div', { className: 'univ-card-grid' });
    cards.forEach(function (card, idx) {
      var box = el('div', { className: 'univ-phrase-card' });
      var phrase = String(card.phrase || '');
      var pron = String(card.pronunciation || '');
      var mean = String(card.meaning || '');

      var h = el('div', { className: 'univ-phrase-head' }, phrase);
      var sub = el('div', { className: 'univ-phrase-sub' }, pron);
      var m = el('div', { className: 'univ-phrase-mean' });
      ctx.setZhuyinText(m, 'pac-m-' + idx, mean ? '意思：' + mean : '');
      box.appendChild(h);
      if (pron) box.appendChild(sub);
      if (mean) box.appendChild(m);

      var actions = el('div', { className: 'univ-phrase-actions' });
      var speakBtn = el('button', { type: 'button', className: 'exp-btn exp-btn-violet' }, '🔊 朗讀');
      speakBtn.addEventListener('click', function () {
        ctx.bridge.sfx.tap();
        ctx.bridge.speak([phrase, mean].filter(Boolean).join('，'));
      });
      actions.appendChild(speakBtn);

      if (isHakka || isMinnan) {
        var dictUrl = isHakka ? 'https://hakka.dict.edu.tw/' : 'https://sutian.moe.edu.tw/';
        var dictBtn = el('button', { type: 'button', className: 'exp-btn' }, isHakka ? '教育部客語辭典' : '教育部閩南語辭典');
        dictBtn.addEventListener('click', function () {
          ctx.bridge.sfx.tap();
          ctx.bridge.openExternal(dictUrl);
        });
        actions.appendChild(dictBtn);
      }

      box.appendChild(actions);
      grid.appendChild(box);
    });
    stageEl.appendChild(grid);

    var tip = el('div', { className: 'univ-analogy' },
      isHakka || isMinnan
        ? '點選「朗讀」可聽華語導讀；點擊辭典按鈕會開啟教育部官方辭典聽道地發音。'
        : '點選每張卡片的「朗讀」，跟著念一遍加深印象。');
    controlsEl.appendChild(tip);
  }

  function renderConceptMap(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var center = String(p.center || '核心概念');
    var branches = Array.isArray(p.branches) && p.branches.length > 0 ? p.branches : ['重點一', '重點二', '重點三'];
    var coords = [
      { x: 145, y: 66 },
      { x: 495, y: 66 },
      { x: 145, y: 204 },
      { x: 495, y: 204 },
      { x: 320, y: 226 },
    ];
    var hotspots = branches.slice(0, 5).map(function (b, idx) {
      var str = String(b);
      var pt = coords[idx] || { x: 320, y: 200 };
      return {
        id: 'br-' + idx,
        label: str.split('：')[0].slice(0, 8) || ('分支 ' + (idx + 1)),
        title: center + ' → 重點 ' + (idx + 1),
        body: str,
        x: pt.x,
        y: pt.y,
        badge: String(idx + 1),
      };
    });

    ctx.primitives.createHotspotScene(stageEl, controlsEl, {
      viewBox: '0 0 640 270',
      ariaLabel: center + ' 概念圖',
      hotspots: hotspots,
      setZhuyinText: ctx.setZhuyinText,
      renderScene: function (svg, api) {
        var svgEl = api.svgEl;
        svg.appendChild(svgEl('rect', { x: 14, y: 10, width: 612, height: 250, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
        for (var i = 0; i < hotspots.length; i += 1) {
          svg.appendChild(svgEl('line', { x1: 320, y1: 135, x2: hotspots[i].x, y2: hotspots[i].y, stroke: '#93c5fd', 'stroke-width': 4 }));
        }
        svg.appendChild(svgEl('rect', { x: 220, y: 105, width: 200, height: 60, rx: 16, fill: '#0284c7', stroke: '#0369a1', 'stroke-width': 3 }));
        var cText = center.length > 10 ? center.slice(0, 10) + '…' : center;
        svg.appendChild(svgEl('text', { x: 320, y: 141, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 15, 'font-weight': 900 }, cText));
      },
    });
  }

  function renderTimeline(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var nodes = Array.isArray(p.nodes) && p.nodes.length > 0 ? p.nodes : ['早期', '中期', '近代', '現代'];
    var hotspots = nodes.slice(0, 5).map(function (item, idx) {
      var count = Math.min(5, nodes.length);
      var x = count === 1 ? 320 : 88 + (idx / (count - 1)) * 464;
      return {
        id: 'tl-' + idx,
        label: '階段 ' + (idx + 1),
        title: '時間軸第 ' + (idx + 1) + ' 階段',
        body: String(item),
        x: Math.round(x),
        y: 120,
        badge: String(idx + 1),
      };
    });

    ctx.primitives.createHotspotScene(stageEl, controlsEl, {
      viewBox: '0 0 640 215',
      ariaLabel: '歷史與順序時間軸',
      hotspots: hotspots,
      setZhuyinText: ctx.setZhuyinText,
      renderScene: function (svg, api) {
        var svgEl = api.svgEl;
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }));
        svg.appendChild(svgEl('line', { x1: 60, y1: 120, x2: 580, y2: 120, stroke: '#d97706', 'stroke-width': 6, 'stroke-linecap': 'round' }));
        svg.appendChild(svgEl('polygon', { points: '590,120 572,110 572,130', fill: '#d97706' }));
        svg.appendChild(svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 16, 'font-weight': 900 }, '點選時間軸節點，依序看事件發展'));
      },
    });
  }

  function renderWordParts(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var el = ctx.primitives.el;
    var items = Array.isArray(p.items) ? p.items : [];
    var grid = el('div', { className: 'univ-card-grid' });
    items.forEach(function (raw, idx) {
      var segs = String(raw).split('|');
      var word = segs[0] || '';
      var note = segs[1] || '';
      var ex = segs[2] || '';
      var card = el('div', { className: 'univ-phrase-card' });
      var h = el('div', { className: 'univ-phrase-head' });
      ctx.setZhuyinText(h, 'wp-h-' + idx, word);
      card.appendChild(h);
      if (note) {
        var sub = el('div', { className: 'univ-phrase-sub' });
        ctx.setZhuyinText(sub, 'wp-n-' + idx, note);
        card.appendChild(sub);
      }
      if (ex) {
        var m = el('div', { className: 'univ-phrase-mean' });
        ctx.setZhuyinText(m, 'wp-e-' + idx, '例詞：' + ex);
        card.appendChild(m);
      }
      var btn = el('button', { type: 'button', className: 'exp-btn exp-btn-violet' }, '🔊 唸一遍');
      btn.addEventListener('click', function () {
        ctx.bridge.sfx.tap();
        ctx.bridge.speak([word, ex].filter(Boolean).join('，'));
      });
      card.appendChild(btn);
      grid.appendChild(card);
    });
    stageEl.appendChild(grid);
    var tip = el('div', { className: 'univ-analogy' });
    ctx.setZhuyinText(tip, 'wp-tip', '點選字卡的「唸一遍」聽發音與例詞，記住部件與讀音。');
    controlsEl.appendChild(tip);
  }

  window.EduUnivConcept = {
    concept_compare: renderConceptCompare,
    flow_cause: renderFlowCause,
    phrase_audio_cards: renderPhraseAudioCards,
    concept_map: renderConceptMap,
    timeline: renderTimeline,
    word_parts: renderWordParts,
  };
})();
