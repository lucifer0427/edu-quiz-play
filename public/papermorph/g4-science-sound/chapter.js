(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g4-science-sound',
    badge: '四上自然 · 旗艦互動解說',
    title: '聲音的產生（振動實驗室）',
    steps: [
      {
        id: 'amp-lab',
        label: '振幅與大小聲',
        title: '拉動敲擊力度，觀察波形振幅變化！',
        caption: '物體「振動幅度越大」，發出聲音就越大聲；停止振動時，聲音也會立刻消失。',
        takeaway: '用力敲鼓 → 鼓面跳動高（振幅大）→ 聲音響亮大聲。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '聲波振幅實驗' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整敲鼓力度（振動幅度）',
            min: 10,
            max: 64,
            step: 6,
            initial: 28,
            format: function (a) { return '振幅 ' + Math.round(a) + (a >= 46 ? '（大聲！）' : a >= 28 ? '（中等音量）' : '（小聲）'); },
            presets: [
              { label: '輕輕敲', value: 16 },
              { label: '普通敲', value: 34 },
              { label: '用力敲', value: 58 },
            ],
            onChange: function (amp) {
              clearEl(svg);
              var pts = [];
              for (var x = 48; x <= 592; x += 6) {
                pts.push(x + ',' + Math.round(115 + Math.sin((x - 48) / 22) * amp));
              }
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('line', { x1: 48, y1: 115, x2: 592, y2: 115, stroke: '#cbd5e1', 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
              svg.appendChild(svgEl('polyline', { fill: 'none', stroke: '#7c3aed', 'stroke-width': 4, points: pts.join(' ') }));
              svg.appendChild(svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#5b21b6', 'font-size': 17, 'font-weight': 900 },
                amp >= 46 ? '振幅很大 → 聲音響亮！' : '振幅越小 → 聲音越輕柔'));
            },
          });
        },
      },
      {
        id: 'proof-vib',
        label: '看見振動',
        title: '音叉看起來靜止沒動，真的沒有振動嗎？',
        caption: '不是喔！只是振動太快、幅度太小，眼睛看不出來。輕碰水面就會濺起水花證明它在振動！',
        takeaway: '想把微細振動「變明顯」：鼓面放綠豆、音叉碰水面、手摸喉嚨感受聲帶。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '振動顯像實驗' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '選擇觀察方法',
            initial: 'drum',
            options: [
              { value: 'drum', label: '鼓面撒綠豆' },
              { value: 'fork', label: '音叉碰水面' },
              { value: 'throat', label: '輕摸喉嚨發聲' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var msg = v === 'drum' ? '敲鼓時綠豆跟著上下跳動 → 證明鼓面在振動！'
                : v === 'fork' ? '發聲音叉碰水面濺起水花 → 證明音叉高速振動中！'
                : '發出「啊～」時手指感到震震的 → 聲帶正在振動！';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f5f3ff', stroke: '#c4b5fd', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 98, 'text-anchor': 'middle', fill: '#4c1d95', 'font-size': 19, 'font-weight': 900 }, msg));
            },
          });
        },
      },
      {
        id: 'stop-sound',
        label: '停止振動',
        title: '用手按住正在響的三角鐵，會發生什麼事？',
        caption: '手一按住，物體馬上停止振動，聲音就在那一瞬間立刻停止！',
        takeaway: '沒有振動就沒有聲音（發聲與振動同時開始、同時結束）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '停止振動概念' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 20, 'font-weight': 900 }, '物體振動 ⟺ 產生聲音'),
            svgEl('text', { x: 320, y: 106, 'text-anchor': 'middle', fill: '#047857', 'font-size': 16, 'font-weight': 800 }, '用手握住發聲中的鈴鐺或三角鐵 → 振動停止 → 聲音立刻消失'),
          ]));
        },
      },
      {
        id: 'medium',
        label: '傳播介質',
        title: '聲音可以在空氣、水、固體中傳播嗎？',
        caption: '可以！但必須依靠物質（介質）振動傳遞，真空沒有空氣就聽不到聲音。',
        takeaway: '聽診器、紙杯傳聲筒利用固體傳聲，非常清楚喔。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '傳播介質提醒' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 20, 'font-weight': 900 }, '空氣（氣體）、水（液體）、桌面（固體）都能傳聲'),
            svgEl('text', { x: 320, y: 106, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '把耳朵貼在課桌上輕敲另一端，聽起來特別大聲！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'snd-clf',
      label: '發聲部位配對',
      title: '分一分！這些樂器是靠「空氣柱」、「琴弦」還是「膜片」振動發聲？',
      caption: '把 6 種樂器放進它們的主要發聲構造籃子！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f5f3ff', stroke: '#c4b5fd', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#4c1d95', 'font-size': 16, 'font-weight': 900 }, '吹氣 → 空氣柱 ｜ 撥拉 → 琴弦 ｜ 拍打鼓面 → 膜片'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'air', label: '空氣柱振動' },
            { id: 'string', label: '琴弦振動' },
            { id: 'membrane', label: '膜片振動' },
          ],
          items: [
            { id: 'sn1', text: '直笛', categoryId: 'air', feedbackCorrect: '對！直笛靠管內空氣柱振動發聲。' },
            { id: 'sn2', text: '長笛', categoryId: 'air', feedbackCorrect: '答對！吹氣讓空氣柱振動。' },
            { id: 'sn3', text: '烏克麗麗', categoryId: 'string', feedbackCorrect: '沒錯！撥動琴弦發聲。' },
            { id: 'sn4', text: '小提琴', categoryId: 'string', feedbackCorrect: '對！拉動琴弦振動。' },
            { id: 'sn5', text: '大鼓', categoryId: 'membrane', feedbackCorrect: '對！敲擊繃緊的鼓皮膜片。' },
            { id: 'sn6', text: '鈴鼓鼓面', categoryId: 'membrane', feedbackCorrect: '全對！鼓面振動產生鼓聲。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
