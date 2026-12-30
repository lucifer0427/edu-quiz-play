(function () {
  'use strict';

  function formatExactDecimal(pct) {
    if (pct === 0) return '0';
    if (pct === 100) return '1';
    var padded = pct < 10 ? '0' + pct : String(pct);
    return '0.' + padded.replace(/0$/, '');
  }

  function renderGridRatio(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 280', role: 'img', 'aria-label': '百格板比率與百分率對照圖' });
    stageEl.appendChild(svg);

    var stats = p.el('div', { className: 'exp-info-grid' });
    var statFrac = p.el('div', { className: 'exp-stat-card' });
    var statDec = p.el('div', { className: 'exp-stat-card' });
    var statPct = p.el('div', { className: 'exp-stat-card' });
    stats.appendChild(statFrac);
    stats.appendChild(statDec);
    stats.appendChild(statPct);
    stageEl.appendChild(stats);

    function setCard(card, label, value) {
      p.clearEl(card);
      card.appendChild(p.el('div', { className: 'exp-stat-label' }, label));
      card.appendChild(p.el('div', { className: 'exp-stat-value' }, value));
    }

    function draw(part) {
      s.clearEl(svg);
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 264, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, '10 × 10 百格板：塗色幾格就是百分之幾！'));

      var gx = 80;
      var gy = 48;
      var cell = 20;
      for (var i = 0; i < 100; i += 1) {
        var row = Math.floor(i / 10);
        var col = i % 10;
        var filled = i < part;
        svg.appendChild(s.svgEl('rect', {
          x: gx + col * cell,
          y: gy + row * cell,
          width: cell - 2,
          height: cell - 2,
          rx: 4,
          fill: filled ? '#0ea5e9' : '#e2e8f0',
          stroke: filled ? '#0284c7' : '#cbd5e1',
          'stroke-width': 1,
        }));
      }

      svg.appendChild(s.svgEl('rect', { x: 318, y: 66, width: 278, height: 158, rx: 14, fill: '#e0f2fe', stroke: '#38bdf8', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 457, y: 98, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 14, 'font-weight': 900 }, '塗色 ' + part + ' 格 ÷ 全部 100 格'));
      svg.appendChild(s.svgEl('text', { x: 457, y: 142, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 28, 'font-weight': 900 }, part + '%'));
      svg.appendChild(s.svgEl('text', { x: 457, y: 178, 'text-anchor': 'middle', fill: '#334155', 'font-size': 14, 'font-weight': 800 }, '＝ ' + part + '/100 ＝ ' + formatExactDecimal(part)));
      svg.appendChild(s.svgEl('text', { x: 457, y: 205, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 12, 'font-weight': 800 }, '未塗色部分：' + (100 - part) + '%（兩者合起來 100%）'));

      setCard(statFrac, '分數寫法', part + ' / 100');
      setCard(statDec, '小數比率', formatExactDecimal(part));
      setCard(statPct, '百分率（%）', part + '%');
    }

    p.createSliderLab(controlsEl, {
      label: '調整塗色格數',
      min: 0,
      max: 100,
      step: 5,
      initial: 25,
      format: function (v) { return v + ' 格（' + v + '%）'; },
      presets: [
        { label: '20%', value: 20 },
        { label: '25%', value: 25 },
        { label: '50%', value: 50 },
        { label: '75%', value: 75 },
      ],
      onChange: draw,
    });
  }

  function renderDiscountLab(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 245', role: 'img', 'aria-label': '打折與減價金額條狀比較圖' });
    stageEl.appendChild(svg);

    var modes = {
      d80: { label: '打八折（付 80%）', payPct: 80, formula: '原價 × 80%' },
      d75: { label: '打七五折（付 75%）', payPct: 75, formula: '原價 × 75%' },
      off20: { label: '20% off（減價 20%）', payPct: 80, formula: '原價 × (100% − 20%) = 原價 × 80%' },
      off30: { label: '30% off（減價 30%）', payPct: 70, formula: '原價 × (100% − 30%) = 原價 × 70%' },
    };
    var currentPrice = 800;
    var currentMode = 'd80';

    function draw() {
      s.clearEl(svg);
      var m = modes[currentMode];
      var offPct = 100 - m.payPct;
      var payAmt = (currentPrice * m.payPct) / 100;
      var saveAmt = (currentPrice * offPct) / 100;
      var barX = 48;
      var barW = 544;
      var payW = (barW * m.payPct) / 100;
      var saveW = barW - payW;

      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 229, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 36, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, m.label + '｜原價 ' + currentPrice + ' 元'));

      // Full original price bar label
      svg.appendChild(s.svgEl('text', { x: barX, y: 68, fill: '#475569', 'font-size': 13, 'font-weight': 800 }, '原本 100% = ' + currentPrice + ' 元'));

      // Split bar: Pay + Save
      svg.appendChild(s.svgEl('rect', { x: barX, y: 80, width: payW, height: 54, rx: 10, fill: '#0ea5e9' }));
      svg.appendChild(s.svgEl('text', { x: barX + payW / 2, y: 112, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 15, 'font-weight': 900 }, '實付 ' + m.payPct + '%（' + payAmt + ' 元）'));

      svg.appendChild(s.svgEl('rect', { x: barX + payW + 4, y: 80, width: Math.max(0, saveW - 4), height: 54, rx: 10, fill: '#f59e0b' }));
      if (saveW >= 80) {
        svg.appendChild(s.svgEl('text', { x: barX + payW + 2 + saveW / 2, y: 112, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 13, 'font-weight': 900 }, '省 ' + offPct + '%（' + saveAmt + ' 元）'));
      }

      svg.appendChild(s.svgEl('rect', { x: 40, y: 156, width: 560, height: 62, rx: 12, fill: '#e0f2fe', stroke: '#38bdf8', 'stroke-width': 1.5 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 182, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 14, 'font-weight': 900 }, m.formula));
      svg.appendChild(s.svgEl('text', { x: 320, y: 205, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 15, 'font-weight': 900 }, currentPrice + ' × ' + formatExactDecimal(m.payPct) + ' = ' + payAmt + ' 元（省下 ' + saveAmt + ' 元）'));
    }

    p.createExperimentToggle(controlsEl, {
      label: '選擇折扣標示方式',
      initial: 'd80',
      options: [
        { label: '打八折', value: 'd80' },
        { label: '打七五折', value: 'd75' },
        { label: '20% off', value: 'off20' },
        { label: '30% off', value: 'off30' },
      ],
      onChange: function (val) {
        currentMode = val;
        draw();
      },
    });

    p.createSliderLab(controlsEl, {
      label: '調整商品原價',
      min: 200,
      max: 1000,
      step: 100,
      initial: 800,
      format: function (v) { return v + ' 元'; },
      presets: [
        { label: '200 元', value: 200 },
        { label: '400 元', value: 400 },
        { label: '800 元', value: 800 },
        { label: '1000 元', value: 1000 },
      ],
      onChange: function (val) {
        currentPrice = val;
        draw();
      },
    });
  }

  function renderMarkupTrap(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 240', role: 'img', 'aria-label': '成本加二成五定價正誤對照圖' });
    stageEl.appendChild(svg);

    function draw(mode) {
      s.clearEl(svg);
      var isWrong = mode === 'wrong';
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 224, rx: 16, fill: isWrong ? '#fff1f2' : '#ecfdf5', stroke: isWrong ? '#fda4af' : '#6ee7b7', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: isWrong ? '#be123c' : '#047857', 'font-size': 16, 'font-weight': 900 }, isWrong ? '✗ 常見陷阱：只算出「加價的 200 元」就當定價！' : '✓ 正確算法：成本 800 元 ＋ 加價 200 元 ＝ 定價 1000 元！'));

      // Cost bar (800)
      svg.appendChild(s.svgEl('rect', { x: 56, y: 74, width: 320, height: 48, rx: 10, fill: '#0284c7' }));
      svg.appendChild(s.svgEl('text', { x: 216, y: 104, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 14, 'font-weight': 900 }, '成本 100% = 800 元'));

      // Markup bar (200)
      svg.appendChild(s.svgEl('rect', { x: 384, y: 74, width: 100, height: 48, rx: 10, fill: '#f59e0b' }));
      svg.appendChild(s.svgEl('text', { x: 434, y: 104, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 13, 'font-weight': 900 }, '+25% = 200'));

      // Highlight bracket
      if (isWrong) {
        svg.appendChild(s.svgEl('rect', { x: 380, y: 68, width: 108, height: 60, rx: 12, fill: 'none', stroke: '#e11d48', 'stroke-width': 3, 'stroke-dasharray': '6 4' }));
        svg.appendChild(s.svgEl('text', { x: 320, y: 162, 'text-anchor': 'middle', fill: '#9f1239', 'font-size': 15, 'font-weight': 900 }, '誤算：800 × 25% = 200 元（比成本還便宜，老闆大虧本！）'));
        svg.appendChild(s.svgEl('text', { x: 320, y: 194, 'text-anchor': 'middle', fill: '#475569', 'font-size': 13, 'font-weight': 800 }, '提醒：「加」二成五表示比成本多 25%，一定要加上原本的成本。'));
      } else {
        svg.appendChild(s.svgEl('rect', { x: 52, y: 68, width: 436, height: 60, rx: 12, fill: 'none', stroke: '#059669', 'stroke-width': 3 }));
        svg.appendChild(s.svgEl('text', { x: 320, y: 162, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 15, 'font-weight': 900 }, '800 × (1 + 25%) = 800 × 1.25 = 1000 元'));
        svg.appendChild(s.svgEl('text', { x: 320, y: 194, 'text-anchor': 'middle', fill: '#047857', 'font-size': 13, 'font-weight': 800 }, '口訣：一成 = 10%，二成五 = 25%，加二成五 = 變成原本的 125%！'));
      }
    }

    p.createExperimentToggle(controlsEl, {
      label: '切換查看常見陷阱與正確做法',
      initial: 'correct',
      options: [
        { label: '看正確做法（加回成本）', value: 'correct' },
        { label: '看常見陷阱（忘了加成本）', value: 'wrong' },
      ],
      onChange: draw,
    });
  }

  function renderExactConvert(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 220', role: 'img', 'aria-label': '分數擴分換算百分率整除實驗室' });
    stageEl.appendChild(svg);

    var denom = 25;
    var part = 12;
    var sliderHost = p.el('div');

    function draw() {
      var factor = 100 / denom;
      var pct = part * factor;
      s.clearEl(svg);
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 204, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, '把分母擴分成 100，就能精確寫出百分率！'));

      var steps = [
        { x: 40, label: '原始分數', val: part + ' / ' + denom, sub: '分子 ÷ 分母' },
        { x: 235, label: '分子分母同乘 ' + factor, val: pct + ' / 100', sub: denom + ' × ' + factor + ' = 100' },
        { x: 430, label: '精確百分率', val: pct + '%', sub: '小數 = ' + formatExactDecimal(pct) },
      ];
      for (var i = 0; i < steps.length; i += 1) {
        var st = steps[i];
        svg.appendChild(s.svgEl('rect', { x: st.x, y: 66, width: 170, height: 112, rx: 14, fill: i === 2 ? '#e0f2fe' : '#ffffff', stroke: i === 2 ? '#0284c7' : '#cbd5e1', 'stroke-width': 2 }));
        svg.appendChild(s.svgEl('text', { x: st.x + 85, y: 94, 'text-anchor': 'middle', fill: '#475569', 'font-size': 12, 'font-weight': 800 }, st.label));
        svg.appendChild(s.svgEl('text', { x: st.x + 85, y: 132, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 22, 'font-weight': 900 }, st.val));
        svg.appendChild(s.svgEl('text', { x: st.x + 85, y: 162, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 12, 'font-weight': 800 }, st.sub));
        if (i < 2) {
          svg.appendChild(s.svgEl('text', { x: st.x + 183, y: 128, 'text-anchor': 'middle', fill: '#0284c7', 'font-size': 20, 'font-weight': 900 }, '→'));
        }
      }
    }

    function rebuildPartSlider() {
      p.clearEl(sliderHost);
      if (part > denom) part = Math.floor(denom / 2);
      p.createSliderLab(sliderHost, {
        label: '調整分子（部分量）',
        min: 1,
        max: denom,
        step: 1,
        initial: part,
        format: function (v) { return v + ' / ' + denom; },
        onChange: function (v) {
          part = v;
          draw();
        },
      });
    }

    p.createExperimentToggle(controlsEl, {
      label: '選擇可整除 100 的全部量（分母）',
      initial: '25',
      options: [
        { label: '總共 10', value: '10' },
        { label: '總共 20', value: '20' },
        { label: '總共 25', value: '25' },
        { label: '總共 50', value: '50' },
      ],
      onChange: function (val) {
        denom = Number(val);
        part = Math.min(part, denom);
        rebuildPartSlider();
        draw();
      },
    });
    controlsEl.appendChild(sliderHost);
    rebuildPartSlider();
    draw();
  }

  function renderCheckpoint(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var tip = p.el('div', { className: 'exp-stat-card' });
    var tipText = p.el('div', { className: 'exp-stat-label' });
    ctx.setZhuyinText(tipText, 'cp-ratio-tip', '提示：先分清「付原價多少%」與「在成本上再加多少%」喔！');
    tip.appendChild(tipText);
    stageEl.appendChild(tip);

    p.createTapOrDragClassifier(controlsEl, {
      hintText: '請點選或拖曳下方 4 張折扣與成數卡片，放進正確的百分率分類：',
      completeText: '4 題全對！你已掌握打折、off 與加幾成的換算，已解鎖 +10 XP！',
      setZhuyinText: ctx.setZhuyinText,
      categories: [
        { id: 'pay-80', label: '實付原價 80%' },
        { id: 'pay-75', label: '實付原價 75%' },
        { id: 'pay-125', label: '定價為成本 125%' },
      ],
      items: [
        {
          id: 'm1',
          text: '球鞋打八折出售',
          categoryId: 'pay-80',
          feedbackCorrect: '答對了！打八折代表實付原價的 80%。',
          feedbackRetry: '「打八折」就是乘以 0.8，換成百分率是多少呢？',
        },
        {
          id: 'm2',
          text: '外套標示 20% off',
          categoryId: 'pay-80',
          feedbackCorrect: '答對了！20% off 是減掉 20%，所以實付 100% − 20% = 80%。',
          feedbackRetry: 'off 代表扣掉折扣，100% 扣掉 20% 還剩下多少%？',
        },
        {
          id: 'm3',
          text: '書包打七五折出售',
          categoryId: 'pay-75',
          feedbackCorrect: '答對了！打七五折等於原價 × 0.75 = 75%。',
          feedbackRetry: '七五折換算成小數是 0.75，也就是百分之多少？',
        },
        {
          id: 'm4',
          text: '背包依成本加二成五定價',
          categoryId: 'pay-125',
          feedbackCorrect: '答對了！加二成五＝成本 100% + 25% ＝ 125%。',
          feedbackRetry: '記得要把原本的成本 100% 加上二成五（25%）喔！',
        },
      ],
      onAttempt: ctx.notifyCheckpointAttempt,
      onComplete: ctx.notifyCheckpointPassed,
    });
  }

  window.EduExplainerCore.mount({
    slug: 'g5-math-ratio-percent',
    badge: '五下數學 · 互動解說',
    title: '比率與百分率',
    steps: [
      {
        id: 'grid-ratio',
        label: '百格比率',
        title: '用百格板看懂「百分之幾」',
        caption: '拉動滑桿改變塗色格數，觀察分數、小數比率和百分率（%）如何一一對應。',
        takeaway: '比率 ＝ 部分量 ÷ 全部量；分母為 100 時，直接加上 % 符號就是百分率。',
        render: renderGridRatio,
      },
      {
        id: 'discount-lab',
        label: '打折與減價',
        title: '「打八折」和「20% off」一樣嗎？',
        caption: '切換不同標籤並調整原價，比較實付金額與省下金額。',
        takeaway: '打八折 ＝ 付 80%；20% off ＝ 扣掉 20%，也是付 80%，兩者結果完全相同！',
        render: renderDiscountLab,
      },
      {
        id: 'markup-trap',
        label: '加幾成避錯',
        title: '成本 800 元「加二成五」，定價是多少？',
        caption: '切換正誤示範，看清為什麼只算 800 × 25% 會把老闆算到虧本！',
        takeaway: '一成 = 10%、二成五 = 25%；「加二成五」一定要算 成本 × (1 + 25%)。',
        render: renderMarkupTrap,
      },
      {
        id: 'exact-convert',
        label: '整除換算',
        title: '把分數精確換算成百分率',
        caption: '選擇不同全部量（10、20、25、50），看看分子分母同乘幾倍能把分母變成 100。',
        takeaway: '擴分讓分母成為 100，就能精確寫出百分率，完全不用四捨五入。',
        render: renderExactConvert,
      },
    ],
    checkpoint: {
      id: 'cp-ratio-percent',
      label: '生活折扣挑戰',
      title: '4 張折扣與成數卡片分類',
      caption: '完成全部 4 題分類就能解鎖 +10 XP 並進入實戰測驗！',
      render: renderCheckpoint,
    },
  });
})();
