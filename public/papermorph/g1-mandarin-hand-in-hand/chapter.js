(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g1-mandarin-hand-in-hand',
    badge: '一上國語 · 互動繪本',
    title: '第一課 手拉手（量詞與造句）',
    steps: [
      {
        id: 'sentence',
        label: '說完整句子',
        title: '用「誰＋在哪裡＋做什麼」說出好句子！',
        caption: '三個積木排排站，句子就會又清楚又完整！',
        takeaway: '範例：我和同學（誰）＋在操場（在哪裡）＋手拉手玩遊戲（做什麼）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '造句積木' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '點選切換例句',
            initial: 'ex1',
            options: [
              { value: 'ex1', label: '例句 1：在校園裡' },
              { value: 'ex2', label: '例句 2：在教室裡' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var s = v === 'ex1'
                ? ['我和同學', '在操場上', '手拉手跑步']
                : ['小美和老師', '在教室裡', '快樂地唱歌'];
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              var colors = ['#38bdf8', '#fbbf24', '#34d399'];
              var tags = ['誰', '在哪裡', '做什麼'];
              for (var i = 0; i < 3; i += 1) {
                var bx = 46 + i * 190;
                svg.appendChild(svgEl('rect', { x: bx, y: 58, width: 168, height: 78, rx: 16, fill: colors[i] }));
                svg.appendChild(svgEl('text', { x: bx + 84, y: 84, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 13, 'font-weight': 900 }, tags[i]));
                svg.appendChild(svgEl('text', { x: bx + 84, y: 116, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 17, 'font-weight': 900 }, s[i]));
              }
            },
          });
        },
      },
      {
        id: 'measure',
        label: '量詞好朋友',
        title: '一本書、一隻小鳥、一棵大樹！',
        caption: '不同的東西要配不同的量詞，唸唸看是不是順口好聽！',
        takeaway: '書用「本」、動物用「隻」、大樹用「棵」、紙張用「張」。',
        render: function (stageEl, controlsEl, ctx) {
          ctx.primitives.createHotspotScene(stageEl, controlsEl, {
            viewBox: '0 0 640 205',
            ariaLabel: '常見量詞配對圖',
            setZhuyinText: ctx.setZhuyinText,
            hotspots: [
              { id: 'ben', label: '一本書', title: '一「本」', body: '用在有頁數裝訂的東西：一本書、一本筆記本。', x: 120, y: 108, badge: '本' },
              { id: 'zhi', label: '一隻鳥', title: '一「隻」', body: '用在小動物或成對的東西：一隻小鳥、一隻貓。', x: 255, y: 108, badge: '隻' },
              { id: 'ke', label: '一棵樹', title: '一「棵」', body: '用在長在土裡的植物：一棵大樹、一棵小草。', x: 390, y: 108, badge: '棵' },
              { id: 'liang', label: '一輛車', title: '一「輛」', body: '用在有輪子的交通工具：一輛公車、一輛腳踏車。', x: 520, y: 108, badge: '輛' },
            ],
            renderScene: function (svg, api) {
              svg.appendChild(api.svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }));
              svg.appendChild(api.svgEl('text', { x: 320, y: 50, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 18, 'font-weight': 900 }, '點一點圓點，認識量詞好朋友！'));
            },
          });
        },
      },
      {
        id: 'tone-one',
        label: '「一」和「二」',
        title: '單獨數數念「一」，放在詞裡會變調！',
        caption: '數一、二、三時念本調；「一個」常念 ㄧˊ ㄍㄜ˙，而「二」用在二月、十二！',
        takeaway: '念句子時順著語氣念出來，就會自然又好聽！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '一與二的讀音與用法' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 22, 'font-weight': 900 }, '數數：一、二、三  ｜  例詞：二月、十二、第一'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '跟我一起大聲念一次：「第一名」、「十二個月」！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'hih-clf',
      label: '量詞配對',
      title: '把詞語放進正確的量詞籃子：「一隻」還是「一棵」？',
      caption: '動物用「隻」，植物用「棵」喔！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 16, 'font-weight': 900 }, '動物 → 一隻 ｜ 樹木花草 → 一棵'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'zhi', label: '一隻' },
            { id: 'ke', label: '一棵' },
          ],
          items: [
            { id: 'hh1', text: '小花貓', categoryId: 'zhi', feedbackCorrect: '對！一隻小花貓！' },
            { id: 'hh2', text: '小鳥', categoryId: 'zhi', feedbackCorrect: '答對！一隻小鳥！' },
            { id: 'hh3', text: '大榕樹', categoryId: 'ke', feedbackCorrect: '沒錯！一棵大榕樹！' },
            { id: 'hh4', text: '蘋果樹', categoryId: 'ke', feedbackCorrect: '全對！一棵蘋果樹！' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
