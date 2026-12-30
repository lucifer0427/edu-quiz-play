(function () {
  'use strict';

  function renderConductionRace(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 265', role: 'img', 'aria-label': '銅鐵玻璃導熱賽跑動畫' });
    stageEl.appendChild(svg);
    var cancelAnim = null;

    var rods = [
      { name: '銅棒（最快）', y: 68, base: '#f59e0b', hot: '#dc2626', rate: 1.0, order: '第 1 名掉落' },
      { name: '鐵棒（其次）', y: 128, base: '#94a3b8', hot: '#ef4444', rate: 0.62, order: '第 2 名掉落' },
      { name: '玻璃棒（最慢）', y: 188, base: '#bae6fd', hot: '#fb923c', rate: 0.2, order: '久久不掉落' },
    ];

    function draw(progress) {
      s.clearEl(svg);
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 249, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 15, 'font-weight': 900 }, '熱傳導：熱量透過固體內部一棒接一棒傳遞（銅 ＞ 鐵 ＞ 玻璃）'));

      // Flame source on left
      svg.appendChild(s.svgEl('rect', { x: 34, y: 54, width: 42, height: 158, rx: 10, fill: '#fee2e2', stroke: '#ef4444', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 55, y: 138, 'text-anchor': 'middle', fill: '#b91c1c', 'font-size': 14, 'font-weight': 900 }, '熱源'));

      for (var i = 0; i < rods.length; i += 1) {
        var rod = rods[i];
        var len = 390;
        var startX = 86;
        var heatLen = Math.min(len, Math.max(0, progress * rod.rate * len * 1.15));
        var waxX = startX + 310;
        var melted = heatLen >= 310;

        svg.appendChild(s.svgEl('rect', { x: startX, y: rod.y - 10, width: len, height: 20, rx: 10, fill: rod.base, stroke: '#475569', 'stroke-width': 1.5 }));
        if (heatLen > 2) {
          svg.appendChild(s.svgEl('rect', { x: startX, y: rod.y - 10, width: heatLen, height: 20, rx: 10, fill: rod.hot, opacity: 0.78 }));
        }

        // Particles vibrating indicator dots
        for (var d = 0; d < 7; d += 1) {
          var dx = startX + 35 + d * 52;
          var active = dx <= startX + heatLen;
          var jitter = active ? Math.sin(progress * 28 + d * 2 + i) * 3 : 0;
          svg.appendChild(s.svgEl('circle', { cx: dx, cy: rod.y + jitter, r: active ? 4.5 : 3, fill: active ? '#fef08a' : '#ffffff', opacity: active ? 0.95 : 0.7 }));
        }

        // Wax bead
        var waxY = melted ? rod.y + 30 : rod.y + 14;
        svg.appendChild(s.svgEl('circle', { cx: waxX, cy: waxY, r: 8, fill: '#facc15', stroke: '#b45309', 'stroke-width': 2 }));
        svg.appendChild(s.svgEl('text', { x: startX + len + 12, y: rod.y - 1, fill: '#0f172a', 'font-size': 13, 'font-weight': 900 }, rod.name));
        svg.appendChild(s.svgEl('text', { x: startX + len + 12, y: rod.y + 16, fill: melted ? '#dc2626' : '#64748b', 'font-size': 12, 'font-weight': 800 }, melted ? '✓ ' + rod.order : '等待受熱'));
      }

      svg.appendChild(s.svgEl('rect', { x: 40, y: 222, width: 560, height: 28, rx: 10, fill: '#e0f2fe' }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 241, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 13, 'font-weight': 800 }, '生活設計：炒菜鍋「鍋身」用導熱快的金屬，「握柄」用導熱慢的木頭或電木防燙！'));
    }

    p.createExperimentToggle(controlsEl, {
      label: '控制加熱實驗',
      initial: 'reset',
      options: [
        { label: '點火加熱觀察賽跑', value: 'heat' },
        { label: '冷卻重置', value: 'reset' },
      ],
      onChange: function (mode) {
        if (cancelAnim) cancelAnim();
        if (mode === 'reset') {
          draw(0);
        } else {
          cancelAnim = s.animateValue({
            from: 0,
            to: 1,
            duration: 1800,
            onUpdate: draw,
          });
        }
      },
    });

    ctx.registerCleanup(function () {
      if (cancelAnim) cancelAnim();
    });
  }

  function renderConvectionTube(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 270', role: 'img', 'aria-label': '試管加熱底部與頂部熱對流對照' });
    stageEl.appendChild(svg);

    function draw(mode) {
      s.clearEl(svg);
      var isBottom = mode === 'bottom';

      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 254, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, isBottom ? '加熱試管底部：產生強烈熱對流，全管燒開、冰塊迅速融化！' : '加熱試管頂部：熱水浮在上方不下降，底下冰塊竟久久不融！'));

      // Test tube tilted slightly represented upright for clarity
      var tx = 140;
      var ty = 58;
      var tw = 96;
      var th = 166;

      svg.appendChild(s.svgEl('rect', { x: tx, y: ty, width: tw, height: th, rx: 32, fill: isBottom ? '#fed7aa' : '#bae6fd', stroke: '#334155', 'stroke-width': 3 }));
      if (!isBottom) {
        // Hot top layer
        svg.appendChild(s.svgEl('rect', { x: tx + 3, y: ty + 3, width: tw - 6, height: 56, rx: 16, fill: '#fca5a5', opacity: 0.9 }));
        svg.appendChild(s.svgEl('text', { x: tx + tw / 2, y: ty + 36, 'text-anchor': 'middle', fill: '#7f1d1d', 'font-size': 13, 'font-weight': 900 }, '沸騰冒氣'));
      } else {
        svg.appendChild(s.svgEl('text', { x: tx + tw / 2, y: ty + 30, 'text-anchor': 'middle', fill: '#9a3412', 'font-size': 12, 'font-weight': 900 }, '全管滾熱'));
      }

      // Ice cube at bottom
      var iceOpacity = isBottom ? 0.35 : 1;
      svg.appendChild(s.svgEl('rect', { x: tx + 24, y: ty + th - 46, width: 48, height: 32, rx: 6, fill: '#e0f2fe', stroke: '#0284c7', 'stroke-width': 2.5, opacity: iceOpacity }));
      svg.appendChild(s.svgEl('text', { x: tx + tw / 2, y: ty + th - 25, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 12, 'font-weight': 900 }, isBottom ? '快速融化' : '冰塊不融'));

      // Convection arrows
      if (isBottom) {
        svg.appendChild(s.svgEl('path', { d: 'M 170 175 L 170 95 L 160 108 M 170 95 L 180 108', fill: 'none', stroke: '#dc2626', 'stroke-width': 4, 'stroke-linecap': 'round' }));
        svg.appendChild(s.svgEl('path', { d: 'M 206 95 L 206 175 L 196 162 M 206 175 L 216 162', fill: 'none', stroke: '#0284c7', 'stroke-width': 4, 'stroke-linecap': 'round' }));
        // Flame at bottom
        svg.appendChild(s.svgEl('polygon', { points: '188,228 172,250 204,250', fill: '#ef4444' }));
      } else {
        // Flame at top side
        svg.appendChild(s.svgEl('polygon', { points: '240,88 268,74 268,102', fill: '#ef4444' }));
        svg.appendChild(s.svgEl('text', { x: 274, y: 93, fill: '#b91c1c', 'font-size': 13, 'font-weight': 900 }, '← 火源'));
      }

      // Explanation card on right
      svg.appendChild(s.svgEl('rect', { x: 300, y: 62, width: 310, height: 158, rx: 14, fill: isBottom ? '#d1fae5' : '#e0f2fe', stroke: isBottom ? '#10b981' : '#0284c7', 'stroke-width': 2 }));
      var lines = isBottom
        ? [
            '• 底部水受熱膨脹、變輕「上升」',
            '• 上方較冷較重的水「下沉」補位',
            '• 形成上下循環的「熱對流」',
            '• 應用：暖氣放低處、燒開水從鍋底加熱',
          ]
        : [
            '• 最上方的水受熱變輕，本來就在最頂層',
            '• 冷水沉在下面不動，對流完全停止！',
            '• 水本身的「熱傳導」非常慢',
            '• 應用：冷氣裝高處，冷空氣才會下沉降溫',
          ];
      for (var i = 0; i < lines.length; i += 1) {
        svg.appendChild(s.svgEl('text', { x: 316, y: 96 + i * 32, fill: '#0f172a', 'font-size': 14, 'font-weight': 800 }, lines[i]));
      }
    }

    p.createExperimentToggle(controlsEl, {
      label: '切換加熱位置',
      initial: 'bottom',
      options: [
        { label: '加熱試管底部（有對流）', value: 'bottom' },
        { label: '加熱試管頂部（無對流）', value: 'top' },
      ],
      onChange: draw,
    });
  }

  function renderRadiationScene(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 260', role: 'img', 'aria-label': '熱輻射與熱對流方向比較' });
    stageEl.appendChild(svg);

    function draw(mode) {
      s.clearEl(svg);
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 244, rx: 16, fill: mode === 'space' ? '#0f172a' : '#fffdf5', stroke: mode === 'space' ? '#334155' : '#fde68a', 'stroke-width': 2 }));

      if (mode === 'space') {
        svg.appendChild(s.svgEl('circle', { cx: 130, cy: 130, r: 54, fill: '#fbbf24', stroke: '#f97316', 'stroke-width': 4 }));
        svg.appendChild(s.svgEl('text', { x: 130, y: 136, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 16, 'font-weight': 900 }, '太陽'));

        svg.appendChild(s.svgEl('circle', { cx: 510, cy: 130, r: 36, fill: '#38bdf8', stroke: '#10b981', 'stroke-width': 4 }));
        svg.appendChild(s.svgEl('text', { x: 510, y: 136, 'text-anchor': 'middle', fill: '#082f49', 'font-size': 14, 'font-weight': 900 }, '地球'));

        for (var w = 0; w < 3; w += 1) {
          var wy = 104 + w * 26;
          svg.appendChild(s.svgEl('path', {
            d: 'M 196 ' + wy + ' Q 240 ' + (wy - 12) + ' 284 ' + wy + ' T 372 ' + wy + ' T 456 ' + wy,
            fill: 'none',
            stroke: '#fde047',
            'stroke-width': 3.5,
          }));
        }
        svg.appendChild(s.svgEl('text', { x: 325, y: 54, 'text-anchor': 'middle', fill: '#fef08a', 'font-size': 16, 'font-weight': 900 }, '真空外太空：沒有空氣、沒有水、沒有固體！'));
        svg.appendChild(s.svgEl('text', { x: 325, y: 218, 'text-anchor': 'middle', fill: '#e0f2fe', 'font-size': 14, 'font-weight': 800 }, '傳導與對流全斷線，100% 靠「熱輻射」以光速直送地球！'));
        return;
      }

      // Campfire scene
      svg.appendChild(s.svgEl('polygon', { points: '320,104 282,190 358,190', fill: '#f97316', stroke: '#dc2626', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('polygon', { points: '320,130 298,190 342,190', fill: '#fde047' }));
      svg.appendChild(s.svgEl('rect', { x: 268, y: 190, width: 104, height: 14, rx: 6, fill: '#78350f' }));

      if (mode === 'above') {
        svg.appendChild(s.svgEl('path', { d: 'M 304 96 L 304 42 M 320 92 L 320 36 M 336 96 L 336 42', fill: 'none', stroke: '#dc2626', 'stroke-width': 4, 'stroke-linecap': 'round' }));
        svg.appendChild(s.svgEl('rect', { x: 110, y: 214, width: 420, height: 30, rx: 10, fill: '#fee2e2' }));
        svg.appendChild(s.svgEl('text', { x: 320, y: 234, 'text-anchor': 'middle', fill: '#991b1b', 'font-size': 14, 'font-weight': 900 }, '營火正上方：熱空氣變輕直直上升 → 主力是「熱對流」！'));
      } else {
        svg.appendChild(s.svgEl('path', { d: 'M 372 150 Q 396 138 420 150 T 468 150', fill: 'none', stroke: '#e11d48', 'stroke-width': 4 }));
        svg.appendChild(s.svgEl('path', { d: 'M 268 150 Q 244 138 220 150 T 172 150', fill: 'none', stroke: '#e11d48', 'stroke-width': 4 }));
        svg.appendChild(s.svgEl('circle', { cx: 500, cy: 142, r: 22, fill: '#fed7aa', stroke: '#ea580c', 'stroke-width': 2.5 }));
        svg.appendChild(s.svgEl('text', { x: 500, y: 148, 'text-anchor': 'middle', fill: '#7c2d12', 'font-size': 13, 'font-weight': 900 }, '臉頰'));
        svg.appendChild(s.svgEl('path', { d: 'M 320 96 L 320 42', fill: 'none', stroke: '#94a3b8', 'stroke-width': 2.5, 'stroke-dasharray': '5 4' }));
        svg.appendChild(s.svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#64748b', 'font-size': 12, 'font-weight': 700 }, '（熱空氣往上飄）'));
        svg.appendChild(s.svgEl('rect', { x: 90, y: 214, width: 460, height: 30, rx: 10, fill: '#ffe4e6' }));
        svg.appendChild(s.svgEl('text', { x: 320, y: 234, 'text-anchor': 'middle', fill: '#9f1239', 'font-size': 14, 'font-weight': 900 }, '營火正側面：沒有熱風吹過來卻覺得暖熱 → 主力是「熱輻射」！'));
      }
    }

    p.createExperimentToggle(controlsEl, {
      label: '切換觀察位置',
      initial: 'side',
      options: [
        { label: '營火正上方（對流）', value: 'above' },
        { label: '營火正側面（輻射）', value: 'side' },
        { label: '太陽到地球（真空）', value: 'space' },
      ],
      onChange: draw,
    });
  }

  function renderCompareMatrix(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var grid = p.el('div', { className: 'exp-info-grid' });
    stageEl.appendChild(grid);

    var defs = [
      { id: 'conduction', title: '熱傳導', need: '固體最明顯（液／氣較弱）', dir: '從高溫處傳向低溫處', ex: '金屬鍋身煮菜、鐵湯匙變燙' },
      { id: 'convection', title: '熱對流', need: '液體與氣體（需能流動）', dir: '熱上升、冷下沉成循環', ex: '鍋底燒水、冷氣裝高處' },
      { id: 'radiation', title: '熱輻射', need: '完全不需要介質（可穿真空）', dir: '四面八方直線高速傳播', ex: '太陽光暖地球、營火側面暖意' },
    ];

    function draw(activeId) {
      p.clearEl(grid);
      for (var i = 0; i < defs.length; i += 1) {
        var d = defs[i];
        var active = d.id === activeId;
        var card = p.el('div', {
          className: 'exp-stat-card',
          style: active
            ? 'border: 2.5px solid #0284c7; background: #e0f2fe;'
            : 'opacity: 0.72;',
        });
        card.appendChild(p.el('div', { className: 'exp-stat-value' }, d.title));
        card.appendChild(p.el('div', { className: 'exp-stat-label', style: 'margin-top:6px;' }, '介質：' + d.need));
        card.appendChild(p.el('div', { className: 'exp-stat-label', style: 'margin-top:4px;' }, '方向：' + d.dir));
        card.appendChild(p.el('div', { className: 'exp-stat-label', style: 'margin-top:4px; color:#0f172a;' }, '實例：' + d.ex));
        grid.appendChild(card);
      }
    }

    p.createExperimentToggle(controlsEl, {
      label: '高亮比較熱傳播方式',
      initial: 'conduction',
      options: [
        { label: '熱傳導', value: 'conduction' },
        { label: '熱對流', value: 'convection' },
        { label: '熱輻射', value: 'radiation' },
      ],
      onChange: draw,
    });
  }

  function renderCheckpoint(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var tip = p.el('div', { className: 'exp-stat-card' });
    var tipText = p.el('div', { className: 'exp-stat-label' });
    ctx.setZhuyinText(tipText, 'cp-science-tip', '小秘訣：靠接觸傳熱選「傳導」、靠液氣循環流動選「對流」、不靠空氣直接照暖選「輻射」！');
    tip.appendChild(tipText);
    stageEl.appendChild(tip);

    p.createTapOrDragClassifier(controlsEl, {
      hintText: '請點選或拖曳下面 6 個生活情境，分類到正確的熱傳播方式：',
      completeText: '6 題全對！你已掌握傳導、對流與輻射，已解鎖 +10 XP！',
      setZhuyinText: ctx.setZhuyinText,
      categories: [
        { id: 'conduction', label: '熱傳導' },
        { id: 'convection', label: '熱對流' },
        { id: 'radiation', label: '熱輻射' },
      ],
      items: [
        {
          id: 'h1',
          text: '鐵湯匙插在熱湯裡，握柄也跟著發燙',
          categoryId: 'conduction',
          feedbackCorrect: '正確！熱沿著金屬固體一路傳導到握柄。',
          feedbackRetry: '鐵湯匙是固體金屬，熱量一格格沿著湯匙傳過來屬於哪一種？',
        },
        {
          id: 'h2',
          text: '在鍋底加熱冷水，整鍋水上下循環滾沸',
          categoryId: 'convection',
          feedbackCorrect: '正確！熱水上升、冷水下沉形成熱對流。',
          feedbackRetry: '水是液體，上下循環流動帶動整鍋加熱屬於哪一種？',
        },
        {
          id: 'h3',
          text: '太陽光穿越真空外太空把地球曬暖',
          categoryId: 'radiation',
          feedbackCorrect: '正確！真空沒有介質，只能靠熱輻射傳遞。',
          feedbackRetry: '太空中沒有空氣也沒有水，哪一種熱傳播不需要介質？',
        },
        {
          id: 'h4',
          text: '站在營火側面一公尺，臉頰很快就發熱',
          categoryId: 'radiation',
          feedbackCorrect: '正確！熱空氣往上飄，水平傳到臉頰的主力是熱輻射。',
          feedbackRetry: '熱空氣是往上飛的，能水平穿過涼空氣打在臉上的主力是哪一種？',
        },
        {
          id: 'h5',
          text: '冷氣機裝在天花板附近，讓整間教室變涼',
          categoryId: 'convection',
          feedbackCorrect: '正確！冷空氣較重往下沉、熱空氣上升，循環降溫就是熱對流。',
          feedbackRetry: '冷氣利用冷空氣下沉、熱空氣上升的循環讓全室變涼，這是哪一種？',
        },
        {
          id: 'h6',
          text: '炒菜鍋鍋身用金屬，握柄改用木頭防燙',
          categoryId: 'conduction',
          feedbackCorrect: '正確！利用金屬導熱快、木頭導熱慢的熱傳導差異。',
          feedbackRetry: '鍋身與握柄是在比較不同固體材質導熱的快慢喔！',
        },
      ],
      onAttempt: ctx.notifyCheckpointAttempt,
      onComplete: ctx.notifyCheckpointPassed,
    });
  }

  window.EduExplainerCore.mount({
    slug: 'g6-science-heat-transfer',
    badge: '六上自然 · 互動解說',
    title: '熱的傳播方式',
    steps: [
      {
        id: 'conduction',
        label: '熱傳導',
        title: '銅、鐵、玻璃導熱賽跑',
        caption: '點擊點火加熱，觀察熱量沿著三根棒子推進的速度與蠟珠掉落順序！',
        takeaway: '導熱快慢：銅 ＞ 鐵 ＞ 玻璃。鍋身要導熱快，握柄要選導熱慢的材料才不燙手。',
        render: renderConductionRace,
      },
      {
        id: 'convection',
        label: '熱對流',
        title: '試管冰塊大逆轉：加熱位置超關鍵！',
        caption: '切換「加熱試管底部」與「加熱試管頂部」，比較冰塊融化的結果。',
        takeaway: '熱水／熱空氣變輕上升、冷的下沉補位，形成熱對流；只有底部加熱才會全管循環！',
        render: renderConvectionTube,
      },
      {
        id: 'radiation',
        label: '熱輻射',
        title: '不需要任何介質，光速直線送暖',
        caption: '切換營火上方、營火側面與太陽真空情境，分辨熱對流與熱輻射的方向差異。',
        takeaway: '熱傳導與熱對流都需要物質幫忙；唯有熱輻射能穿越沒有空氣的太空真空！',
        render: renderRadiationScene,
      },
      {
        id: 'compare',
        label: '三機制總表',
        title: '一次比較傳導、對流、輻射',
        caption: '點選不同按鈕高亮對應特性，準備好挑戰下一拍的生活分類任務！',
        takeaway: '判斷關鍵：看固體接觸（傳導）、液氣循環（對流）還是不靠介質直線照射（輻射）。',
        render: renderCompareMatrix,
      },
    ],
    checkpoint: {
      id: 'cp-heat-transfer',
      label: '生活分類挑戰',
      title: '6 個生活實例分類大考驗',
      caption: '點選或拖曳卡片歸類到傳導、對流、輻射，全部答對解鎖 +10 XP！',
      render: renderCheckpoint,
    },
  });
})();
