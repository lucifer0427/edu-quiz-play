(function () {
  'use strict';

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  window.EduExplainerCore.mount({
    slug: 'g6-math-fraction-div',
    badge: '六上數學 · 旗艦互動解說',
    title: '第二單元 分數除法',
    steps: [
      {
        id: 'cut-visual',
        label: '包含除圖解',
        title: '4 公尺緞帶，每段剪 2/3 公尺可以剪幾段？',
        caption: '把每 1 公尺先平分成 3 等份，4 公尺共有 12 個 1/3，每 2 個綁成 1 段，剛好剪出 6 段。',
        takeaway: '除以 2/3 等於「先乘 3 份，再每 2 份算一組」，也就是乘以倒數 3/2。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '緞帶分段圖解' });
          stageEl.appendChild(svg);

          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整緞帶總長（公尺）',
            min: 2,
            max: 6,
            step: 2,
            initial: 4,
            format: function (v) { return v + ' 公尺 ÷ 2/3 公尺 ＝ ' + (v * 3 / 2) + ' 段'; },
            presets: [
              { label: '2 公尺', value: 2 },
              { label: '4 公尺', value: 4 },
              { label: '6 公尺', value: 6 },
            ],
            onChange: function (meters) {
              clearEl(svg);
              var m = Math.round(meters);
              var thirds = m * 3;
              var segs = thirds / 2;
              var x0 = 40;
              var barW = 560;
              var uw = barW / thirds;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 17, 'font-weight': 900 },
                m + ' ÷ 2/3 ＝ ' + m + ' × 3/2 ＝ ' + segs + ' 段'));
              for (var i = 0; i < thirds; i += 1) {
                var grp = Math.floor(i / 2);
                svg.appendChild(svgEl('rect', {
                  x: x0 + i * uw + 1,
                  y: 68,
                  width: Math.max(4, uw - 2),
                  height: 56,
                  rx: 6,
                  fill: grp % 2 === 0 ? '#38bdf8' : '#fbbf24',
                  stroke: '#ffffff',
                  'stroke-width': 1.5,
                }));
              }
              for (var k = 0; k < m; k += 1) {
                var gx = x0 + k * 3 * uw;
                svg.appendChild(svgEl('line', { x1: gx, y1: 60, x2: gx, y2: 132, stroke: '#0f172a', 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }));
                svg.appendChild(svgEl('text', { x: gx + 1.5 * uw, y: 152, 'text-anchor': 'middle', fill: '#334155', 'font-size': 13, 'font-weight': 800 }, (k + 1) + 'm'));
              }
              svg.appendChild(svgEl('text', { x: 320, y: 178, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 14, 'font-weight': 800 },
                '共 ' + thirds + ' 個 1/3，每 2 份一組（同色）→ 共 ' + segs + ' 段'));
            },
          });
        },
      },
      {
        id: 'reciprocal',
        label: '倒數翻轉',
        title: '被除數不動，除數翻轉變倒數',
        caption: '遇到分數除法時，只把「除號後面的分數」分子分母對調，千萬不要誤翻被除數。',
        takeaway: '記口訣：前不動、除變乘、後翻身（a/b 的倒數是 b/a）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 200', role: 'img', 'aria-label': '倒數翻轉動畫' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '切換轉換前後',
            initial: 'before',
            options: [
              { value: 'before', label: '原本算式：5/6 ÷ 2/3' },
              { value: 'after', label: '變倒數：5/6 × 3/2' },
              { value: 'result', label: '約分結果：5/4' },
            ],
            onChange: function (mode) {
              clearEl(svg);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 176, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 70, y: 58, width: 110, height: 84, rx: 14, fill: '#e0f2fe', stroke: '#0284c7', 'stroke-width': 3 }));
              svg.appendChild(svgEl('text', { x: 125, y: 108, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 28, 'font-weight': 900 }, '5/6'));
              svg.appendChild(svgEl('text', { x: 125, y: 162, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 13, 'font-weight': 800 }, '被除數不動'));

              svg.appendChild(svgEl('text', { x: 220, y: 110, 'text-anchor': 'middle', fill: mode === 'before' ? '#e11d48' : '#059669', 'font-size': 36, 'font-weight': 900 }, mode === 'before' ? '÷' : '×'));

              svg.appendChild(svgEl('rect', { x: 260, y: 58, width: 110, height: 84, rx: 14, fill: mode === 'before' ? '#ffe4e6' : '#fef3c7', stroke: mode === 'before' ? '#e11d48' : '#d97706', 'stroke-width': 3 }));
              svg.appendChild(svgEl('text', { x: 315, y: 108, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 28, 'font-weight': 900 }, mode === 'before' ? '2/3' : '3/2'));
              svg.appendChild(svgEl('text', { x: 315, y: 162, 'text-anchor': 'middle', fill: mode === 'before' ? '#9f1239' : '#92400e', 'font-size': 13, 'font-weight': 800 }, mode === 'before' ? '準備翻轉' : '已變倒數'));

              svg.appendChild(svgEl('text', { x: 412, y: 110, 'text-anchor': 'middle', fill: '#475569', 'font-size': 32, 'font-weight': 900 }, '＝'));
              svg.appendChild(svgEl('rect', { x: 452, y: 58, width: 130, height: 84, rx: 14, fill: mode === 'result' ? '#d1fae5' : '#ffffff', stroke: mode === 'result' ? '#059669' : '#cbd5e1', 'stroke-width': 3 }));
              svg.appendChild(svgEl('text', { x: 517, y: 108, 'text-anchor': 'middle', fill: mode === 'result' ? '#065f46' : '#64748b', 'font-size': 26, 'font-weight': 900 }, mode === 'result' ? '5/4' : '?'));
              if (mode === 'result') {
                svg.appendChild(svgEl('text', { x: 517, y: 162, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 13, 'font-weight': 800 }, '約掉公因數 3 → 1又1/4'));
              }
            },
          });
        },
      },
      {
        id: 'mixed-num',
        label: '帶分數陷阱',
        title: '計算 2又1/2 ÷ 5/6 的標準步驟',
        caption: '帶分數不能只除分數部分！一定要先化成假分數 5/2，再乘以倒數 6/5 並約分。',
        takeaway: '2又1/2 ÷ 5/6 ＝ 5/2 × 6/5 ＝ 3（先變假分數最安全）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '帶分數除以分數步驟' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較步驟與陷阱',
            initial: 'step1',
            options: [
              { value: 'step1', label: '① 化假分數' },
              { value: 'step2', label: '② 變倒數約分' },
              { value: 'trap', label: '⚠️ 常見錯誤' },
            ],
            onChange: function (v) {
              clearEl(svg);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: v === 'trap' ? '#fff1f2' : '#f0f9ff', stroke: v === 'trap' ? '#fda4af' : '#7dd3fc', 'stroke-width': 2 }));
              var headline = v === 'step1'
                ? '2又1/2 ＝ (2 × 2 + 1) / 2 ＝ 5/2'
                : v === 'step2'
                  ? '5/2 × 6/5 ＝ 30/10 ＝ 3'
                  : '錯誤示範：直接翻轉成 2/5 × 5/6';
              var sub = v === 'step1'
                ? '先將整數 2 換成 4/2，再加上 1/2，才是完整被除數 5/2。'
                : v === 'step2'
                  ? '分子 5 與分母 5 約成 1，6 與 2 約成 3，答案是整數 3！'
                  : '提醒：被除數不可翻轉，否則商會變成倒數，完全算錯！';
              svg.appendChild(svgEl('text', { x: 320, y: 84, 'text-anchor': 'middle', fill: v === 'trap' ? '#9f1239' : '#0c4a6e', 'font-size': 24, 'font-weight': 900 }, headline));
              svg.appendChild(svgEl('text', { x: 320, y: 128, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 }, sub));
            },
          });
        },
      },
      {
        id: 'compare-size',
        label: '比大小規律',
        title: '免計算！看除數就知道商變大還是變小',
        caption: '正數除以「小於 1 的真分數」，商反而會比原本的被除數更大。',
        takeaway: '除數 ＜ 1 → 商 ＞ 被除數；除數 ＝ 1 → 相等；除數 ＞ 1 → 商 ＜ 被除數。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '商與被除數大小比較' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '選擇除數大小',
            initial: 'lt1',
            options: [
              { value: 'lt1', label: '除數 ＜ 1（÷ 1/2）' },
              { value: 'eq1', label: '除數 ＝ 1（÷ 1）' },
              { value: 'gt1', label: '除數 ＞ 1（÷ 2）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var base = 6;
              var quotient = v === 'lt1' ? 12 : v === 'eq1' ? 6 : 3;
              var g = gcd(quotient, 1);
              var msg = v === 'lt1' ? '6 ÷ 1/2 ＝ 12（商 ＞ 被除數！）' : v === 'eq1' ? '6 ÷ 1 ＝ 6（商 ＝ 被除數）' : '6 ÷ 2 ＝ 3（商 ＜ 被除數）';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 }, msg));
              svg.appendChild(svgEl('text', { x: 56, y: 92, fill: '#334155', 'font-size': 14, 'font-weight': 800 }, '被除數 ' + base));
              svg.appendChild(svgEl('rect', { x: 160, y: 72, width: base * 32, height: 32, rx: 8, fill: '#94a3b8' }));
              svg.appendChild(svgEl('text', { x: 56, y: 148, fill: '#0369a1', 'font-size': 14, 'font-weight': 900 }, '計算商 ' + (quotient / g)));
              svg.appendChild(svgEl('rect', { x: 160, y: 128, width: quotient * 32, height: 32, rx: 8, fill: v === 'lt1' ? '#059669' : v === 'eq1' ? '#0284c7' : '#f59e0b' }));
            },
          });
        },
      },
    ],
    checkpoint: {
      id: 'clf-check',
      label: '分類挑戰',
      title: '判斷每個算式的「商」和被除數 6 相比誰大？',
      caption: '不用算出答案，直接觀察除數比 1 大、等於 1 還是小於 1，放進正確籃子。',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 96', role: 'img', 'aria-label': '商大小提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 76, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 54, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 17, 'font-weight': 900 }, '看除數秒判斷：＜1 商變大 ｜ ＝1 不變 ｜ ＞1 商變小'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'gt', label: '商 ＞ 6（除數＜1）' },
            { id: 'eq', label: '商 ＝ 6（除數＝1）' },
            { id: 'lt', label: '商 ＜ 6（除數＞1）' },
          ],
          items: [
            { id: 'f1', text: '6 ÷ 2/3', categoryId: 'gt', feedbackCorrect: '對！2/3 小於 1，商會大於 6。' },
            { id: 'f2', text: '6 ÷ 4/5', categoryId: 'gt', feedbackCorrect: '沒錯！除以真分數商變大。' },
            { id: 'f3', text: '6 ÷ 3/3', categoryId: 'eq', feedbackCorrect: '答對！3/3 ＝ 1，商不變。' },
            { id: 'f4', text: '6 ÷ 5/4', categoryId: 'lt', feedbackCorrect: '對！5/4 大於 1，商會變小。' },
            { id: 'f5', text: '6 ÷ 1又1/2', categoryId: 'lt', feedbackCorrect: '正確！帶分數大於 1。' },
            { id: 'f6', text: '6 ÷ 1', categoryId: 'eq', feedbackCorrect: '全對！除以 1 維持原數。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
