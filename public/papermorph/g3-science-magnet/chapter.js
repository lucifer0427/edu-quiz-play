(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g3-science-magnet',
    badge: '三上自然 · 旗艦互動解說',
    title: '1. 磁鐵的磁力',
    steps: [
      {
        id: 'picky-magnet',
        label: '挑食的磁鐵',
        title: '磁鐵只愛「鐵、鈷、鎳」，不是所有金屬都吸喔！',
        caption: '鐵釘、迴紋針會被吸住；但鋁箔紙、純銅線、金銀飾品和塑膠木材都不會被磁鐵吸起來！',
        takeaway: '鋁罐、純銅不吸；鐵罐、含鐵鎳的硬幣會被磁鐵吸引。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '磁鐵吸引物質測試' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '拿磁鐵靠近看看',
            initial: 'iron',
            options: [
              { value: 'iron', label: '鐵釘（鐵）' },
              { value: 'alu', label: '鋁箔紙（鋁）' },
              { value: 'copper', label: '純銅片（銅）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var attract = v === 'iron';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: attract ? '#ecfdf5' : '#fff1f2', stroke: attract ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 82, 'text-anchor': 'middle', fill: attract ? '#065f46' : '#9f1239', 'font-size': 22, 'font-weight': 900 },
                attract ? '啪！吸住了！鐵是磁性金屬！' : '不會吸住！雖然是金屬，但不是鐵、鈷、鎳！'));
              svg.appendChild(svgEl('text', { x: 320, y: 126, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 }, '別以為「亮晶晶的金屬」就一定會被磁鐵吸住喔。'));
            },
          });
        },
      },
      {
        id: 'through-wall',
        label: '隔空磁力',
        title: '隔著紙張、塑膠尺或水，磁鐵還能吸迴紋針嗎？',
        caption: '可以！磁力能穿過薄紙、玻璃、塑膠和水；但隔板越厚、距離越遠，吸力就會變弱！',
        takeaway: '隔開的距離越遠 → 磁力越小。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '隔空磁力與距離' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整墊高紙張數量（距離）',
            min: 1,
            max: 5,
            step: 1,
            initial: 1,
            format: function (n) { return n + ' 張薄紙（距離' + (n <= 2 ? '近 → 磁力強！' : n <= 3 ? '中 → 磁力變弱' : '遠 → 幾乎吸不住') + '）'; },
            onChange: function (nVal) {
              clearEl(svg);
              var n = Math.round(nVal);
              var strength = Math.max(10, 100 - (n - 1) * 22);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 48, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 19, 'font-weight': 900 },
                '隔著 ' + n + ' 張紙 → 相對吸力約 ' + strength + '%'));
              svg.appendChild(svgEl('rect', { x: 140, y: 86, width: strength * 3.6, height: 34, rx: 10, fill: n <= 2 ? '#059669' : n <= 3 ? '#f59e0b' : '#94a3b8' }));
              svg.appendChild(svgEl('text', { x: 320, y: 150, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 }, '距離越近磁力越強；隔著厚書太遠就吸不動了。'));
            },
          });
        },
      },
      {
        id: 'poles',
        label: '同斥異吸',
        title: 'N 極與 S 極相遇會怎麼樣？',
        caption: '兩塊磁鐵的相同磁極（N 對 N 或 S 對 S）會互相推開；不同磁極（N 對 S）會互相吸引！',
        takeaway: '記口訣：同極相斥，異極相吸！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '磁極相吸與相斥' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '切換面對的磁極',
            initial: 'attract',
            options: [
              { value: 'attract', label: 'N 面對 S（異極）' },
              { value: 'repel', label: 'N 面對 N（同極）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var att = v === 'attract';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: att ? '#ecfdf5' : '#fff1f2', stroke: att ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 98, 'text-anchor': 'middle', fill: att ? '#065f46' : '#9f1239', 'font-size': 22, 'font-weight': 900 },
                att ? 'N ↔ S：異極互相吸引靠近！' : 'N ↔ N：同極互相排斥推開！'));
            },
          });
        },
      },
      {
        id: 'strong-ends',
        label: '兩端最強',
        title: '棒形磁鐵哪一個部位吸力最強？',
        caption: '把磁鐵放進迴紋針盒再拿起來，會發現兩端（N 極、S 極）吸最多，正中間幾乎不吸！',
        takeaway: '磁鐵兩端磁極磁力最強，中間最弱。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '磁鐵兩端磁力最強' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }),
            svgEl('rect', { x: 170, y: 54, width: 150, height: 46, rx: 8, fill: '#e11d48' }),
            svgEl('rect', { x: 320, y: 54, width: 150, height: 46, rx: 8, fill: '#2563eb' }),
            svgEl('text', { x: 205, y: 84, 'text-anchor': 'middle', fill: '#fff', 'font-size': 20, 'font-weight': 900 }, 'N（強）'),
            svgEl('text', { x: 435, y: 84, 'text-anchor': 'middle', fill: '#fff', 'font-size': 20, 'font-weight': 900 }, 'S（強）'),
            svgEl('text', { x: 320, y: 126, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 }, '中間磁力最弱，兩端吸最多迴紋針！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'mg-clf',
      label: '磁力分類',
      title: '這些東西會不會被磁鐵吸住？放進正確的籃子！',
      caption: '小心鋁罐和純銅線的陷阱喔！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '只吸含鐵、鈷、鎳的物體！'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'yes', label: '會被磁鐵吸住' },
            { id: 'no', label: '不會被吸住' },
          ],
          items: [
            { id: 'mg1', text: '鐵釘', categoryId: 'yes', feedbackCorrect: '對！鐵釘會被吸住。' },
            { id: 'mg2', text: '迴紋針', categoryId: 'yes', feedbackCorrect: '答對！迴紋針含鐵。' },
            { id: 'mg3', text: '鋁箔紙', categoryId: 'no', feedbackCorrect: '太棒了！沒掉進鋁是金屬的陷阱。' },
            { id: 'mg4', text: '純銅線', categoryId: 'no', feedbackCorrect: '對！銅不會被磁鐵吸引。' },
            { id: 'mg5', text: '橡皮擦', categoryId: 'no', feedbackCorrect: '沒錯！橡膠不具磁性。' },
            { id: 'mg6', text: '訂書針', categoryId: 'yes', feedbackCorrect: '全對！訂書針會被磁鐵吸起。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
