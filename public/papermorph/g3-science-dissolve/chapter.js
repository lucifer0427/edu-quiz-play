(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g3-science-dissolve',
    badge: '三上自然 · 旗艦互動解說',
    title: '2. 物質在水中溶解了',
    steps: [
      {
        id: 'rules',
        label: '溶解三鐵律',
        title: '怎麼判斷物質真的「溶解」在水中？',
        caption: '① 顆粒看不見 ② 整杯透明均勻分布（可以有顏色，像砂糖變淡茶色透明水）③ 靜置後底部不沉澱！',
        takeaway: '混濁不透明、靜置會沉底的（像太白粉、細沙）都不算溶解！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '溶解與不溶解實驗' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '靜置幾分鐘後觀察',
            initial: 'salt',
            options: [
              { value: 'salt', label: '食鹽水（溶解）' },
              { value: 'starch', label: '太白粉水（未溶解）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var ok = v === 'salt';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: ok ? '#ecfdf5' : '#fff1f2', stroke: ok ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 245, y: 66, width: 150, height: 100, rx: 12, fill: ok ? '#bae6fd' : '#e2e8f0', stroke: '#0284c7', 'stroke-width': 3 }));
              if (!ok) {
                svg.appendChild(svgEl('rect', { x: 248, y: 142, width: 144, height: 22, rx: 6, fill: '#f8fafc' }));
              }
              svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: ok ? '#065f46' : '#9f1239', 'font-size': 18, 'font-weight': 900 },
                ok ? '✅ 澄清透明、各處一樣鹹、底部無沉澱！' : '❌ 水濁濁的，靜置後底部出現白色沉澱！'));
            },
          });
        },
      },
      {
        id: 'speed-factors',
        label: '加速三法寶',
        title: '怎麼讓冰糖或食鹽溶解得更快？',
        caption: '提高水溫、持續攪拌、或把大顆粒敲成細粉，這三招都能大幅加快溶解速度！',
        takeaway: '水溫高、攪拌快、顆粒細 → 溶解最快。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '加速溶解比較' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '選擇水溫（℃）看溶解快慢',
            min: 10,
            max: 70,
            step: 20,
            initial: 30,
            format: function (t) { return t + '℃（' + (t >= 50 ? '很快溶解！' : t >= 30 ? '普通速度' : '溶解較慢') + '）'; },
            onChange: function (t) {
              clearEl(svg);
              var pct = t === 10 ? 30 : t === 30 ? 55 : t === 50 ? 80 : 98;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 50, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 19, 'font-weight': 900 }, '水溫 ' + Math.round(t) + '℃ → 相對溶解速率 ' + pct + '%'));
              svg.appendChild(svgEl('rect', { x: 120, y: 92, width: pct * 4, height: 34, rx: 10, fill: t >= 50 ? '#f59e0b' : '#38bdf8' }));
            },
          });
        },
      },
      {
        id: 'saturation',
        label: '飽和限量',
        title: '一直加鹽巴，水永遠都能溶解完嗎？',
        caption: '不行！一杯水能溶解的量是有上限的，加到再也溶解不掉、開始沉在杯底時，叫做「飽和了」。',
        takeaway: '固定水量＋固定溫度時，每一種物質的溶解上限是有限的。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '飽和限量說明' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 20, 'font-weight': 900 }, '一杯水不是無底洞！多加的鹽會乖乖沉底'),
            svgEl('text', { x: 320, y: 106, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 15, 'font-weight': 800 }, '這時候代表這杯水已經「達到飽和上限」囉！'),
          ]));
        },
      },
      {
        id: 'fair-test',
        label: '公平實驗',
        title: '比較「熱水 vs 冷水」時，哪些條件要一樣？',
        caption: '只改變「水溫」一個變因；水量、鹽的份量、攪拌方式都必須完全相同，實驗才公平！',
        takeaway: '操控變因只有 1 個（要比較的條件），其餘維持相同。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '公平實驗控制變因' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 19, 'font-weight': 900 }, '改變：水溫高低（只改這 1 項）'),
            svgEl('text', { x: 320, y: 106, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '保持一樣：水量、鹽巴量、顆粒大小、是否攪拌'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'dis-clf',
      label: '溶解分類',
      title: '這些物質放進水裡攪拌靜置後，哪些會「溶解」？哪些「不會溶解」？',
      caption: '回想澄清均勻、不沉澱的三鐵律！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 16, 'font-weight': 900 }, '看不見顆粒＋透明均勻＋不沉澱 ＝ 溶解！'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'yes', label: '可以溶解' },
            { id: 'no', label: '不能溶解' },
          ],
          items: [
            { id: 'ds1', text: '食鹽', categoryId: 'yes', feedbackCorrect: '對！食鹽能均勻溶解。' },
            { id: 'ds2', text: '白砂糖', categoryId: 'yes', feedbackCorrect: '答對！糖水澄清透明。' },
            { id: 'ds3', text: '黑糖（透明淡茶色）', categoryId: 'yes', feedbackCorrect: '超棒！有顏色但透明均勻也是溶解！' },
            { id: 'ds4', text: '細沙子', categoryId: 'no', feedbackCorrect: '對！細沙會沉在杯底。' },
            { id: 'ds5', text: '太白粉', categoryId: 'no', feedbackCorrect: '沒錯！混濁不透明且會沉澱。' },
            { id: 'ds6', text: '麵粉', categoryId: 'no', feedbackCorrect: '全對！麵粉不能溶解在水中。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
