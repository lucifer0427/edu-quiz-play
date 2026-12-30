(function () {
  'use strict';

  function renderPowerAndScrape(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 260', role: 'img', 'aria-label': '電磁鐵去漆通電與斷電演示' });
    stageEl.appendChild(svg);

    function draw(mode) {
      s.clearEl(svg);
      var isOn = mode === 'on';
      var isUnscraped = mode === 'unscraped';

      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 244, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      var title = isOn
        ? '磨除漆皮 ＋ 通電：電流順暢通過，瞬間吸起迴紋針！'
        : isUnscraped
          ? '忘記磨除絕緣漆：電流過不去（斷路），完全沒有磁力！'
          : '斷開電源：沒有電流，磁力立刻消失，迴紋針全部掉落！';
      svg.appendChild(s.svgEl('text', { x: 320, y: 36, 'text-anchor': 'middle', fill: isOn ? '#047857' : '#be123c', 'font-size': 15, 'font-weight': 900 }, title));

      // Battery on left
      svg.appendChild(s.svgEl('rect', { x: 64, y: 98, width: 88, height: 48, rx: 8, fill: '#fef08a', stroke: '#ca8a04', 'stroke-width': 2.5 }));
      svg.appendChild(s.svgEl('rect', { x: 152, y: 112, width: 10, height: 20, rx: 3, fill: '#ca8a04' }));
      svg.appendChild(s.svgEl('text', { x: 108, y: 127, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 14, 'font-weight': 900 }, '− 電池 +'));

      // Wires
      svg.appendChild(s.svgEl('path', {
        d: isOn ? 'M 162 122 L 260 122' : 'M 162 122 L 210 122 M 228 122 L 260 122',
        fill: 'none',
        stroke: isOn ? '#dc2626' : '#94a3b8',
        'stroke-width': 4,
      }));
      svg.appendChild(s.svgEl('path', {
        d: 'M 64 122 L 42 122 L 42 186 L 260 186 L 260 156',
        fill: 'none',
        stroke: isOn ? '#0284c7' : '#94a3b8',
        'stroke-width': 4,
      }));

      // Enamel tip status badge
      svg.appendChild(s.svgEl('rect', { x: 184, y: 76, width: 92, height: 26, rx: 8, fill: isUnscraped ? '#ffe4e6' : isOn ? '#d1fae5' : '#e2e8f0' }));
      svg.appendChild(s.svgEl('text', { x: 230, y: 94, 'text-anchor': 'middle', fill: isUnscraped ? '#be123c' : isOn ? '#065f46' : '#475569', 'font-size': 12, 'font-weight': 900 }, isUnscraped ? '漆皮阻擋' : isOn ? '接通導電' : '開關斷電'));

      // Coil & Iron core
      svg.appendChild(s.svgEl('rect', { x: 260, y: 112, width: 176, height: 34, rx: 8, fill: '#94a3b8', stroke: '#334155', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 348, y: 134, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 13, 'font-weight': 900 }, '軟鐵棒'));
      for (var c = 0; c < 6; c += 1) {
        svg.appendChild(s.svgEl('rect', { x: 274 + c * 26, y: 104, width: 10, height: 50, rx: 5, fill: isOn ? '#ea580c' : '#b45309', stroke: '#7c2d12', 'stroke-width': 1.5 }));
      }

      // Field glow when ON
      if (isOn) {
        svg.appendChild(s.svgEl('circle', { cx: 454, cy: 129, r: 28, fill: '#bae6fd', opacity: 0.45 }));
      }

      // Paperclips
      var clipY = isOn ? 124 : 196;
      for (var k = 0; k < 4; k += 1) {
        svg.appendChild(s.svgEl('rect', {
          x: 452 + k * 24,
          y: clipY + (isOn ? k * 2 : 0),
          width: 18,
          height: 10,
          rx: 5,
          fill: 'none',
          stroke: '#334155',
          'stroke-width': 2.5,
        }));
      }
      svg.appendChild(s.svgEl('text', { x: 496, y: isOn ? 174 : 228, 'text-anchor': 'middle', fill: isOn ? '#0369a1' : '#64748b', 'font-size': 13, 'font-weight': 900 }, isOn ? '磁力吸起迴紋針！' : '迴紋針掉在桌上'));
    }

    p.createExperimentToggle(controlsEl, {
      label: '切換電磁鐵接線狀態',
      initial: 'unscraped',
      options: [
        { label: '未磨漆皮（失敗）', value: 'unscraped' },
        { label: '磨漆通電（有磁力）', value: 'on' },
        { label: '切斷電源（無磁力）', value: 'off' },
      ],
      onChange: draw,
    });
  }

  function renderPoleFlip(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 250', role: 'img', 'aria-label': '電磁鐵磁極反轉與指北針偏轉實驗' });
    stageEl.appendChild(svg);

    var cases = {
      base: { bat: '左 − 右 +', wind: '正面由上往下繞', leftPole: 'S', rightPole: 'N', tip: '基準組：右端為 N 極、左端為 S 極。' },
      bat: { bat: '左 + 右 −（對調）', wind: '正面由上往下繞', leftPole: 'N', rightPole: 'S', tip: '只對調電池正負極 → 電流反向 → N/S 磁極互換！' },
      wind: { bat: '左 − 右 +', wind: '正面由下往上繞（反向）', leftPole: 'N', rightPole: 'S', tip: '只改變線圈繞向 → N/S 磁極也會互換！' },
      both: { bat: '左 + 右 −（對調）', wind: '正面由下往上繞（反向）', leftPole: 'S', rightPole: 'N', tip: '電池與繞向「兩項同時改」→ 負負得正，磁極維持不變！' },
    };

    function draw(mode) {
      var c = cases[mode];
      s.clearEl(svg);
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 234, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 36, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, c.tip));

      // Electromagnet core with N/S poles
      svg.appendChild(s.svgEl('rect', { x: 140, y: 92, width: 120, height: 58, rx: 10, fill: c.leftPole === 'N' ? '#ef4444' : '#0284c7' }));
      svg.appendChild(s.svgEl('rect', { x: 260, y: 92, width: 120, height: 58, rx: 10, fill: c.rightPole === 'N' ? '#ef4444' : '#0284c7' }));
      svg.appendChild(s.svgEl('text', { x: 200, y: 129, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 26, 'font-weight': 900 }, c.leftPole));
      svg.appendChild(s.svgEl('text', { x: 320, y: 129, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 26, 'font-weight': 900 }, c.rightPole));

      // Compass on right reacting to rightPole (heteropole attracts)
      var compassPointsLeft = c.rightPole === 'N' ? 'S' : 'N';
      svg.appendChild(s.svgEl('circle', { cx: 486, cy: 121, r: 44, fill: '#ffffff', stroke: '#334155', 'stroke-width': 3 }));
      svg.appendChild(s.svgEl('polygon', { points: '454,121 486,111 486,131', fill: compassPointsLeft === 'N' ? '#ef4444' : '#0284c7' }));
      svg.appendChild(s.svgEl('polygon', { points: '518,121 486,111 486,131', fill: compassPointsLeft === 'N' ? '#0284c7' : '#ef4444' }));
      svg.appendChild(s.svgEl('text', { x: 486, y: 184, 'text-anchor': 'middle', fill: '#334155', 'font-size': 12, 'font-weight': 900 }, '異極相吸：' + compassPointsLeft + ' 極被吸向左'));

      svg.appendChild(s.svgEl('rect', { x: 40, y: 196, width: 560, height: 32, rx: 10, fill: '#e0f2fe' }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 217, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 13, 'font-weight': 800 }, '電池：' + c.bat + '　｜　繞向：' + c.wind));
    }

    p.createExperimentToggle(controlsEl, {
      label: '測試改變哪一項條件',
      initial: 'base',
      options: [
        { label: '原接法', value: 'base' },
        { label: '只改電池正負極', value: 'bat' },
        { label: '只改線圈繞向', value: 'wind' },
        { label: '兩項同時都改', value: 'both' },
      ],
      onChange: draw,
    });
  }

  function renderStrengthLab(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 230', role: 'img', 'aria-label': '電磁鐵磁力強弱實驗室' });
    stageEl.appendChild(svg);

    var turns = 40;
    var setup = '1b-iron';

    function calcClips() {
      if (setup === '2b-alu') return 1;
      var mult = setup === '2b-iron' ? 2 : 1;
      return Math.floor((turns / 20) * 3 * mult);
    }

    function draw() {
      var clips = calcClips();
      var setupLabel = setup === '1b-iron'
        ? '1 顆電池 ＋ 軟鐵棒'
        : setup === '2b-iron'
          ? '2 顆串聯 ＋ 軟鐵棒'
          : '2 顆串聯 ＋ 鋁棒（無增強效果）';

      s.clearEl(svg);
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 214, rx: 16, fill: '#fffdf5', stroke: '#fde68a', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 36, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, setupLabel + '｜線圈 ' + turns + ' 圈'));

      // Vertical bar meter for paperclips lifted
      var barMaxW = 420;
      var barW = Math.min(barMaxW, (clips / 24) * barMaxW);
      svg.appendChild(s.svgEl('rect', { x: 56, y: 66, width: barMaxW, height: 44, rx: 10, fill: '#e2e8f0' }));
      svg.appendChild(s.svgEl('rect', { x: 56, y: 66, width: Math.max(16, barW), height: 44, rx: 10, fill: setup === '2b-alu' ? '#94a3b8' : '#f59e0b' }));
      svg.appendChild(s.svgEl('text', { x: 492, y: 95, fill: '#0f172a', 'font-size': 18, 'font-weight': 900 }, '吸起 ' + clips + ' 根'));

      // Draw clip icons
      var showCount = Math.min(clips, 20);
      for (var i = 0; i < showCount; i += 1) {
        var row = Math.floor(i / 10);
        var col = i % 10;
        svg.appendChild(s.svgEl('rect', {
          x: 68 + col * 48,
          y: 132 + row * 24,
          width: 28,
          height: 12,
          rx: 6,
          fill: 'none',
          stroke: '#0284c7',
          'stroke-width': 2.5,
        }));
      }
      if (setup === '2b-alu') {
        svg.appendChild(s.svgEl('text', { x: 320, y: 196, 'text-anchor': 'middle', fill: '#be123c', 'font-size': 13, 'font-weight': 900 }, '注意：鋁棒、銅棒、木筷和塑膠吸管都不能被磁化增強磁力！'));
      } else {
        svg.appendChild(s.svgEl('text', { x: 320, y: 196, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 13, 'font-weight': 800 }, '（示意比較）線圈越多、串聯電池越多，且放入軟鐵棒，磁力就越強！'));
      }
    }

    p.createSliderLab(controlsEl, {
      label: '調整線圈圈數',
      min: 20,
      max: 80,
      step: 20,
      initial: 40,
      format: function (v) { return v + ' 圈'; },
      presets: [
        { label: '20 圈', value: 20 },
        { label: '40 圈', value: 40 },
        { label: '60 圈', value: 60 },
        { label: '80 圈', value: 80 },
      ],
      onChange: function (v) {
        turns = v;
        draw();
      },
    });

    p.createExperimentToggle(controlsEl, {
      label: '切換電池數與棒芯材質',
      initial: '1b-iron',
      options: [
        { label: '1 顆電池＋軟鐵棒', value: '1b-iron' },
        { label: '2 顆串聯＋軟鐵棒', value: '2b-iron' },
        { label: '2 顆串聯＋鋁棒', value: '2b-alu' },
      ],
      onChange: function (val) {
        setup = val;
        draw();
      },
    });
  }

  function renderMagnetCompare(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var grid = p.el('div', { className: 'exp-info-grid' });
    stageEl.appendChild(grid);

    var cards = [
      { id: 'both', title: '兩者共同特徵', lines: ['• 都有 N 極與 S 極', '• 同極相斥、異極相吸', '• 都能吸引鐵、鈷、鎳'] },
      { id: 'electro', title: '只有電磁鐵能做到', lines: ['• 通電才有磁力、斷電就消失', '• 磁極可以隨時反轉', '• 磁力強弱可以自由調整'] },
    ];

    function draw(activeId) {
      p.clearEl(grid);
      for (var i = 0; i < cards.length; i += 1) {
        var c = cards[i];
        var box = p.el('div', {
          className: 'exp-stat-card',
          style: c.id === activeId ? 'border: 2.5px solid #0284c7; background: #e0f2fe;' : 'opacity: 0.78;',
        });
        box.appendChild(p.el('div', { className: 'exp-stat-value' }, c.title));
        for (var j = 0; j < c.lines.length; j += 1) {
          box.appendChild(p.el('div', { className: 'exp-stat-label', style: 'margin-top:6px; color:#0f172a;' }, c.lines[j]));
        }
        grid.appendChild(box);
      }
    }

    p.createExperimentToggle(controlsEl, {
      label: '切換比較重點',
      initial: 'electro',
      options: [
        { label: '電磁鐵獨有超能力', value: 'electro' },
        { label: '永久磁鐵與電磁鐵共通點', value: 'both' },
      ],
      onChange: draw,
    });
  }

  function renderCheckpoint(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var tip = p.el('div', { className: 'exp-stat-card' });
    var tipText = p.el('div', { className: 'exp-stat-label' });
    ctx.setZhuyinText(tipText, 'cp-em-tip', '提示：想一想「增加電流或圈數」「只改一個方向」「斷路或非鐵芯」各會發生什麼事？');
    tip.appendChild(tipText);
    stageEl.appendChild(tip);

    p.createTapOrDragClassifier(controlsEl, {
      hintText: '請點選或拖曳下面 6 個電磁鐵操作情境，分類到正確的結果：',
      completeText: '6 題全對！你已是電磁鐵控制大師，已解鎖 +10 XP！',
      setZhuyinText: ctx.setZhuyinText,
      categories: [
        { id: 'stronger', label: '磁力變強' },
        { id: 'flip-pole', label: 'N/S 磁極互換' },
        { id: 'no-magnet', label: '沒有磁力或幾乎無效' },
      ],
      items: [
        {
          id: 'e1',
          text: '線圈從 30 圈增加到 60 圈',
          categoryId: 'stronger',
          feedbackCorrect: '答對了！同向線圈越多，磁力越強。',
          feedbackRetry: '增加線圈圈數會讓吸起的迴紋針變多還是互換磁極呢？',
        },
        {
          id: 'e2',
          text: '1 顆電池改為 2 顆同向串聯',
          categoryId: 'stronger',
          feedbackCorrect: '答對了！串聯越多電池，電流越強、磁力也越強。',
          feedbackRetry: '同方向串聯更多電池是改變強弱還是方向呢？',
        },
        {
          id: 'e3',
          text: '只對調電池的正負極方向',
          categoryId: 'flip-pole',
          feedbackCorrect: '答對了！電流方向反轉，N/S 磁極跟著互換。',
          feedbackRetry: '電流改方向但沒增減電池，磁極會怎麼變？',
        },
        {
          id: 'e4',
          text: '只改變漆包線的纏繞方向',
          categoryId: 'flip-pole',
          feedbackCorrect: '答對了！只改線圈繞向，N/S 磁極也會互換。',
          feedbackRetry: '只改變一項方向條件（繞向），磁極會怎麼改變？',
        },
        {
          id: 'e5',
          text: '漆包線兩端忘記磨除絕緣漆',
          categoryId: 'no-magnet',
          feedbackCorrect: '答對了！絕緣漆阻斷電流，形成斷路就不會產生磁力。',
          feedbackRetry: '絕緣漆不能導電喔，這樣電路有通嗎？',
        },
        {
          id: 'e6',
          text: '軟鐵棒換成鋁棒或塑膠吸管',
          categoryId: 'no-magnet',
          feedbackCorrect: '答對了！只有鐵製品（如軟鐵棒）能被磁化並大幅增強磁力。',
          feedbackRetry: '鋁棒和塑膠吸管能被磁鐵吸住嗎？',
        },
      ],
      onAttempt: ctx.notifyCheckpointAttempt,
      onComplete: ctx.notifyCheckpointPassed,
    });
  }

  window.EduExplainerCore.mount({
    slug: 'g6-science-electromagnet',
    badge: '六上自然 · 互動解說',
    title: '神奇的電磁鐵',
    steps: [
      {
        id: 'power-and-scrape',
        label: '通電有磁力',
        title: '為什麼漆包線兩端一定要磨漆？',
        caption: '切換三種接線狀態，觀察沒有磨除絕緣漆與斷電時的變化。',
        takeaway: '電磁鐵兩端必須磨除絕緣漆才能通電；通電就有磁力，斷電立刻消失。',
        render: renderPowerAndScrape,
      },
      {
        id: 'pole-flip',
        label: '磁極反轉',
        title: '怎麼讓電磁鐵的 N/S 極交換？',
        caption: '依序點選 4 種改變組合，觀察旁邊指北針的偏轉方向！',
        takeaway: '只改「電池正負極」或只改「線圈繞向」會互換磁極；兩項同時改則不變！',
        render: renderPoleFlip,
      },
      {
        id: 'strength-lab',
        label: '磁力強弱',
        title: '哪些方法能吸起更多迴紋針？',
        caption: '拉動線圈圈數滑桿並切換電池與棒芯材質，比較吸起數量。',
        takeaway: '增加線圈圈數、串聯電池、塞入軟鐵棒都能增強磁力；鋁棒與木筷無效。',
        render: renderStrengthLab,
      },
      {
        id: 'magnet-compare',
        label: '磁鐵比一比',
        title: '電磁鐵 vs. 永久磁鐵',
        caption: '點選比較兩種磁鐵的共同點與電磁鐵獨有的三個超能力。',
        takeaway: '兩者都有 N/S 極且能吸鐵鈷鎳；只有電磁鐵能開關、反轉磁極並調整強弱。',
        render: renderMagnetCompare,
      },
    ],
    checkpoint: {
      id: 'cp-electromagnet',
      label: '實驗控制挑戰',
      title: '6 個電磁鐵變因操作分類',
      caption: '全對就能解鎖 +10 XP，立刻進入實戰測驗！',
      render: renderCheckpoint,
    },
  });
})();
