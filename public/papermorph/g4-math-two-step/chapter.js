(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g4-math-two-step',
    badge: '四上數學 · 旗艦互動解說',
    title: '第8章 兩步驟問題與併式',
    steps: [
      {
        id: 'priority',
        label: '三大順序',
        title: '四則運算排隊規則：誰可以先算？',
        caption: '① 括號 ( ) 裡面最優先；② 接著先乘除、後加減；③ 同等級（全加減或全乘除）由左往右算！',
        takeaway: '千萬不能看到什麼就從左算到右，先掃描有沒有括號和乘除號。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 195', role: 'img', 'aria-label': '四則運算順序示範' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較算式順序',
            initial: 'ok',
            options: [
              { value: 'ok', label: '✅ 正確：20 + 5 × 4' },
              { value: 'err', label: '❌ 錯誤：從左硬算' },
              { value: 'paren', label: '括號優先：(20 + 5) × 4' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var isErr = v === 'err';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 170, rx: 16, fill: isErr ? '#fff1f2' : '#f0f9ff', stroke: isErr ? '#fda4af' : '#7dd3fc', 'stroke-width': 2 }));
              var big = v === 'ok' ? '20 + (5 × 4) ＝ 20 + 20 ＝ 40'
                : v === 'err' ? '(20 + 5) × 4 ＝ 100（沒括號不能先加！）'
                : '(20 + 5) × 4 ＝ 25 × 4 ＝ 100';
              var note = v === 'ok' ? '先乘除後加減！先算 5 × 4 ＝ 20，再加 20。'
                : v === 'err' ? '漏掉「先乘除後加減」規則，結果完全不同！'
                : '有括號時，括號裡面的加法升格成第一優先。';
              svg.appendChild(svgEl('text', { x: 320, y: 86, 'text-anchor': 'middle', fill: isErr ? '#9f1239' : '#0c4a6e', 'font-size': 22, 'font-weight': 900 }, big));
              svg.appendChild(svgEl('text', { x: 320, y: 134, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 }, note));
            },
          });
        },
      },
      {
        id: 'left-right',
        label: '同級由左往右',
        title: '只有乘除時：36 ÷ 6 × 2 是 12 還是 3？',
        caption: '乘和除等級一樣高，必須由左往右依序計算：先算 36 ÷ 6 ＝ 6，再算 6 × 2 ＝ 12！',
        takeaway: '同級運算一律由左往右，不可以偷偷先把右邊乘起來。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '同級乘除由左往右' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較計算結果',
            initial: 'ok',
            options: [
              { value: 'ok', label: '✅ 由左往右：(36 ÷ 6) × 2' },
              { value: 'err', label: '❌ 偷跑先乘：36 ÷ (6 × 2)' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var ok = v === 'ok';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: ok ? '#ecfdf5' : '#fff1f2', stroke: ok ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 80, 'text-anchor': 'middle', fill: ok ? '#065f46' : '#9f1239', 'font-size': 24, 'font-weight': 900 },
                ok ? '6 × 2 ＝ 12（正確！）' : '36 ÷ 12 ＝ 3（錯！）'));
              svg.appendChild(svgEl('text', { x: 320, y: 126, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 },
                ok ? '乘除同級，依左→右順序排隊才正確。' : '除非題目本來有括號，否則不能跳過左邊先算右邊。'));
            },
          });
        },
      },
      {
        id: 'minus-sum',
        label: '連減巧算',
        title: '帶 500 元買 165 元和 85 元，找回多少？',
        caption: '連減兩數，等於先用括號把兩個花費加起來一起減！',
        takeaway: '500 − 165 − 85 ＝ 500 − (165 + 85) ＝ 500 − 250 ＝ 250。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '連減兩數巧算' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 140, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 22, 'font-weight': 900 }, '500 − 165 − 85 ＝ 500 − (165 + 85)'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 17, 'font-weight': 800 }, '165 + 85 ＝ 250 湊成整數超好算！找回 250 元'),
          ]));
        },
      },
      {
        id: 'make-paren',
        label: '合併算式',
        title: '把兩條算式合成一條時，什麼時候要加括號？',
        caption: '如果「要先算的步驟」是加減法，而後面還有乘除法，就一定要套上括號保護它！',
        takeaway: '先算 12 + 8 ＝ 20，再 × 3 → 併式寫成 (12 + 8) × 3。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '合併算式括號規則' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 140, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 20, 'font-weight': 900 }, '先加減、後乘除 → 必須幫加減法穿上「括號外套」'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '例：12 + 8 = 20，20 × 3 = 60  ⟹  (12 + 8) × 3 = 60'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'ops-clf',
      label: '先算誰挑戰',
      title: '判斷每個算式「第一步要先算誰」？',
      caption: '依括號 → 乘除 → 加減（同級由左往右）分類！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 80', role: 'img', 'aria-label': '順序提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 60, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '順序口訣：括號最大 → 先乘除 → 後加減 → 同級由左往右'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'paren', label: '先算括號內' },
            { id: 'muldiv', label: '先算乘除' },
            { id: 'lr', label: '由左往右直接算' },
          ],
          items: [
            { id: 'o1', text: '100 − (25 + 15)', categoryId: 'paren', feedbackCorrect: '對！括號最優先。' },
            { id: 'o2', text: '(8 + 4) × 5', categoryId: 'paren', feedbackCorrect: '答對！先算括號 8 + 4。' },
            { id: 'o3', text: '40 + 6 × 3', categoryId: 'muldiv', feedbackCorrect: '沒錯！先算 6 × 3。' },
            { id: 'o4', text: '50 − 24 ÷ 4', categoryId: 'muldiv', feedbackCorrect: '對！先算 24 ÷ 4。' },
            { id: 'o5', text: '36 ÷ 6 × 2', categoryId: 'lr', feedbackCorrect: '全對！乘除同級由左往右。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
