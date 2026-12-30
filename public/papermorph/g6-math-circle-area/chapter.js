(function () {
  'use strict';

  var PI = 3.14;

  function formatNum(n) {
    var rounded = Math.round(n * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
  }

  function gcd(a, b) {
    var x = Math.abs(a);
    var y = Math.abs(b);
    while (y) {
      var t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }

  function sectorPath(cx, cy, r, startRad, endRad) {
    var x1 = cx + r * Math.cos(startRad);
    var y1 = cy + r * Math.sin(startRad);
    var x2 = cx + r * Math.cos(endRad);
    var y2 = cy + r * Math.sin(endRad);
    var largeArc = Math.abs(endRad - startRad) > Math.PI ? 1 : 0;
    return (
      'M ' + cx.toFixed(2) + ' ' + cy.toFixed(2) +
      ' L ' + x1.toFixed(2) + ' ' + y1.toFixed(2) +
      ' A ' + r.toFixed(2) + ' ' + r.toFixed(2) + ' 0 ' + largeArc + ' 1 ' +
      x2.toFixed(2) + ' ' + y2.toFixed(2) + ' Z'
    );
  }

  function renderCircleAreaIntro(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;

    var statGrid = p.el('div', { className: 'exp-info-grid' });
    var svg = s.svgEl('svg', { viewBox: '0 0 640 260', role: 'img', 'aria-label': '半徑與圓面積倍數比較圖' });
    stageEl.appendChild(svg);
    stageEl.appendChild(statGrid);

    function draw(radius) {
      s.clearEl(svg);
      p.clearEl(statGrid);

      var scale = 9.5;
      var baseR = 2 * scale;
      var targetR = radius * scale;
      var area = radius * radius * PI;
      var baseArea = 2 * 2 * PI;
      var ratioR = radius / 2;
      var ratioA = ratioR * ratioR;

      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 244, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('circle', { cx: 150, cy: 132, r: baseR, fill: '#bae6fd', stroke: '#0284c7', 'stroke-width': 3 }));
      svg.appendChild(s.svgEl('line', { x1: 150, y1: 132, x2: 150 + baseR, y2: 132, stroke: '#0369a1', 'stroke-width': 2.5 }));
      svg.appendChild(s.svgEl('text', { x: 150, y: 215, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 800 }, '基準圓 r = 2 cm'));
      svg.appendChild(s.svgEl('text', { x: 150, y: 236, 'text-anchor': 'middle', fill: '#475569', 'font-size': 13, 'font-weight': 700 }, '面積 = 12.56 平方公分'));

      svg.appendChild(s.svgEl('circle', { cx: 430, cy: 122, r: targetR, fill: '#fde68a', stroke: '#d97706', 'stroke-width': 3 }));
      svg.appendChild(s.svgEl('line', { x1: 430, y1: 122, x2: 430 + targetR, y2: 122, stroke: '#b45309', 'stroke-width': 3 }));
      svg.appendChild(s.svgEl('circle', { cx: 430, cy: 122, r: 4, fill: '#b45309' }));
      svg.appendChild(s.svgEl('text', { x: 430 + targetR / 2, y: 114, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 13, 'font-weight': 900 }, 'r=' + radius));
      svg.appendChild(s.svgEl('text', { x: 430, y: 238, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 15, 'font-weight': 900 }, '目標圓 r = ' + radius + ' cm（面積 ' + formatNum(area) + ' 平方公分）'));

      var cards = [
        ['半徑是基準圓的', formatNum(ratioR) + ' 倍'],
        ['面積變為基準圓的', formatNum(ratioA) + ' 倍（' + formatNum(ratioR) + ' × ' + formatNum(ratioR) + '）'],
        ['計算式（π = 3.14）', radius + ' × ' + radius + ' × 3.14 = ' + formatNum(area)],
      ];
      for (var i = 0; i < cards.length; i += 1) {
        var card = p.el('div', { className: 'exp-stat-card' });
        card.appendChild(p.el('div', { className: 'exp-stat-label' }, cards[i][0]));
        card.appendChild(p.el('div', { className: 'exp-stat-value' }, cards[i][1]));
        statGrid.appendChild(card);
      }
      if (area === baseArea) {
        statGrid.setAttribute('data-ratio', '1');
      } else {
        statGrid.setAttribute('data-ratio', String(ratioA));
      }
    }

    p.createSliderLab(controlsEl, {
      label: '調整目標圓半徑',
      min: 2,
      max: 10,
      step: 2,
      initial: 6,
      format: function (v) { return v + ' 公分'; },
      presets: [
        { label: '2 cm', value: 2 },
        { label: '4 cm', value: 4 },
        { label: '6 cm', value: 6 },
        { label: '8 cm', value: 8 },
        { label: '10 cm', value: 10 },
      ],
      onChange: draw,
    });
  }

  function renderSliceAndRearrange(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var slices = 8;
    var progress = 1;
    var cancelAnim = null;

    var svg = s.svgEl('svg', { viewBox: '0 0 640 270', role: 'img', 'aria-label': '圓形切拼近似長方形動畫' });
    stageEl.appendChild(svg);

    var formulaNote = p.el('div', { className: 'exp-stat-card' });
    var formulaText = p.el('div', { className: 'exp-stat-value' });
    formulaNote.appendChild(p.el('div', { className: 'exp-stat-label' }, '觀察邊緣形狀'));
    formulaNote.appendChild(formulaText);
    stageEl.appendChild(formulaNote);

    function drawFrame() {
      s.clearEl(svg);
      var r = 78;
      var cx0 = 155;
      var cy0 = 135;
      var rectWidth = Math.PI * r;
      var startX = 290;
      var midY = 135;
      var dTheta = (Math.PI * 2) / slices;
      var half = slices / 2;
      var wedgeStep = rectWidth / half;

      // Left reference circle outline
      svg.appendChild(s.svgEl('text', { x: cx0, y: 28, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, '原本的圓（切 ' + slices + ' 等分）'));
      svg.appendChild(s.svgEl('text', { x: startX + rectWidth / 2, y: 28, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 15, 'font-weight': 900 }, '上下交錯排成近似長方形'));

      // Draw static mini circle split
      for (var c = 0; c < slices; c += 1) {
        var sa = c * dTheta - Math.PI / 2;
        var ea = sa + dTheta;
        var isTop = c < half;
        svg.appendChild(s.svgEl('path', {
          d: sectorPath(cx0, cy0, r, sa, ea),
          fill: isTop ? '#7dd3fc' : '#fdba74',
          stroke: '#ffffff',
          'stroke-width': slices >= 32 ? 0.6 : 1.2,
        }));
      }

      // Draw animated/rearranged row on right
      var rowHalfWidth = Math.min(wedgeStep, 2 * r * Math.sin(dTheta / 2));
      var effectiveSpan = rowHalfWidth * (half + 0.5);
      var offsetX = startX + (rectWidth - effectiveSpan) / 2;

      for (var i = 0; i < slices; i += 1) {
        var topGroup = i < half;
        var idxInGroup = topGroup ? i : i - half;
        var targetX = offsetX + idxInGroup * rowHalfWidth + (topGroup ? 0 : rowHalfWidth * 0.5);
        var spreadY = (1 - progress) * 26;
        var tipX = targetX + rowHalfWidth / 2;
        var arcCenterY = topGroup ? (midY + r / 2 - spreadY) : (midY - r / 2 + spreadY);
        var baseStart = topGroup ? (-Math.PI / 2 - dTheta / 2) : (Math.PI / 2 - dTheta / 2);
        var baseEnd = topGroup ? (-Math.PI / 2 + dTheta / 2) : (Math.PI / 2 + dTheta / 2);

        svg.appendChild(s.svgEl('path', {
          d: sectorPath(tipX, arcCenterY, r, baseStart, baseEnd),
          fill: topGroup ? '#38bdf8' : '#fb923c',
          stroke: '#ffffff',
          'stroke-width': slices >= 32 ? 0.5 : 1.2,
        }));
      }

      // Dashed bounding rectangle when rearranged
      if (progress > 0.7) {
        var rectTop = midY - r / 2;
        svg.appendChild(s.svgEl('rect', {
          x: offsetX,
          y: rectTop,
          width: rectWidth,
          height: r,
          fill: 'none',
          stroke: '#0369a1',
          'stroke-width': 2.2,
          'stroke-dasharray': '6 4',
        }));
        svg.appendChild(s.svgEl('text', {
          x: offsetX + rectWidth / 2,
          y: rectTop - 8,
          'text-anchor': 'middle',
          fill: '#0369a1',
          'font-size': 13,
          'font-weight': 900,
        }, '長邊 ≈ 圓周長的一半'));
        svg.appendChild(s.svgEl('text', {
          x: offsetX + rectWidth + 10,
          y: midY + 5,
          fill: '#b45309',
          'font-size': 13,
          'font-weight': 900,
        }, '寬＝半徑'));
      }

      if (slices <= 8) {
        formulaText.textContent = '目前切 ' + slices + ' 等分：上下邊還彎彎的，像波浪一樣。試試切換到 32 或 64 等分！';
      } else if (slices === 16) {
        formulaText.textContent = '目前切 16 等分：開始越來越直、越來越接近長方形囉！';
      } else {
        formulaText.textContent = '目前切 ' + slices + ' 等分：上下邊幾乎拉成直線，已經非常接近標準長方形！';
      }
    }

    var values = [4, 8, 16, 32, 64];
    p.createSliderLab(controlsEl, {
      label: '選擇切拼等分數',
      min: 0,
      max: values.length - 1,
      step: 1,
      initial: 1,
      format: function (idx) { return values[idx] + ' 等分'; },
      presets: [
        { label: '4 等分', value: 0 },
        { label: '8 等分', value: 1 },
        { label: '16 等分', value: 2 },
        { label: '32 等分', value: 3 },
        { label: '64 等分', value: 4 },
      ],
      onChange: function (idx) {
        slices = values[idx] || 8;
        if (cancelAnim) cancelAnim();
        cancelAnim = s.animateValue({
          from: 0,
          to: 1,
          duration: 380,
          onUpdate: function (v) {
            progress = v;
            drawFrame();
          },
        });
      },
    });

    ctx.registerCleanup(function () {
      if (cancelAnim) cancelAnim();
    });
  }

  function renderFormulaDerivation(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 250', role: 'img', 'aria-label': '圓面積公式推導圖解' });
    stageEl.appendChild(svg);

    function draw(mode) {
      s.clearEl(svg);
      var rx = 140;
      var ry = 70;
      var rw = 360;
      var rh = 110;

      // Rectangle made of fine wedges
      var half = 16;
      var step = rw / half;
      for (var i = 0; i < half; i += 1) {
        svg.appendChild(s.svgEl('polygon', {
          points: (rx + i * step) + ',' + ry + ' ' + (rx + (i + 1) * step) + ',' + ry + ' ' + (rx + (i + 0.5) * step) + ',' + (ry + rh),
          fill: mode === 'trap' ? '#fecdd3' : '#bae6fd',
          stroke: '#ffffff',
          'stroke-width': 1,
        }));
        svg.appendChild(s.svgEl('polygon', {
          points: (rx + i * step) + ',' + (ry + rh) + ' ' + (rx + (i + 1) * step) + ',' + (ry + rh) + ' ' + (rx + (i + 0.5) * step) + ',' + ry,
          fill: mode === 'trap' ? '#fde68a' : '#fed7aa',
          stroke: '#ffffff',
          'stroke-width': 1,
        }));
      }

      svg.appendChild(s.svgEl('rect', {
        x: rx,
        y: ry,
        width: rw,
        height: rh,
        fill: 'none',
        stroke: mode === 'sides' ? '#0284c7' : mode === 'trap' ? '#e11d48' : '#059669',
        'stroke-width': 3,
      }));

      // Top length highlight
      svg.appendChild(s.svgEl('line', { x1: rx, y1: ry - 16, x2: rx + rw, y2: ry - 16, stroke: '#0284c7', 'stroke-width': 3.5 }));
      svg.appendChild(s.svgEl('text', { x: rx + rw / 2, y: ry - 26, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 15, 'font-weight': 900 }, '長 ＝ 圓周長的一半 ＝ 半徑 × 3.14'));

      // Right width highlight
      svg.appendChild(s.svgEl('line', { x1: rx + rw + 16, y1: ry, x2: rx + rw + 16, y2: ry + rh, stroke: '#d97706', 'stroke-width': 3.5 }));
      svg.appendChild(s.svgEl('text', { x: rx + rw + 26, y: ry + rh / 2 + 5, fill: '#b45309', 'font-size': 15, 'font-weight': 900 }, '寬＝半徑'));

      var boxBg = mode === 'trap' ? '#ffe4e6' : mode === 'formula' ? '#d1fae5' : '#e0f2fe';
      var boxStroke = mode === 'trap' ? '#e11d48' : mode === 'formula' ? '#059669' : '#0284c7';
      var boxColor = mode === 'trap' ? '#9f1239' : mode === 'formula' ? '#065f46' : '#0c4a6e';
      var msg = mode === 'sides'
        ? '藍色弧長總和＝一半圓周長；左右直邊長度＝半徑。'
        : mode === 'formula'
          ? '圓面積 ＝ 長 × 寬 ＝（半徑 × 3.14）× 半徑 ＝ 半徑 × 半徑 × 3.14'
          : '直徑 10 公分要先 ÷ 2 得半徑 5！正確：5 × 5 × 3.14 = 78.5（不是 10 × 10 × 3.14）';

      svg.appendChild(s.svgEl('rect', { x: 40, y: 196, width: 560, height: 42, rx: 12, fill: boxBg, stroke: boxStroke, 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 222, 'text-anchor': 'middle', fill: boxColor, 'font-size': 14, 'font-weight': 900 }, msg));
    }

    p.createExperimentToggle(controlsEl, {
      label: '選擇推導步驟',
      initial: 'sides',
      options: [
        { label: '1. 對照長與寬', value: 'sides' },
        { label: '2. 合成面積公式', value: 'formula' },
        { label: '3. 直徑陷阱提醒', value: 'trap' },
      ],
      onChange: draw,
    });
  }

  function renderSectorLab(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 250', role: 'img', 'aria-label': '扇形圓心角與面積比例圖' });
    var statGrid = p.el('div', { className: 'exp-info-grid' });
    stageEl.appendChild(svg);
    stageEl.appendChild(statGrid);

    function draw(deg) {
      s.clearEl(svg);
      p.clearEl(statGrid);

      var cx = 190;
      var cy = 126;
      var r = 92;
      var start = -Math.PI / 2;
      var end = start + (deg * Math.PI) / 180;
      var g = gcd(deg, 360);
      var num = deg / g;
      var den = 360 / g;
      var fullArea = 314; // r = 10 cm, 10 * 10 * 3.14 = 314
      var exactQuarter = (fullArea * deg) % 360 === 0 || (deg % 90 === 0);
      var sectorArea = (fullArea * deg) / 360;
      var sign = exactQuarter ? '＝' : '≈';

      svg.appendChild(s.svgEl('circle', { cx: cx, cy: cy, r: r, fill: '#f1f5f9', stroke: '#cbd5e1', 'stroke-width': 2.5, 'stroke-dasharray': '5 4' }));
      if (deg >= 360) {
        svg.appendChild(s.svgEl('circle', { cx: cx, cy: cy, r: r, fill: '#38bdf8', stroke: '#0284c7', 'stroke-width': 3 }));
      } else {
        svg.appendChild(s.svgEl('path', { d: sectorPath(cx, cy, r, start, end), fill: '#38bdf8', stroke: '#0284c7', 'stroke-width': 3 }));
      }
      svg.appendChild(s.svgEl('circle', { cx: cx, cy: cy, r: 4, fill: '#0c4a6e' }));
      svg.appendChild(s.svgEl('text', { x: cx, y: 238, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 14, 'font-weight': 900 }, '半徑 r = 10 cm（整圓面積 = 314 cm²）'));

      // Right equation board
      svg.appendChild(s.svgEl('rect', { x: 330, y: 36, width: 280, height: 176, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 470, y: 74, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 15, 'font-weight': 900 }, '圓心角 ' + deg + '° ÷ 360°'));
      svg.appendChild(s.svgEl('text', { x: 470, y: 112, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 24, 'font-weight': 900 }, '= ' + num + ' / ' + den + ' 圓'));
      svg.appendChild(s.svgEl('text', { x: 470, y: 152, 'text-anchor': 'middle', fill: '#475569', 'font-size': 14, 'font-weight': 800 }, '扇形面積 ' + sign + ' 314 × ' + num + '/' + den));
      svg.appendChild(s.svgEl('text', { x: 470, y: 190, 'text-anchor': 'middle', fill: '#b45309', 'font-size': 22, 'font-weight': 900 }, sign + ' ' + formatNum(sectorArea) + ' 平方公分'));

      var info = [
        ['幾分之幾圓', num + '/' + den + ' 圓'],
        ['扇形面積', sign + ' ' + formatNum(sectorArea) + ' 平方公分'],
        ['提醒符號', exactQuarter ? '整除使用「＝」' : '除不盡取概數使用「≈」'],
      ];
      for (var i = 0; i < info.length; i += 1) {
        var c = p.el('div', { className: 'exp-stat-card' });
        c.appendChild(p.el('div', { className: 'exp-stat-label' }, info[i][0]));
        c.appendChild(p.el('div', { className: 'exp-stat-value' }, info[i][1]));
        statGrid.appendChild(c);
      }
    }

    p.createSliderLab(controlsEl, {
      label: '調整扇形圓心角',
      min: 30,
      max: 270,
      step: 30,
      initial: 90,
      format: function (v) { return v + '°'; },
      presets: [
        { label: '90°（1/4 圓）', value: 90 },
        { label: '120°（1/3 圓）', value: 120 },
        { label: '180°（1/2 圓）', value: 180 },
        { label: '270°（3/4 圓）', value: 270 },
      ],
      onChange: draw,
    });
  }

  function renderCheckpoint(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var introBox = p.el('div', { className: 'exp-stat-card' });
    var introText = p.el('div', { className: 'exp-stat-label' });
    ctx.setZhuyinText(introText, 'cp-tip', '提醒：看到「直徑 10 公分」時，先除以 2 得到半徑 5 公分，再判斷這張卡片屬於哪一類！');
    introBox.appendChild(introText);
    stageEl.appendChild(introBox);

    p.createTapOrDragClassifier(controlsEl, {
      hintText: '請點選或拖曳下方 4 張算式卡，分類到正確的籃子：',
      completeText: '全對了！你已分清楚圓面積、扇形面積、圓周長與直徑陷阱，已解鎖 +10 XP！',
      setZhuyinText: ctx.setZhuyinText,
      categories: [
        { id: 'area', label: '圓面積公式' },
        { id: 'sector', label: '扇形面積' },
        { id: 'circumference', label: '圓周長（易混淆）' },
        { id: 'trap', label: '常見誤算陷阱' },
      ],
      items: [
        {
          id: 'c1',
          text: '直徑 10 cm 算圓面積：5 × 5 × 3.14 = 78.5 cm²',
          categoryId: 'area',
          feedbackCorrect: '正確！直徑先除以 2 得半徑 5，再平方乘以 3.14。',
          feedbackRetry: '這題先將直徑 ÷ 2 得到半徑 5，算出的單位是 cm²，屬於圓面積喔。',
        },
        {
          id: 'c2',
          text: '半徑 10 cm、圓心角 90°：314 × 90/360 = 78.5 cm²',
          categoryId: 'sector',
          feedbackCorrect: '沒錯！90° 是 1/4 圓，用整圓面積乘以 90/360。',
          feedbackRetry: '算式裡有「圓心角 90° / 360°」，代表算的是一部分扇形面積。',
        },
        {
          id: 'c3',
          text: '直徑 10 cm 算外框長度：10 × 3.14 = 31.4 cm',
          categoryId: 'circumference',
          feedbackCorrect: '答對了！直徑 × 3.14 算出的是長度單位（圓周長）。',
          feedbackRetry: '注意單位是 cm（長度），直徑 × 3.14 算的是圓周長，不是面積。',
        },
        {
          id: 'c4',
          text: '直徑 10 cm 算面積卻直接寫：10 × 10 × 3.14 = 314 cm²',
          categoryId: 'trap',
          feedbackCorrect: '火眼金睛！忘記把直徑除以 2 會讓面積整整多算 4 倍。',
          feedbackRetry: '再看仔細：題目給的是「直徑 10 cm」，直接用 10 × 10 會錯很大喔！',
        },
      ],
      onAttempt: ctx.notifyCheckpointAttempt,
      onComplete: ctx.notifyCheckpointPassed,
    });
  }

  window.EduExplainerCore.mount({
    slug: 'g6-math-circle-area',
    badge: '六上數學 · 互動解說',
    title: '圓面積與扇形面積',
    steps: [
      {
        id: 'intro',
        label: '半徑直覺',
        title: '半徑變長時，圓面積怎麼變化？',
        caption: '拖動滑桿改變半徑，比較右邊大圓和左邊半徑 2 公分基準圓的大小變化。',
        takeaway: '半徑變為 2 倍，面積會變為 2 × 2 ＝ 4 倍；半徑變為 3 倍，面積會變為 9 倍。',
        render: renderCircleAreaIntro,
      },
      {
        id: 'slice',
        label: '切拼實驗',
        title: '把圓形披薩切開，拼成近似長方形',
        caption: '試著從 4 等分一路增加到 64 等分，觀察上下波浪邊怎麼越來越平直！',
        takeaway: '切得越細，上下交錯排好的圖形就越接近一個標準長方形。',
        render: renderSliceAndRearrange,
      },
      {
        id: 'formula',
        label: '公式推導',
        title: '長 × 寬，推導出圓面積公式',
        caption: '切換三個步驟，把長方形的「長」和「寬」對回圓形的「圓周長一半」和「半徑」。',
        takeaway: '圓面積 ＝ 半徑 × 半徑 × 3.14；如果題目只給直徑，記得先除以 2！',
        render: renderFormulaDerivation,
      },
      {
        id: 'sector',
        label: '扇形面積',
        title: '圓心角佔 360° 的幾分之幾，就是幾分之幾圓',
        caption: '以半徑 10 公分為例（整圓 314 平方公分），轉動圓心角看看扇形面積變化。',
        takeaway: '扇形面積 ＝ 圓面積 ×（圓心角 ÷ 360°）；除不盡時要寫「≈」而不是「＝」。',
        render: renderSectorLab,
      },
    ],
    checkpoint: {
      id: 'cp-circle-area',
      label: '動手檢查點',
      title: '公式辨識與避錯大考驗',
      caption: '把 4 張算式卡片放進正確分類，全對即可解鎖 +10 XP 並進入實戰驗證！',
      render: renderCheckpoint,
    },
  });
})();
