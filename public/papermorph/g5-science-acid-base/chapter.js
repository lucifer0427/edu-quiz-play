(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g5-science-acid-base',
    badge: '五上自然 · 旗艦互動解說',
    title: '2. 水溶液的酸鹼性',
    steps: [
      {
        id: 'litmus-lab',
        label: '石蕊試紙',
        title: '把紅藍石蕊試紙放進不同溶液看看變色',
        caption: '酸使藍色石蕊變紅；鹼使紅色石蕊變藍；中性兩張試紙都不變色！',
        takeaway: '一定要同時測「紅、藍」兩張試紙，才不會把中性誤判成酸或鹼。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 215', role: 'img', 'aria-label': '石蕊試紙變色實驗' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '選擇要測試的水溶液',
            initial: 'acid',
            options: [
              { value: 'acid', label: '檸檬汁（酸性）' },
              { value: 'neutral', label: '純水／食鹽水（中性）' },
              { value: 'base', label: '小蘇打水（鹼性）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var redTip = v === 'base' ? '#2563eb' : '#e11d48';
              var blueTip = v === 'acid' ? '#e11d48' : '#2563eb';
              var title = v === 'acid' ? '酸性：藍試紙變紅，紅試紙不變' : v === 'base' ? '鹼性：紅試紙變藍，藍試紙不變' : '中性：紅、藍試紙都不變色！';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 }, title));
              svg.appendChild(svgEl('rect', { x: 185, y: 112, width: 270, height: 74, rx: 12, fill: '#bae6fd', opacity: '0.7' }));
              // 紅色試紙
              svg.appendChild(svgEl('rect', { x: 242, y: 66, width: 34, height: 60, fill: '#fb7185', stroke: '#9f1239', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 242, y: 126, width: 34, height: 34, fill: redTip, stroke: '#9f1239', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 259, y: 180, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 12, 'font-weight': 900 }, '紅試紙'));
              // 藍色試紙
              svg.appendChild(svgEl('rect', { x: 364, y: 66, width: 34, height: 60, fill: '#60a5fa', stroke: '#1e3a8a', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 364, y: 126, width: 34, height: 34, fill: blueTip, stroke: '#1e3a8a', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 381, y: 180, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 12, 'font-weight': 900 }, '藍試紙'));
            },
          });
        },
      },
      {
        id: 'cabbage-lab',
        label: '高麗菜汁',
        title: '天然酸鹼指示劑：紫色高麗菜汁變色表',
        caption: '紫色高麗菜汁遇到酸會變成紅或桃粉色，中性維持紫色，弱鹼呈藍綠，強鹼甚至偏黃！',
        takeaway: '天然指示劑也能用來區分酸鹼性，而且比石蕊試紙顏色變化更豐富。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '紫色高麗菜汁變色條' });
          stageEl.appendChild(svg);
          var colors = [
            { label: '強酸(白醋)', fill: '#e11d48', desc: '鮮紅 / 桃紅色' },
            { label: '中性(純水)', fill: '#7c3aed', desc: '維持原本紫色' },
            { label: '弱鹼(小蘇打)', fill: '#0d9488', desc: '藍綠色 / 青綠色' },
            { label: '強鹼(石灰水)', fill: '#eab308', desc: '偏黃色' },
          ];
          ctx.primitives.createSliderLab(controlsEl, {
            label: '滑動切換酸鹼強弱',
            min: 0,
            max: 3,
            step: 1,
            initial: 1,
            format: function (i) { return colors[Math.round(i)].label; },
            onChange: function (val) {
              clearEl(svg);
              var idx = Math.round(val);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              for (var i = 0; i < colors.length; i += 1) {
                var cx = 98 + i * 148;
                var sel = i === idx;
                svg.appendChild(svgEl('circle', { cx: cx, cy: 102, r: sel ? 42 : 30, fill: colors[i].fill, stroke: sel ? '#0f172a' : '#ffffff', 'stroke-width': sel ? 4 : 2 }));
                svg.appendChild(svgEl('text', { x: cx, y: 162, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 13, 'font-weight': 900 }, colors[i].label));
              }
              svg.appendChild(svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 17, 'font-weight': 900 },
                colors[idx].label + ' → ' + colors[idx].desc));
            },
          });
        },
      },
      {
        id: 'trap-one-strip',
        label: '檢驗陷阱',
        title: '只測一張「藍試紙沒變色」，能說是鹼性嗎？',
        caption: '不行！因為中性和鹼性都會讓藍色試紙維持藍色。',
        takeaway: '只測一張會誤判！必須再補測紅色試紙，變藍才是鹼性。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '單張試紙誤判說明' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '比較測試方式',
            initial: 'one',
            options: [
              { value: 'one', label: '只測藍試紙（沒變色）' },
              { value: 'both', label: '加測紅試紙（變藍）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var one = v === 'one';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: one ? '#fff1f2' : '#ecfdf5', stroke: one ? '#fda4af' : '#34d399', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 82, 'text-anchor': 'middle', fill: one ? '#9f1239' : '#065f46', 'font-size': 21, 'font-weight': 900 },
                one ? '無法判斷！可能是中性，也可能是鹼性' : '確定是鹼性！（紅變藍，藍維持藍）'));
              svg.appendChild(svgEl('text', { x: 320, y: 128, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 },
                one ? '純水跟小蘇打水都不會讓藍試紙變色。' : '兩張試紙交叉確認，科學實驗才嚴謹。'));
            },
          });
        },
      },
      {
        id: 'safety',
        label: '安全常識',
        title: '嚴禁亂混強酸清潔劑與漂白水！',
        caption: '打掃浴室時，若把鹽酸類清潔劑和漂白水混在一起，會產生有毒氣體，非常危險。',
        takeaway: '不明液體絕不可以用嘴巴嚐；聞氣味要用手輕輕搧聞。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 175', role: 'img', 'aria-label': '安全提醒圖示' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 150, rx: 16, fill: '#fff7ed', stroke: '#fdba74', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 62, 'text-anchor': 'middle', fill: '#9a3412', 'font-size': 22, 'font-weight': 900 }, '⚠️ 實驗室與居家安全三原則'),
            svgEl('text', { x: 320, y: 100, 'text-anchor': 'middle', fill: '#7c2d12', 'font-size': 16, 'font-weight': 800 }, '① 鹽酸清潔劑不可混漂白水（產生有毒氣體）'),
            svgEl('text', { x: 320, y: 132, 'text-anchor': 'middle', fill: '#7c2d12', 'font-size': 16, 'font-weight': 800 }, '② 不可任意碰觸或品嚐未知液體，須配戴護具'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'ab-clf',
      label: '酸鹼分類',
      title: '把常見水溶液放進「酸性」、「中性」或「鹼性」籃子！',
      caption: '回想石蕊試紙與生活經驗，把 6 個例子正確歸類。',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 80', role: 'img', 'aria-label': '分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 60, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '酸：藍變紅 ｜ 中：皆不變 ｜ 鹼：紅變藍'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'acid', label: '酸性' },
            { id: 'neutral', label: '中性' },
            { id: 'base', label: '鹼性' },
          ],
          items: [
            { id: 'a1', text: '白醋', categoryId: 'acid', feedbackCorrect: '對！白醋是常見酸性溶液。' },
            { id: 'a2', text: '檸檬汁', categoryId: 'acid', feedbackCorrect: '答對！檸檬汁能使藍試紙變紅。' },
            { id: 'a3', text: '食鹽水', categoryId: 'neutral', feedbackCorrect: '沒錯！食鹽水是中性。' },
            { id: 'a4', text: '糖水', categoryId: 'neutral', feedbackCorrect: '對！糖水不會讓石蕊試紙變色。' },
            { id: 'a5', text: '小蘇打水', categoryId: 'base', feedbackCorrect: '對！小蘇打水屬於弱鹼性。' },
            { id: 'a6', text: '肥皂水', categoryId: 'base', feedbackCorrect: '全對！肥皂水是鹼性，滑滑的。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
