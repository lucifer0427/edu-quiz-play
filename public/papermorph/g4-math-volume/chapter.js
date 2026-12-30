(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g4-math-volume',
    badge: '四下數學 · 旗艦互動解說',
    title: '第5章 形體的大小（體積）',
    steps: [
      {
        id: 'layer-lab',
        label: '分層數積木',
        title: '用 1 立方公分小積木，堆出長方體！',
        caption: '每層有 4 × 3 ＝ 12 個小積木，堆幾層就乘以幾層，完全不會漏算裡面被擋住的積木！',
        takeaway: '長方體體積 ＝ 每排個數 × 排數 × 層數（立方公分）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 225', role: 'img', 'aria-label': '分層積木體積圖' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整堆疊層數（每層 12 個）',
            min: 1,
            max: 4,
            step: 1,
            initial: 3,
            format: function (h) { return h + ' 層 ＝ ' + (12 * h) + ' 立方公分'; },
            onChange: function (hVal) {
              clearEl(svg);
              var h = Math.round(hVal);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 200, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 },
                '4 × 3 × ' + h + ' ＝ ' + (12 * h) + ' 立方公分'));
              for (var layer = 0; layer < h; layer += 1) {
                var ly = 166 - layer * 28;
                svg.appendChild(svgEl('rect', { x: 200, y: ly, width: 240, height: 24, rx: 6, fill: layer % 2 === 0 ? '#38bdf8' : '#0ea5e9', stroke: '#ffffff', 'stroke-width': 2 }));
                svg.appendChild(svgEl('text', { x: 320, y: ly + 17, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 13, 'font-weight': 900 }, '第 ' + (layer + 1) + ' 層（12 個）'));
              }
            },
          });
        },
      },
      {
        id: 'compare-units',
        label: '三大單位比較',
        title: '公分、平方公分、立方公分，別搞混囉！',
        caption: '一維長度用「公分」，二維平面大小用「平方公分」，三維立體空間大小用「立方公分」。',
        takeaway: '邊長 1 公分的正方體積木，它的體積就是 1 立方公分。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '一維二維三維單位比較' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '切換維度',
            initial: '3d',
            options: [
              { value: '1d', label: '周長（公分）' },
              { value: '2d', label: '面積（平方公分）' },
              { value: '3d', label: '體積（立方公分）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var txt = v === '1d' ? '長度／周長 → 公分（一條線有多長）'
                : v === '2d' ? '平面大小／面積 → 平方公分（鋪幾個小正方形）'
                : '空間大小／體積 → 立方公分（堆幾個 1cm³ 小積木）';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 98, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 20, 'font-weight': 900 }, txt));
            },
          });
        },
      },
      {
        id: 'stairs',
        label: '階梯形體',
        title: '遇到樓梯形狀的積木怎麼算？',
        caption: '由下往上「一層一層切開」數：底層 6 個 ＋ 中層 4 個 ＋ 頂層 2 個 ＝ 12 立方公分！',
        takeaway: '不規則積木切分層，別忘了最下層被壓住的隱藏積木！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 175', role: 'img', 'aria-label': '階梯形體分層示範' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 150, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }),
            svgEl('rect', { x: 180, y: 108, width: 280, height: 32, rx: 6, fill: '#0284c7' }),
            svgEl('rect', { x: 180, y: 74, width: 186, height: 32, rx: 6, fill: '#38bdf8' }),
            svgEl('rect', { x: 180, y: 40, width: 93, height: 32, rx: 6, fill: '#7dd3fc' }),
            svgEl('text', { x: 320, y: 129, 'text-anchor': 'middle', fill: '#fff', 'font-size': 14, 'font-weight': 900 }, '底層 6 個'),
            svgEl('text', { x: 273, y: 95, 'text-anchor': 'middle', fill: '#fff', 'font-size': 14, 'font-weight': 900 }, '中層 4 個'),
            svgEl('text', { x: 226, y: 61, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 14, 'font-weight': 900 }, '頂 2'),
          ]));
        },
      },
      {
        id: 'same-vol',
        label: '等體積不同形',
        title: '形狀不一樣，體積可能一模一樣大嗎？',
        caption: '可以！只要都是用 12 個 1 立方公分小積木排成，不管排成長條、平層或正方體附近形狀，體積都是 12 立方公分！',
        takeaway: '體積看的是「總共占多少空間」，不是看外型高矮胖瘦。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '等體積比較' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 140, rx: 16, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 20, 'font-weight': 900 }, '6×2×1 ＝ 12 ｜ 4×3×1 ＝ 12 ｜ 3×2×2 ＝ 12'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#047857', 'font-size': 16, 'font-weight': 800 }, '三種堆法形狀不同，但體積都是 12 立方公分！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'vol-clf',
      label: '單位配對',
      title: '這些測量問題應該用「公分」、「平方公分」還是「立方公分」？',
      caption: '分清楚長度、面積與體積，把 6 張卡片放入正確籃子！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 80', role: 'img', 'aria-label': '單位提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 60, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '長度 → 公分 ｜ 面積 → 平方公分 ｜ 體積 → 立方公分'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'cm', label: '公分（長度）' },
            { id: 'cm2', label: '平方公分（面積）' },
            { id: 'cm3', label: '立方公分（體積）' },
          ],
          items: [
            { id: 'v1', text: '數學課本一圈的周長', categoryId: 'cm', feedbackCorrect: '對！周長是長度。' },
            { id: 'v2', text: '鉛筆的長度', categoryId: 'cm', feedbackCorrect: '答對！一維長度用公分。' },
            { id: 'v3', text: '書桌表面的大小', categoryId: 'cm2', feedbackCorrect: '沒錯！桌面是平面面積。' },
            { id: 'v4', text: '一張色紙有多大', categoryId: 'cm2', feedbackCorrect: '對！色紙看面積。' },
            { id: 'v5', text: '長方體紙盒占多大的空間', categoryId: 'cm3', feedbackCorrect: '對！立體空間用立方公分。' },
            { id: 'v6', text: '堆了 24 塊小積木的城堡', categoryId: 'cm3', feedbackCorrect: '全對！體積是 24 立方公分。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
