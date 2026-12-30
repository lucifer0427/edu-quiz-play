(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g6-math-speed',
    badge: '六上數學 · 旗艦互動解說',
    title: '第八單元 認識速率',
    steps: [
      {
        id: 'triangle',
        label: '距離速率時間',
        title: '調整速率與時間，看車子前進多少距離',
        caption: '距離 ＝ 速率 × 時間。固定時間時，速率越快跑越遠。',
        takeaway: '遮住想求的那一格：求距離用乘，求速率或時間用除。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '距離與速率時間圖' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整行駛時間（小時，時速 60 公里）',
            min: 1,
            max: 5,
            step: 1,
            initial: 3,
            format: function (t) { return t + ' 小時 → 距離 ' + (t * 60) + ' 公里'; },
            presets: [
              { label: '1 小時', value: 1 },
              { label: '3 小時', value: 3 },
              { label: '5 小時', value: 5 },
            ],
            onChange: function (t) {
              clearEl(svg);
              var dist = Math.round(t) * 60;
              var ratio = dist / 300;
              var carX = 60 + ratio * 480;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 },
                '60 公里/時 × ' + Math.round(t) + ' 小時 ＝ ' + dist + ' 公里'));
              svg.appendChild(svgEl('line', { x1: 60, y1: 126, x2: 580, y2: 126, stroke: '#94a3b8', 'stroke-width': 8, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('line', { x1: 60, y1: 126, x2: carX, y2: 126, stroke: '#0284c7', 'stroke-width': 8, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('rect', { x: carX - 24, y: 92, width: 48, height: 28, rx: 8, fill: '#f59e0b', stroke: '#92400e', 'stroke-width': 2 }));
              svg.appendChild(svgEl('circle', { cx: carX - 14, cy: 122, r: 6, fill: '#0f172a' }));
              svg.appendChild(svgEl('circle', { cx: carX + 14, cy: 122, r: 6, fill: '#0f172a' }));
              for (var k = 0; k <= 5; k += 1) {
                var tx = 60 + (k / 5) * 480;
                svg.appendChild(svgEl('text', { x: tx, y: 160, 'text-anchor': 'middle', fill: '#475569', 'font-size': 13, 'font-weight': 800 }, (k * 60) + 'km'));
              }
            },
          });
        },
      },
      {
        id: 'unit-convert',
        label: '大單位換小單位',
        title: '時速 36 公里/時 等於秒速幾公尺/秒？',
        caption: '先換距離：36 公里 ＝ 36,000 公尺；再換時間：1 小時 ＝ 3,600 秒；最後相除得到 10 公尺/秒！',
        takeaway: '公里/時 換 公尺/秒：記住 ÷ 3.6（36,000 ÷ 3,600 ＝ 10）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '速率單位換算' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '切換換算步驟',
            initial: 'kmh',
            options: [
              { value: 'kmh', label: '① 原始：36 公里/時' },
              { value: 'mh', label: '② 換公尺：36,000 公尺/時' },
              { value: 'ms', label: '③ 換秒：10 公尺/秒' },
            ],
            onChange: function (v) {
              clearEl(svg);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
              var big = v === 'kmh' ? '36 公里 ÷ 1 小時' : v === 'mh' ? '36,000 公尺 ÷ 3,600 秒' : '10 公尺 / 秒';
              var note = v === 'kmh' ? '距離單位是公里，時間單位是小時' : v === 'mh' ? '1 公里 = 1,000 公尺，1 小時 = 60 × 60 = 3,600 秒' : '36,000 ÷ 3,600 ＝ 10（千萬不可只除以 60！）';
              svg.appendChild(svgEl('text', { x: 320, y: 92, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 28, 'font-weight': 900 }, big));
              svg.appendChild(svgEl('text', { x: 320, y: 142, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 15, 'font-weight': 800 }, note));
            },
          });
        },
      },
      {
        id: 'avg-speed',
        label: '平均速率陷阱',
        title: '去程 60、回程 30，平均速率是 45 嗎？',
        caption: '錯！平均速率必須用「總距離 ÷ 總時間」，因為慢的那一趟花更多時間！',
        takeaway: '設單趟 60 公里：總距 120 ÷ 總時 (1+2=3 小時) ＝ 40 公里/時。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '平均速率計算比較' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較兩種算法',
            initial: 'correct',
            options: [
              { value: 'correct', label: '✅ 正確：總距離 ÷ 總時間' },
              { value: 'wrong', label: '❌ 錯誤：兩個速率直接平均' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var ok = v === 'correct';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: ok ? '#ecfdf5' : '#fff1f2', stroke: ok ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 74, 'text-anchor': 'middle', fill: ok ? '#065f46' : '#9f1239', 'font-size': 22, 'font-weight': 900 },
                ok ? '(60 + 60) ÷ (1 + 2) ＝ 40 公里/時' : '(60 + 30) ÷ 2 ＝ 45 公里/時（錯！）'));
              svg.appendChild(svgEl('text', { x: 320, y: 122, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 },
                ok ? '去程 1 小時＋回程 2 小時＝共 3 小時，回程較慢佔了更多時間。' : '不能直接把速率相加除以 2，因為兩趟花的時間不同。'));
            },
          });
        },
      },
      {
        id: 'echo',
        label: '回音與火車過橋',
        title: '對山壁大喊聽到回音，聲音走了幾趟？',
        caption: '聲音從你傳到山壁，再反彈回到耳朵，來回走了「單趟距離 × 2」。',
        takeaway: '山壁距離 ＝ 聲音速率 × 回音時間 ÷ 2。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '回音來回距離圖' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整聽到回音秒數（音速以 340 m/s 計）',
            min: 2,
            max: 6,
            step: 2,
            initial: 4,
            format: function (sec) { return sec + ' 秒 → 山壁距離 ' + (340 * sec / 2) + ' 公尺'; },
            onChange: function (sec) {
              clearEl(svg);
              var s = Math.round(sec);
              var oneWay = 340 * s / 2;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('circle', { cx: 100, cy: 112, r: 22, fill: '#0284c7' }));
              svg.appendChild(svgEl('text', { x: 100, y: 118, 'text-anchor': 'middle', fill: '#fff', 'font-size': 14, 'font-weight': 900 }, '我'));
              svg.appendChild(svgEl('polygon', { points: '520,148 560,54 600,148', fill: '#64748b' }));
              svg.appendChild(svgEl('line', { x1: 130, y1: 96, x2: 516, y2: 96, stroke: '#f59e0b', 'stroke-width': 4 }));
              svg.appendChild(svgEl('line', { x1: 516, y1: 122, x2: 130, y2: 122, stroke: '#059669', 'stroke-width': 4, 'stroke-dasharray': '8 5' }));
              svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 17, 'font-weight': 900 },
                '來回總長 ' + (340 * s) + 'm ÷ 2 ＝ 單趟山壁 ' + oneWay + ' 公尺'));
            },
          });
        },
      },
    ],
    checkpoint: {
      id: 'speed-clf',
      label: '公式配對',
      title: '把每個題目情境放進正確的解題公式籃！',
      caption: '先確認題目要求的是「距離」、「速率」還是「時間」。',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 86', role: 'img', 'aria-label': '公式提醒' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 66, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 49, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '距離 ＝ 速率 × 時間 ｜ 速率 ＝ 距離 ÷ 時間 ｜ 時間 ＝ 距離 ÷ 速率'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'dist', label: '求距離（×）' },
            { id: 'speed', label: '求速率（÷ 時間）' },
            { id: 'time', label: '求時間（÷ 速率）' },
          ],
          items: [
            { id: 's1', text: '時速 120 公里開 3 小時，跑多遠？', categoryId: 'dist', feedbackCorrect: '對！速率 × 時間 ＝ 360 公里。' },
            { id: 's2', text: '秒速 5 公尺跑 20 秒，跑多遠？', categoryId: 'dist', feedbackCorrect: '答對！5 × 20 ＝ 100 公尺。' },
            { id: 's3', text: '100 公尺跑 20 秒，秒速是多少？', categoryId: 'speed', feedbackCorrect: '對！距離 ÷ 時間 ＝ 5 公尺/秒。' },
            { id: 's4', text: '來回 120 公里共花 3 小時，平均速率？', categoryId: 'speed', feedbackCorrect: '對！總距離 ÷ 總時間 ＝ 40 公里/時。' },
            { id: 's5', text: '300 公里以時速 60 公里開，需幾小時？', categoryId: 'time', feedbackCorrect: '正確！300 ÷ 60 ＝ 5 小時。' },
            { id: 's6', text: '800 公尺以分速 80 公尺走，需幾分鐘？', categoryId: 'time', feedbackCorrect: '全對！800 ÷ 80 ＝ 10 分鐘。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
