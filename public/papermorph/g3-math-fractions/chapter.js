(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g3-math-fractions',
    badge: '三上數學 · 旗艦互動解說',
    title: '第8章 分數（平分與加減）',
    steps: [
      {
        id: 'bar-lab',
        label: '分數條實驗',
        title: '把一條蛋糕平分成 8 份，你拿了幾份？',
        caption: '分母（下面）表示「全部平分成幾份」，分子（上面）表示「拿了其中的幾份」。',
        takeaway: '當分子和分母一樣大（例如 8/8），就剛好等於整條「1」！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '分數條切分圖' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整拿走的份數（共 8 等份）',
            min: 1,
            max: 8,
            step: 1,
            initial: 3,
            format: function (n) { return n + ' / 8' + (n === 8 ? ' ＝ 1 整條！' : ''); },
            onChange: function (nVal) {
              clearEl(svg);
              var n = Math.round(nVal);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 48, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 20, 'font-weight': 900 },
                n + ' / 8（8 個等份中的 ' + n + ' 份）' + (n === 8 ? ' ＝ 1' : '')));
              for (var i = 0; i < 8; i += 1) {
                svg.appendChild(svgEl('rect', {
                  x: 50 + i * 67.5,
                  y: 78,
                  width: 64,
                  height: 62,
                  rx: 8,
                  fill: i < n ? '#38bdf8' : '#e2e8f0',
                  stroke: '#ffffff',
                  'stroke-width': 2,
                }));
                svg.appendChild(svgEl('text', { x: 50 + i * 67.5 + 32, y: 115, 'text-anchor': 'middle', fill: i < n ? '#ffffff' : '#64748b', 'font-size': 13, 'font-weight': 900 }, '1/8'));
              }
            },
          });
        },
      },
      {
        id: 'equal-check',
        label: '一定要平分',
        title: '隨便切成一大一小，能說是 1/2 嗎？',
        caption: '不行！每一份的大小一定要「完全一樣大」才叫做平分，才能寫成分數！',
        takeaway: '判斷是不是幾分之一，第一件事先看「有沒有平分」。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '平分與不平分對照' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較切法',
            initial: 'ok',
            options: [
              { value: 'ok', label: '✅ 平分兩半（各 1/2）' },
              { value: 'err', label: '❌ 大小不同（不是 1/2）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var ok = v === 'ok';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: ok ? '#ecfdf5' : '#fff1f2', stroke: ok ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 140, y: 74, width: ok ? 180 : 90, height: 64, fill: '#38bdf8', stroke: '#0f172a', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: ok ? 320 : 230, y: 74, width: ok ? 180 : 270, height: 64, fill: '#fde68a', stroke: '#0f172a', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: ok ? '#065f46' : '#9f1239', 'font-size': 18, 'font-weight': 900 },
                ok ? '兩塊一樣大 → 每塊都是 1/2！' : '一大一小沒有平分 → 不能寫成 1/2！'));
            },
          });
        },
      },
      {
        id: 'same-denom',
        label: '同分母加減',
        title: '為什麼 2/7 ＋ 3/7 不能把分母也加起來？',
        caption: '蛋糕一樣是分成 7 份，2 份加 3 份一共是 5 份，所以答案是 5/7，不是 5/14！',
        takeaway: '同分母分數加減法：只加減「分子」，分母永遠保持不變！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 160', role: 'img', 'aria-label': '同分母分數加法' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 136, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 26, 'font-weight': 900 }, '2/7 ＋ 3/7 ＝ 5/7（分母 7 不變！）'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '2 個 1/7 ＋ 3 個 1/7 ＝ 5 個 1/7'),
          ]));
        },
      },
      {
        id: 'one-minus',
        label: '1 減分數',
        title: '1 − 3/8 怎麼算？先把「1」變身成 8/8！',
        caption: '1 條蛋糕就是 8/8，吃掉 3/8 後，還剩下 8/8 − 3/8 ＝ 5/8。',
        takeaway: '看到「1 減幾分之幾」，把 1 換成同分母的「8/8、7/7」馬上就能減。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 160', role: 'img', 'aria-label': '1 減分數示範' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 136, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 24, 'font-weight': 900 }, '1 − 3/8 ＝ 8/8 − 3/8 ＝ 5/8'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 16, 'font-weight': 800 }, '只要分子等於分母，這個分數就剛好等於 1 喔！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'fr-clf',
      label: '等於1挑戰',
      title: '分一分！這些分數是「比 1 小」、「剛好等於 1」還是「比 1 大」？',
      caption: '直接比較分子和分母的大小關係！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '分子 ＜ 分母（小於 1）｜ 分子 ＝ 分母（等於 1）｜ 分子 ＞ 分母（大於 1）'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'lt', label: '比 1 小' },
            { id: 'eq', label: '剛好等於 1' },
            { id: 'gt', label: '比 1 大' },
          ],
          items: [
            { id: 'fr1', text: '3 / 8', categoryId: 'lt', feedbackCorrect: '對！3 小於 8，還沒拿滿整條。' },
            { id: 'fr2', text: '5 / 6', categoryId: 'lt', feedbackCorrect: '答對！還差 1/6 才滿 1。' },
            { id: 'fr3', text: '7 / 7', categoryId: 'eq', feedbackCorrect: '沒錯！分子等於分母就是 1。' },
            { id: 'fr4', text: '9 / 9', categoryId: 'eq', feedbackCorrect: '對！9/9 ＝ 1。' },
            { id: 'fr5', text: '9 / 8', categoryId: 'gt', feedbackCorrect: '對！比 1 整條還多 1/8。' },
            { id: 'fr6', text: '7 / 5', categoryId: 'gt', feedbackCorrect: '全對！分子大於分母，比 1 大。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
