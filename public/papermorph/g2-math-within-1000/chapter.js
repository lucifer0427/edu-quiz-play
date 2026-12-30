(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g2-math-within-1000',
    badge: '二下數學 · 旗艦互動解說',
    title: '第1章 1000 以內的數',
    steps: [
      {
        id: 'ten-hundreds',
        label: '10個百＝1000',
        title: '滿 10 個十換 1 個百，滿 10 個百換 1 個千！',
        caption: '認識四位數 1000：它就是 10 個一百合起來，千位是 1，後面跟著三個 0。',
        takeaway: '10 個一 ＝ 10；10 個十 ＝ 100；10 個百 ＝ 1000。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '百位積木累進到1000' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整百元鈔票張數（1～10 張）',
            min: 1,
            max: 10,
            step: 1,
            initial: 5,
            format: function (n) { return n + ' 張一百 ＝ ' + (n * 100) + (n === 10 ? '（就是 1000！）' : ''); },
            onChange: function (nVal) {
              clearEl(svg);
              var n = Math.round(nVal);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: n === 10 ? '#ecfdf5' : '#f8fafc', stroke: n === 10 ? '#34d399' : '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 22, 'font-weight': 900 },
                n + ' 個百 ＝ ' + (n * 100) + (n === 10 ? '（滿 10 進 1 個千！）' : '')));
              for (var i = 0; i < n; i += 1) {
                svg.appendChild(svgEl('rect', {
                  x: 42 + i * 56,
                  y: 84,
                  width: 48,
                  height: 68,
                  rx: 8,
                  fill: n === 10 ? '#059669' : '#38bdf8',
                  stroke: '#ffffff',
                  'stroke-width': 2,
                }));
                svg.appendChild(svgEl('text', { x: 42 + i * 56 + 24, y: 124, 'text-anchor': 'middle', fill: '#fff', 'font-size': 13, 'font-weight': 900 }, '100'));
              }
            },
          });
        },
      },
      {
        id: 'carry-tens',
        label: '十位進位',
        title: '有 3 個百、14 個十、6 個一，是多少？',
        caption: '十位超過 10 個十要進位！10 個十換 1 個百，變成 4 個百、剩下 4 個十、6 個一 → 446！',
        takeaway: '進位口訣：滿 10 個十 → 換 1 個百，剩下的十留在十位。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '滿十進一示範' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '切換進位前後',
            initial: 'before',
            options: [
              { value: 'before', label: '進位前：3百 14十 6一' },
              { value: 'after', label: '進位後：4百 4十 6一' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var after = v === 'after';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: after ? '#ecfdf5' : '#fffbeb', stroke: after ? '#34d399' : '#fbbf24', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 84, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 24, 'font-weight': 900 },
                after ? '446（把 10 個十換成 1 個百！）' : '14 個十太多了，要把 10 個十進位到百位'));
              svg.appendChild(svgEl('text', { x: 320, y: 128, 'text-anchor': 'middle', fill: '#334155', 'font-size': 16, 'font-weight': 800 }, '300 ＋ 140 ＋ 6 ＝ 446'));
            },
          });
        },
      },
      {
        id: 'read-num',
        label: '讀數與比大小',
        title: '509 和 590 誰比較大？',
        caption: '百位都是 5，接著比十位：0 ＜ 9，所以 509 ＜ 590！',
        takeaway: '509 讀作五百零九；590 讀作五百九十。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '比較 509 與 590' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 26, 'font-weight': 900 }, '509 ＜ 590'),
            svgEl('text', { x: 320, y: 110, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '百位相同（都是 5），比十位：0 ＜ 9！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'n1k-clf',
      label: '進位配對',
      title: '把算式組合放進「小於 500」或「大於等於 500」籃子！',
      caption: '先把十位滿 10 的換成百位再判斷喔！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '10 個十 ＝ 100，合起來再比 500 大小！'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'lt500', label: '比 500 小' },
            { id: 'ge500', label: '500 或更大' },
          ],
          items: [
            { id: 'k1', text: '3 個百 ＋ 14 個十（440）', categoryId: 'lt500', feedbackCorrect: '對！440 小於 500。' },
            { id: 'k2', text: '4 個百 ＋ 9 個十（490）', categoryId: 'lt500', feedbackCorrect: '答對！還差 10 才到 500。' },
            { id: 'k3', text: '4 個百 ＋ 10 個十', categoryId: 'ge500', feedbackCorrect: '超棒！10 個十換 1 個百 ＝ 500！' },
            { id: 'k4', text: '5 個百 ＋ 12 個十', categoryId: 'ge500', feedbackCorrect: '全對！合起來是 620。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
