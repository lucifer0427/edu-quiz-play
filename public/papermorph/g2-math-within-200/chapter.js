(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g2-math-within-200',
    badge: '二上數學 · 旗艦互動解說',
    title: '第1章 200 以內的數',
    steps: [
      {
        id: 'blocks',
        label: '百十個積木',
        title: '10 個十合起來就是 1 個百！',
        caption: '拉動滑桿，看看數字怎麼分成「百位」、「十位」和「個位」排排站。',
        takeaway: '中間的十位如果是沒有東西，一定要寫「0」占位喔！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '200 以內位值積木' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整數字（100～199）',
            min: 100,
            max: 199,
            step: 5,
            initial: 145,
            format: function (n) { return String(Math.round(n)); },
            presets: [
              { label: '105（中間有 0）', value: 105 },
              { label: '145', value: 145 },
              { label: '190', value: 190 },
            ],
            onChange: function (val) {
              clearEl(svg);
              var n = Math.round(val);
              var h = Math.floor(n / 100);
              var t = Math.floor((n % 100) / 10);
              var o = n % 10;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 22, 'font-weight': 900 },
                n + ' ＝ ' + h + ' 個百 ＋ ' + t + ' 個十 ＋ ' + o + ' 個一'));
              var cols = [
                { title: '百位', val: h, bg: '#38bdf8', x: 140 },
                { title: '十位', val: t, bg: '#fbbf24', x: 320 },
                { title: '個位', val: o, bg: '#34d399', x: 500 },
              ];
              for (var i = 0; i < cols.length; i += 1) {
                var c = cols[i];
                svg.appendChild(svgEl('rect', { x: c.x - 70, y: 62, width: 140, height: 112, rx: 14, fill: '#fff', stroke: c.bg, 'stroke-width': 3 }));
                svg.appendChild(svgEl('text', { x: c.x, y: 92, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 900 }, c.title));
                svg.appendChild(svgEl('text', { x: c.x, y: 148, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 42, 'font-weight': 900 }, String(c.val)));
              }
            },
          });
        },
      },
      {
        id: 'zero-trap',
        label: '補 0 提醒',
        title: '1 個百和 5 個一，是 15 還是 105？',
        caption: '沒有十的時候，十位必須寫上「0」占位，這樣才是三位數 105 喔！',
        takeaway: '105 讀作「一百零五」，絕對不能寫成 15！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '中間補 0 提醒' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較寫法',
            initial: 'ok',
            options: [
              { value: 'ok', label: '✅ 寫成 105（補 0 占位）' },
              { value: 'err', label: '❌ 寫成 15（漏掉十位）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var ok = v === 'ok';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: ok ? '#ecfdf5' : '#fff1f2', stroke: ok ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 92, 'text-anchor': 'middle', fill: ok ? '#065f46' : '#9f1239', 'font-size': 24, 'font-weight': 900 },
                ok ? '105：百位 1、十位 0、個位 5 ✓' : '15 只有十位和個位，少了一個百！'));
            },
          });
        },
      },
      {
        id: 'compare',
        label: '比大小',
        title: '比大小從最高位（百位）開始比！',
        caption: '三位數一定比二位數大！如果百位都是 1，就接著比十位誰比較大。',
        takeaway: '129 ＜ 131：百位都是 1，比十位 2 ＜ 3，不用看個位 9 和 1！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '三位數比大小' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 22, 'font-weight': 900 }, '先比百位 → 再比十位 → 最後比個位'),
            svgEl('text', { x: 320, y: 110, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '例：102（三位數） ＞ 99（二位數）'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'n200-clf',
      label: '位值分類',
      title: '把這些數字放進「十位是 0」或「十位不是 0」籃子！',
      caption: '仔細看三位數的中間那一位喔！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '百位｜十位｜個位，看看中間是不是 0？'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'z', label: '十位是 0' },
            { id: 'nz', label: '十位不是 0' },
          ],
          items: [
            { id: 'w1', text: '108', categoryId: 'z', feedbackCorrect: '對！讀作一百零八。' },
            { id: 'w2', text: '101', categoryId: 'z', feedbackCorrect: '答對！十位是 0。' },
            { id: 'w3', text: '180', categoryId: 'nz', feedbackCorrect: '沒錯！0 在個位，十位是 8。' },
            { id: 'w4', text: '150', categoryId: 'nz', feedbackCorrect: '全對！十位是 5，個位是 0。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
