(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g6-science-lever',
    badge: '六下自然 · 旗艦互動解說',
    title: '1. 認識槓桿',
    steps: [
      {
        id: 'three-points',
        label: '槓桿三點',
        title: '先找到支點、施力點、抗力點',
        caption: '槓桿繞著固定的「支點」轉動，施力點到支點叫施力臂，抗力點到支點叫抗力臂。',
        takeaway: '比較兩臂長度：施力臂較長就省力，施力臂較短就費力但靈巧省距離。',
        render: function (stageEl, controlsEl, ctx) {
          ctx.primitives.createHotspotScene(stageEl, controlsEl, {
            viewBox: '0 0 640 220',
            ariaLabel: '槓桿三點構造圖',
            setZhuyinText: ctx.setZhuyinText,
            hotspots: [
              { id: 'fulcrum', label: '支點', title: '支點（轉動中心）', body: '槓桿固定支撐、繞著轉動的位置。兩臂距離都從支點開始量！', x: 320, y: 120, badge: '支' },
              { id: 'load', label: '抗力點', title: '抗力點（重物位置）', body: '被撐起或被克服阻力的位置；抗力點到支點是「抗力臂」。', x: 160, y: 120, badge: '抗' },
              { id: 'effort', label: '施力點', title: '施力點（手出力處）', body: '人手或機器用力的地方；施力點到支點是「施力臂」。', x: 495, y: 120, badge: '施' },
            ],
            renderScene: function (svg, api) {
              var svgEl = api.svgEl;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 196, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('polygon', { points: '320,126 286,184 354,184', fill: '#f59e0b', stroke: '#b45309', 'stroke-width': 2 }));
              svg.appendChild(svgEl('line', { x1: 90, y1: 120, x2: 550, y2: 120, stroke: '#0f172a', 'stroke-width': 10, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('text', { x: 240, y: 82, 'text-anchor': 'middle', fill: '#e11d48', 'font-size': 15, 'font-weight': 900 }, '← 抗力臂 →'));
              svg.appendChild(svgEl('text', { x: 408, y: 82, 'text-anchor': 'middle', fill: '#0284c7', 'font-size': 15, 'font-weight': 900 }, '← 施力臂 →'));
            },
          });
        },
      },
      {
        id: 'balance-lab',
        label: '平衡實驗室',
        title: '左邊第 4 格掛 3 個砝碼，右邊第 6 格要掛幾個？',
        caption: '槓桿平衡定量規則：左邊（砝碼數 × 格數）＝ 右邊（砝碼數 × 格數）。左邊總和是 3 × 4 ＝ 12。',
        takeaway: '右邊在第 6 格掛 2 個砝碼：2 × 6 ＝ 12，剛好達成水平平衡！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 220', role: 'img', 'aria-label': '槓桿平衡尺實驗' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整右邊第 6 格的砝碼數量',
            min: 1,
            max: 5,
            step: 1,
            initial: 2,
            format: function (n) { return n + ' 個（右邊力矩 ' + (n * 6) + ' vs 左邊 12）'; },
            onChange: function (n) {
              clearEl(svg);
              var count = Math.round(n);
              var torqueR = count * 6;
              var tilt = torqueR === 12 ? 0 : torqueR > 12 ? 12 : -12;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 196, rx: 16, fill: torqueR === 12 ? '#ecfdf5' : '#f8fafc', stroke: torqueR === 12 ? '#34d399' : '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: torqueR === 12 ? '#065f46' : '#0c4a6e', 'font-size': 17, 'font-weight': 900 },
                torqueR === 12 ? '✅ 水平平衡！3 × 4 ＝ ' + count + ' × 6 ＝ 12' : (torqueR > 12 ? '右側較重，往下傾斜（' + torqueR + ' ＞ 12）' : '左側較重，右側翹起（' + torqueR + ' ＜ 12）')));
              svg.appendChild(svgEl('polygon', { points: '320,130 296,178 344,178', fill: '#f59e0b' }));
              var yL = 130 - tilt;
              var yR = 130 + tilt;
              svg.appendChild(svgEl('line', { x1: 90, y1: yL, x2: 550, y2: yR, stroke: '#0f172a', 'stroke-width': 8, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('rect', { x: 146, y: yL - 44, width: 52, height: 38, rx: 8, fill: '#e11d48' }));
              svg.appendChild(svgEl('text', { x: 172, y: yL - 20, 'text-anchor': 'middle', fill: '#fff', 'font-size': 14, 'font-weight': 900 }, '3個'));
              svg.appendChild(svgEl('rect', { x: 484, y: yR - 44, width: 52, height: 38, rx: 8, fill: '#0284c7' }));
              svg.appendChild(svgEl('text', { x: 510, y: yR - 20, 'text-anchor': 'middle', fill: '#fff', 'font-size': 14, 'font-weight': 900 }, count + '個'));
            },
          });
        },
      },
      {
        id: 'compare-tools',
        label: '三類工具',
        title: '省力、費力與等臂槓桿怎麼比？',
        caption: '沒有永遠省力又省距離的工具！開瓶器省力但手要抬高；麵包夾費力但手指輕壓就能大開口。',
        takeaway: '省力必費距離；費力換來靈巧與省距離。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '三類槓桿比較' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '切換槓桿類型',
            initial: 'save',
            options: [
              { value: 'save', label: '省力槓桿（開瓶器）' },
              { value: 'cost', label: '費力槓桿（筷子／鑷子）' },
              { value: 'eq', label: '等臂槓桿（天平）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var title = v === 'save' ? '施力臂 ＞ 抗力臂 → 省力' : v === 'cost' ? '施力臂 ＜ 抗力臂 → 費力但靈巧省距離' : '施力臂 ＝ 抗力臂 → 不省力也不費力';
              var ex = v === 'save' ? '代表工具：開瓶器、鐵撬、剪鐵大剪刀、獨輪車' : v === 'cost' ? '代表工具：麵包夾、筷子、鑷子、掃把、釣魚竿' : '代表工具：天平、等臂翹翹板';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 80, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 22, 'font-weight': 900 }, title));
              svg.appendChild(svgEl('text', { x: 320, y: 128, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 }, ex));
            },
          });
        },
      },
      {
        id: 'scissors-tip',
        label: '剪刀妙用',
        title: '同一把剪刀，剪的位置不同效果也不同',
        caption: '把硬紙板放得越靠近軸心（支點），抗力臂越短就越省力！',
        takeaway: '想剪硬東西，放靠近支點；想快速剪長線，用刀尖比較靈活。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '剪刀抗力位置比較' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '選擇剪東西的位置',
            initial: 'inner',
            options: [
              { value: 'inner', label: '靠近軸心剪（省力）' },
              { value: 'tip', label: '靠近刀尖剪（靈巧）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var inner = v === 'inner';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: inner ? '#ecfdf5' : '#fef3c7', stroke: inner ? '#34d399' : '#fbbf24', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 80, 'text-anchor': 'middle', fill: inner ? '#065f46' : '#92400e', 'font-size': 21, 'font-weight': 900 },
                inner ? '抗力臂變短 → 剪硬紙板特別省力！' : '抗力臂變長 → 剪布或細線能快速拉長剪口'));
              svg.appendChild(svgEl('text', { x: 320, y: 128, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 },
                inner ? '手握位置不變，物體貼近軸心就能放大施力效果。' : '雖然費力一點點，但刀尖移動幅度較大。'));
            },
          });
        },
      },
    ],
    checkpoint: {
      id: 'lever-clf',
      label: '工具分類',
      title: '把生活工具放進「省力」、「費力」或「等臂」籃子！',
      caption: '想一想支點在哪裡，施力臂和抗力臂誰比較長？',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 84', role: 'img', 'aria-label': '工具分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 64, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 48, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '先找支點 → 比較施力臂與抗力臂長短'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'save', label: '省力槓桿' },
            { id: 'cost', label: '費力槓桿' },
            { id: 'eq', label: '等臂槓桿' },
          ],
          items: [
            { id: 'l1', text: '開瓶器', categoryId: 'save', feedbackCorrect: '對！手握長柄施力臂大於抗力臂。' },
            { id: 'l2', text: '獨輪車', categoryId: 'save', feedbackCorrect: '答對！支點在前輪，重物在中間。' },
            { id: 'l3', text: '麵包夾', categoryId: 'cost', feedbackCorrect: '沒錯！施力在中間，靈活好夾取。' },
            { id: 'l4', text: '長竹筷子', categoryId: 'cost', feedbackCorrect: '對！小幅移動手指就能大範圍夾菜。' },
            { id: 'l5', text: '天平', categoryId: 'eq', feedbackCorrect: '對！左右兩臂等長。' },
            { id: 'l6', text: '等臂翹翹板', categoryId: 'eq', feedbackCorrect: '全對！支點在正中央。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
