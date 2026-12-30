(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g4-math-angles',
    badge: '四上數學 · 旗艦互動解說',
    title: '第3章 角度',
    steps: [
      {
        id: 'angle-slider',
        label: '角度分類',
        title: '轉動角的張開程度，認識銳角、直角與鈍角',
        caption: '小於 90° 是銳角，剛好 90° 是直角，介於 90° 和 180° 是鈍角，180° 是平角，360° 是周角！',
        takeaway: '直角 90°、平角 180°（＝ 2 個直角）、周角 360°（＝ 4 個直角）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 220', role: 'img', 'aria-label': '角度變化實驗' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整角度（度）',
            min: 15,
            max: 180,
            step: 15,
            initial: 90,
            format: function (d) {
              var k = d < 90 ? '銳角' : d === 90 ? '直角' : d < 180 ? '鈍角' : '平角';
              return d + '°（' + k + '）';
            },
            presets: [
              { label: '銳角 45°', value: 45 },
              { label: '直角 90°', value: 90 },
              { label: '鈍角 135°', value: 135 },
              { label: '平角 180°', value: 180 },
            ],
            onChange: function (deg) {
              clearEl(svg);
              var d = Math.round(deg);
              var kind = d < 90 ? '銳角（＜ 90°）' : d === 90 ? '直角（＝ 90°）' : d < 180 ? '鈍角（90°～180°）' : '平角（＝ 180°）';
              var color = d < 90 ? '#059669' : d === 90 ? '#0284c7' : d < 180 ? '#f59e0b' : '#7c3aed';
              var ox = 320;
              var oy = 175;
              var len = 130;
              var rad = (180 - d) * Math.PI / 180;
              var tx = ox + Math.cos(rad) * len;
              var ty = oy - Math.sin(rad) * len;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 196, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('line', { x1: ox, y1: oy, x2: ox - len, y2: oy, stroke: '#0f172a', 'stroke-width': 5, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('line', { x1: ox, y1: oy, x2: tx, y2: ty, stroke: color, 'stroke-width': 5, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('circle', { cx: ox, cy: oy, r: 7, fill: color }));
              svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: color, 'font-size': 20, 'font-weight': 900 }, d + '° — ' + kind));
            },
          });
        },
      },
      {
        id: 'protractor',
        label: '量角器口訣',
        title: '量角時為什麼常不小心讀錯圈？',
        caption: '一定要把頂點對準中心點，並從「另一條邊對到的 0° 線那一圈」開始讀刻度！',
        takeaway: '量完順手檢查：這看起來是銳角還是鈍角？數字合理嗎？',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '量角器內外圈提醒' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較讀法',
            initial: 'ok',
            options: [
              { value: 'ok', label: '✅ 看 0° 起算圈（60°）' },
              { value: 'err', label: '❌ 讀錯外圈（120°）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var ok = v === 'ok';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: ok ? '#ecfdf5' : '#fff1f2', stroke: ok ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 80, 'text-anchor': 'middle', fill: ok ? '#065f46' : '#9f1239', 'font-size': 22, 'font-weight': 900 },
                ok ? '開口明顯比直角小 → 一定是 60° 銳角！' : '120° 是鈍角，但這個角比直角還小，讀錯圈囉！'));
              svg.appendChild(svgEl('text', { x: 320, y: 126, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 }, '先目測「銳角還是鈍角」，能避開 90% 量角失誤！'));
            },
          });
        },
      },
      {
        id: 'clock-rotate',
        label: '順時針旋轉',
        title: '鐘面每走一大格是 30 度！',
        caption: '一圈 360° 平分成 12 大格，所以 360° ÷ 12 ＝ 30°。順時針是 12 → 1 → 2 → 3。',
        takeaway: '從 12 順時針轉到 3：走 3 大格 ＝ 90°（直角）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 215', role: 'img', 'aria-label': '鐘面旋轉角計算' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '從 12 順時針走幾大格？',
            min: 1,
            max: 12,
            step: 1,
            initial: 3,
            format: function (n) { return n + ' 大格 ＝ ' + (n * 30) + '°'; },
            onChange: function (n) {
              clearEl(svg);
              var steps = Math.round(n);
              var deg = steps * 30;
              var cx = 210;
              var cy = 110;
              var r = 80;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('circle', { cx: cx, cy: cy, r: r, fill: '#fff', stroke: '#0284c7', 'stroke-width': 5 }));
              svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx, y2: cy - 60, stroke: '#94a3b8', 'stroke-width': 5, 'stroke-linecap': 'round' }));
              var ang = (deg - 90) * Math.PI / 180;
              svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx + Math.cos(ang) * 60, y2: cy + Math.sin(ang) * 60, stroke: '#e11d48', 'stroke-width': 6, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('text', { x: 455, y: 98, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 26, 'font-weight': 900 }, steps + ' × 30° ＝ ' + deg + '°'));
              svg.appendChild(svgEl('text', { x: 455, y: 136, 'text-anchor': 'middle', fill: '#475569', 'font-size': 15, 'font-weight': 800 }, '順時針轉到數字 ' + steps));
            },
          });
        },
      },
      {
        id: '3d-hint',
        label: '立體旋轉',
        title: '從平面到立體：對稱摺疊與旋轉觀察',
        caption: '平角 180° 像一本攤開的書，周角 360° 則像轉一整圈回到原位！',
        takeaway: '想更清楚觀察立體角度，隨時可以點右上角「切回簡潔卡片版」體驗 3D 旋轉模型。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '立體角度小提示' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 140, rx: 16, fill: '#eef2ff', stroke: '#a5b4fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#312e81', 'font-size': 20, 'font-weight': 900 }, '1 個平角 ＝ 2 個直角 ｜ 1 個周角 ＝ 4 個直角'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#4338ca', 'font-size': 15, 'font-weight': 800 }, '角度大小只跟「兩邊張開的程度」有關，跟邊畫多長無關！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'angle-clf',
      label: '角度分類',
      title: '把每個角度放進「銳角」、「直角」或「鈍角」籃子！',
      caption: '記住標準：＜90° 銳角、＝90° 直角、90°～180° 鈍角。',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 80', role: 'img', 'aria-label': '分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 60, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '比 90° 小 → 銳角 ｜ 剛好 90° → 直角 ｜ 90°～180° → 鈍角'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'acute', label: '銳角' },
            { id: 'right', label: '直角' },
            { id: 'obtuse', label: '鈍角' },
          ],
          items: [
            { id: 'an1', text: '35°', categoryId: 'acute', feedbackCorrect: '對！35° 小於 90°。' },
            { id: 'an2', text: '89°', categoryId: 'acute', feedbackCorrect: '答對！就算只差 1°，89° 還是銳角。' },
            { id: 'an3', text: '90°（鐘面 3 點）', categoryId: 'right', feedbackCorrect: '沒錯！3 大格 ＝ 90° 直角。' },
            { id: 'an4', text: '120°（鐘面 4 點）', categoryId: 'obtuse', feedbackCorrect: '對！4 大格 ＝ 120° 鈍角。' },
            { id: 'an5', text: '150°（鐘面 5 點）', categoryId: 'obtuse', feedbackCorrect: '全對！5 大格 ＝ 150° 鈍角。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
