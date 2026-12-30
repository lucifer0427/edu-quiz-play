(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g1-life-school-day',
    badge: '一上生活 · 互動繪本',
    title: '單元2 學校的一天（垃圾分類）',
    steps: [
      {
        id: 'three-bins',
        label: '垃圾分三家',
        title: '學校裡的垃圾分成這三個大家庭！',
        caption: '資源回收（洗乾淨的紙瓶罐）、廚餘（菜葉果皮剩飯）、一般垃圾（用過的衛生紙與竹筷）。',
        takeaway: '喝完牛奶盒一定要先倒乾淨、沖水壓扁再放進資源回收！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '三個垃圾分類桶' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '點選看看每個桶子裝什麼',
            initial: 'rec',
            options: [
              { value: 'rec', label: '資源回收桶' },
              { value: 'food', label: '廚餘桶' },
              { value: 'gen', label: '一般垃圾桶' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var info = {
                rec: { bg: '#e0f2fe', bd: '#38bdf8', txt: '乾淨的紙類、寶特瓶、鐵鋁罐、沖洗壓扁的牛奶盒！' },
                food: { bg: '#fef3c7', bd: '#fbbf24', txt: '香蕉皮、橘子皮、菜葉和午餐吃剩的飯菜！' },
                gen: { bg: '#f1f5f9', bd: '#94a3b8', txt: '沾油髒掉的衛生紙、用過的竹筷與無法回收的垃圾。' },
              }[v];
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: info.bg, stroke: info.bd, 'stroke-width': 3 }));
              svg.appendChild(svgEl('text', { x: 320, y: 98, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 19, 'font-weight': 900 }, info.txt));
            },
          });
        },
      },
      {
        id: 'milk-box',
        label: '牛奶盒小秘訣',
        title: '還有剩牛奶的紙盒，可以直接丟紙類嗎？',
        caption: '不可以喔！要把剩餘牛奶倒乾淨、稍微沖洗、壓扁晾乾，才不會發臭引來蟲子！',
        takeaway: '回收前做到「清、洗、壓」，才是環保小幫手！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '牛奶盒回收步驟' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 22, 'font-weight': 900 }, '倒乾淨 → 沖一沖 → 壓扁扁 → 丟回收！'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#047857', 'font-size': 16, 'font-weight': 800 }, '教室乾淨又香香，大家都開心！'),
          ]));
        },
      },
      {
        id: 'home-safe',
        label: '放學平安走',
        title: '放學走好路隊，家長沒來怎麼辦？',
        caption: '放學排路隊不推擠、看紅綠燈；如果家長遲到還沒來接，立刻留在警衛室或找導護老師幫忙聯絡！',
        takeaway: '絕對不自己亂走，也不要跟陌生人離開！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '放學安全守則' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#fff7ed', stroke: '#fdba74', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#9a3412', 'font-size': 20, 'font-weight': 900 }, '放學等家長 → 留在警衛室或找導護老師幫忙'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#7c2d12', 'font-size': 16, 'font-weight': 800 }, '整理書包抽屜「大在下、小在上」，明天上學不慌張！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'sd-clf',
      label: '分類大挑戰',
      title: '把 6 樣東西丟進「資源回收」、「廚餘」或「一般垃圾」！',
      caption: '幫教室保持整齊乾淨吧！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '點選物品，再點選正確的分類桶！'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'rec', label: '資源回收' },
            { id: 'food', label: '廚餘' },
            { id: 'gen', label: '一般垃圾' },
          ],
          items: [
            { id: 'sd1', text: '洗淨壓扁寶特瓶', categoryId: 'rec', feedbackCorrect: '對！寶特瓶可以回收再利用。' },
            { id: 'sd2', text: '乾淨的鐵鋁罐', categoryId: 'rec', feedbackCorrect: '答對！屬於資源回收。' },
            { id: 'sd3', text: '香蕉皮', categoryId: 'food', feedbackCorrect: '沒錯！果皮是廚餘。' },
            { id: 'sd4', text: '菜葉和剩飯', categoryId: 'food', feedbackCorrect: '對！放進廚餘桶。' },
            { id: 'sd5', text: '用過的髒衛生紙', categoryId: 'gen', feedbackCorrect: '對！衛生紙是一般垃圾。' },
            { id: 'sd6', text: '用過的竹筷', categoryId: 'gen', feedbackCorrect: '全對！免洗竹筷無法回收。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
