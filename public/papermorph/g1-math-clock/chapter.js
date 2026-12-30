(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g1-math-clock',
    badge: '一上數學 · 繪本互動解說',
    title: '幾點鐘（整點與半點）',
    steps: [
      {
        id: 'hands',
        label: '長針和短針',
        title: '長針指十二是整點，短針指幾就是幾點！',
        caption: '時鐘上有兩根好朋友：又短又胖的是時針（短針），又長又細的是分針（長針）。',
        takeaway: '先看長針在十二還是六，再看短針指哪裡！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 225', role: 'img', 'aria-label': '互動時鐘' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整整點時間（點）',
            min: 1,
            max: 12,
            step: 1,
            initial: 8,
            format: function (h) { return h + ' 點鐘（整點）'; },
            onChange: function (hVal) {
              clearEl(svg);
              var h = Math.round(hVal);
              var cx = 220;
              var cy = 112;
              var r = 84;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 200, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('circle', { cx: cx, cy: cy, r: r, fill: '#fff', stroke: '#0284c7', 'stroke-width': 6 }));
              for (var i = 1; i <= 12; i += 1) {
                var a = (i * 30 - 90) * Math.PI / 180;
                svg.appendChild(svgEl('text', { x: cx + Math.cos(a) * 64, y: cy + Math.sin(a) * 64 + 5, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 14, 'font-weight': 900 }, String(i)));
              }
              var hA = (h * 30 - 90) * Math.PI / 180;
              svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx + Math.cos(hA) * 44, y2: cy + Math.sin(hA) * 44, stroke: '#0f172a', 'stroke-width': 7, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx, y2: cy - 66, stroke: '#e11d48', 'stroke-width': 4, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('circle', { cx: cx, cy: cy, r: 6, fill: '#f59e0b' }));
              svg.appendChild(svgEl('text', { x: 465, y: 102, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 30, 'font-weight': 900 }, h + ' 點鐘'));
              svg.appendChild(svgEl('text', { x: 465, y: 142, 'text-anchor': 'middle', fill: '#475569', 'font-size': 15, 'font-weight': 800 }, '長針指 12，短針指 ' + h));
            },
          });
        },
      },
      {
        id: 'half',
        label: '認識半點',
        title: '長針指到 6 就是「幾點半」喔！',
        caption: '半點時，短針會走在兩個數字的中間；記得要報「剛走過的那一個數字」！',
        takeaway: '短針在 3 和 4 中間、長針指 6 → 是 3 點半，不是 4 點半！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '整點與半點對照' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較整點和半點',
            initial: 'half',
            options: [
              { value: 'full', label: '3 點鐘（長針指 12）' },
              { value: 'half', label: '3 點半（長針指 6）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var isHalf = v === 'half';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: isHalf ? '#fffbeb' : '#e0f2fe', stroke: isHalf ? '#fbbf24' : '#38bdf8', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 78, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 24, 'font-weight': 900 },
                isHalf ? '3 點半：長針指 6，短針在 3 和 4 中間' : '3 點鐘：長針指 12，短針正指著 3'));
              svg.appendChild(svgEl('text', { x: 320, y: 126, 'text-anchor': 'middle', fill: '#334155', 'font-size': 16, 'font-weight': 800 },
                isHalf ? '短針剛走過 3，還沒走到 4，所以是 3 點半！' : '長針回到最上面的 12，就是整點囉。'));
            },
          });
        },
      },
      {
        id: 'day-order',
        label: '一天的順序',
        title: '早上、中午、下午、晚上的時間排隊',
        caption: '一天會從上午開始，經過中午和下午，最後來到晚上睡覺。',
        takeaway: '同樣是 8 點鐘，有早上上學的 8 點，也有晚上休息的 8 點！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '一天時間順序' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 70, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 22, 'font-weight': 900 }, '上午 → 中午 → 下午 → 晚上'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '說時間的時候加上「上午」或「晚上」，更清楚喔！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'clk-clf',
      label: '分類小挑戰',
      title: '把鐘面放進「整點」或「半點」籃子裡！',
      caption: '秘密就在長針指著誰喔！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 16, 'font-weight': 900 }, '長針指 12 → 整點 ｜ 長針指 6 → 半點'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'full', label: '整點（指 12）' },
            { id: 'half', label: '半點（指 6）' },
          ],
          items: [
            { id: 'ck1', text: '7 點鐘', categoryId: 'full', feedbackCorrect: '答對了！7 點鐘是整點。' },
            { id: 'ck2', text: '12 點鐘', categoryId: 'full', feedbackCorrect: '太棒了！長短針都在 12。' },
            { id: 'ck3', text: '4 點半', categoryId: 'half', feedbackCorrect: '沒錯！長針指在 6。' },
            { id: 'ck4', text: '9 點半', categoryId: 'half', feedbackCorrect: '全對！9 點半是半點。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
