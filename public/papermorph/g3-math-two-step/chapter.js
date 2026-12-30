(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g3-math-two-step',
    badge: '三下數學 · 旗艦互動解說',
    title: '第5章 兩步驟應用問題',
    steps: [
      {
        id: 'middle-val',
        label: '先找中間量',
        title: '兩步驟題目要先找出「藏在中間的數字」！',
        caption: '讀題時先問自己：「想回答最後的問題，我還缺哪一個數字？」先把它算出來。',
        takeaway: '第 1 步先算中間量 → 第 2 步再用中間量求最終答案。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '兩步驟拆解流程' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '買 3 瓶飲料付 100 元，每瓶 25 元，找回幾元？',
            initial: 's1',
            options: [
              { value: 's1', label: '第 1 步：算總價' },
              { value: 's2', label: '第 2 步：算找零' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var s1 = v === 's1';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: s1 ? '#e0f2fe' : '#ecfdf5', stroke: s1 ? '#38bdf8' : '#34d399', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 78, 'text-anchor': 'middle', fill: s1 ? '#0c4a6e' : '#065f46', 'font-size': 24, 'font-weight': 900 },
                s1 ? '25 × 3 ＝ 75 元（先算出總價）' : '100 − 75 ＝ 25 元（找回 25 元！）'));
              svg.appendChild(svgEl('text', { x: 320, y: 126, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 },
                s1 ? '還不知道 3 瓶多少錢，所以第一步先算 3 瓶總價！' : '題目問「找回多少」，第二步要用付的錢減掉總價！'));
            },
          });
        },
      },
      {
        id: 'discount-buy',
        label: '特價先減再乘',
        title: '原價 180 元特價便宜 30 元，買 4 件多少錢？',
        caption: '先算出特價後的「單價」（180 − 30 ＝ 150），再乘以購買的 4 件！',
        takeaway: '也可以想成先算原價總額，再扣掉全部省下的錢（180×4 − 30×4）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 160', role: 'img', 'aria-label': '特價計算示範' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 136, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 21, 'font-weight': 900 }, '① 180 − 30 ＝ 150 元（特價單價）'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 21, 'font-weight': 900 }, '② 150 × 4 ＝ 600 元（4 件總價）'),
          ]));
        },
      },
      {
        id: 'share-after',
        label: '先合起來再平分',
        title: '紅珠 14 顆、藍珠 18 顆，平分給 4 人，每人幾顆？',
        caption: '先把兩種珠子合起來算總數（14 + 18 ＝ 32），再除以 4 人（32 ÷ 4 ＝ 8）。',
        takeaway: '題目說「合起來再平分」，順序就是：先加、後除！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 160', role: 'img', 'aria-label': '先加後除示範' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 136, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 21, 'font-weight': 900 }, '① 14 ＋ 18 ＝ 32 顆（先算全部）'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 21, 'font-weight': 900 }, '② 32 ÷ 4 ＝ 8 顆（每人 8 顆）'),
          ]));
        },
      },
      {
        id: 'check-last',
        label: '避錯檢查',
        title: '寫完答案一定要回頭看「最後一句問什麼」！',
        caption: '好多同學算完第一步（例如 75 元）就開心寫下答案，結果忘記還要用 100 元減掉！',
        takeaway: '圈出題目最後的問號和單位，就不會漏掉第二步。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '檢查第二步提醒' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 20, 'font-weight': 900 }, '檢查三問：① 問什麼？ ② 單位對嗎？ ③ 有算第二步嗎？'),
            svgEl('text', { x: 320, y: 106, 'text-anchor': 'middle', fill: '#047857', 'font-size': 15, 'font-weight': 800 }, '把算出來的答案代回題目唸一次，確定合理！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'ts-clf',
      label: '選對運算順序',
      title: '把題目放進正確的「兩步驟順序」籃子！',
      caption: '讀讀看每一題應該要先做什麼再做什麼。',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '順序提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '關鍵字：找回 → 減 ｜ 平分 → 除 ｜ 買幾件 → 乘'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'add-div', label: '先加，再除' },
            { id: 'mul-sub', label: '先乘，再減' },
          ],
          items: [
            { id: 't1', text: '紅蘋果 12 顆、青蘋果 8 顆，平分給 5 人', categoryId: 'add-div', feedbackCorrect: '對！先加總數，再除以 5。' },
            { id: 't2', text: '甲班 24 人、乙班 26 人，每 10 人一組', categoryId: 'add-div', feedbackCorrect: '答對！先合起來算總人數。' },
            { id: 't3', text: '買 4 支每支 15 元的筆，付 100 元找回多少', categoryId: 'mul-sub', feedbackCorrect: '沒錯！先算 4 支總價再減。' },
            { id: 't4', text: '5 盒每盒 6 顆的糖，吃掉 8 顆剩幾顆', categoryId: 'mul-sub', feedbackCorrect: '全對！先算總糖果再減掉吃掉的。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
