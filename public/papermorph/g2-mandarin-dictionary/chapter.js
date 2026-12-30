(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g2-mandarin-dictionary',
    badge: '二上國語 · 旗艦互動解說',
    title: '查字典真簡單',
    steps: [
      {
        id: 'two-ways',
        label: '兩大法寶',
        title: '會念用注音，不會念用部首！',
        caption: '看到不確定意思但會念的字，用「注音符號查字法」；完全不會念的字，用「部首查字法」。',
        takeaway: '先問自己：「我會念這個字嗎？」馬上就知道該用哪一種方法。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '查字典兩大方法比較' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '模擬遇到一個字',
            initial: 'know',
            options: [
              { value: 'know', label: '我會念「橋」（ㄑㄧㄠˊ）' },
              { value: 'unknow', label: '我不會念「巷」' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var know = v === 'know';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: know ? '#e0f2fe' : '#fef3c7', stroke: know ? '#38bdf8' : '#fbbf24', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 78, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 22, 'font-weight': 900 },
                know ? '→ 用「注音符號查字法」最快！' : '→ 用「部首查字法」找出來！'));
              svg.appendChild(svgEl('text', { x: 320, y: 126, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 },
                know ? '依序找聲母 ㄑ → 韻母 ㄧㄠ → 二聲，馬上查到。' : '先找部首「己」（共 3 畫），再數剩下的筆畫！'));
            },
          });
        },
      },
      {
        id: 'radical-steps',
        label: '部首三步驟',
        title: '示範查「橋」字：部首減法口訣',
        caption: '① 找出部首「木」（4 畫）→ ② 數「剩下的筆畫」（喬 12 畫）→ ③ 去「木部 12 畫」找到「橋」。',
        takeaway: '特別小心：數筆畫是數「扣掉部首後」剩下的筆畫，不是總筆畫！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '部首查字三步驟' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '跟著點亮查字步驟',
            min: 1,
            max: 3,
            step: 1,
            initial: 1,
            format: function (s) { return '第 ' + Math.round(s) + ' / 3 步'; },
            onChange: function (val) {
              clearEl(svg);
              var step = Math.round(val);
              var msg = step === 1 ? '步驟 1：拆開「橋」→ 左邊是「木」部（4 畫）'
                : step === 2 ? '步驟 2：扣掉「木」，數右邊「喬」共 12 畫'
                : '步驟 3：翻到「木部 → 12 畫」，成功找到「橋」ㄑㄧㄠˊ！';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 205, y: 52, width: 96, height: 74, rx: 14, fill: step === 1 ? '#fde68a' : '#e0f2fe', stroke: '#0284c7', 'stroke-width': 3 }));
              svg.appendChild(svgEl('text', { x: 253, y: 102, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 42, 'font-weight': 900 }, '木'));
              svg.appendChild(svgEl('rect', { x: 335, y: 52, width: 96, height: 74, rx: 14, fill: step === 2 ? '#fde68a' : '#ffffff', stroke: '#94a3b8', 'stroke-width': 3 }));
              svg.appendChild(svgEl('text', { x: 383, y: 102, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 42, 'font-weight': 900 }, '喬'));
              svg.appendChild(svgEl('text', { x: 320, y: 158, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, msg));
            },
          });
        },
      },
      {
        id: 'stroke-trap',
        label: '常見陷阱',
        title: '為什麼總是在部首目錄找不到字？',
        caption: '最常見的原因是把「整字總筆畫」拿去查，忘記扣掉部首本身的筆畫喔！',
        takeaway: '口部「吃」：扣掉「口」3 畫，剩下「乞」3 畫，要查口部 3 畫。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '扣部首算筆畫示範' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 140, rx: 16, fill: '#fff1f2', stroke: '#fda4af', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#9f1239', 'font-size': 21, 'font-weight': 900 }, '「吃」總共 6 畫，但要查「口部 3 畫」！'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#881337', 'font-size': 16, 'font-weight': 800 }, '6 畫（總數）－ 3 畫（口部）＝ 3 畫（剩下筆畫）'),
          ]));
        },
      },
      {
        id: 'meaning',
        label: '選對解釋',
        title: '查到好幾個字義時怎麼選？',
        caption: '把不同的意思放回原來的句子唸唸看，通順合理的那個就是正確答案！',
        takeaway: '例詞「吃力」的「吃」，不是用嘴巴吞食物，而是「費力」的意思。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '多義字情境選讀' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 140, rx: 16, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 68, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 19, 'font-weight': 900 }, '① 吃蘋果：把食物放進口中吞下'),
            svgEl('text', { x: 320, y: 112, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 19, 'font-weight': 900 }, '② 走山路很吃力：耗費、費力的意思'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'dict-clf',
      label: '選法挑戰',
      title: '分類挑戰：這些字應該先用「注音查字」還是「部首查字」？',
      caption: '依情境判斷最適合的查字典方法。',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 80', role: 'img', 'aria-label': '查字典方法提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 60, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '會念 → 注音查字 ｜ 不會念 → 部首查字'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'zy', label: '用注音查字法' },
            { id: 'rad', label: '用部首查字法' },
          ],
          items: [
            { id: 'm1', text: '會念「ㄊㄢˋ ㄒㄧㄢˇ」想確認怎麼寫', categoryId: 'zy', feedbackCorrect: '對！知道讀音就用注音查。' },
            { id: 'm2', text: '看到完全不會念的國字「巷」', categoryId: 'rad', feedbackCorrect: '答對！不會念要用部首查。' },
            { id: 'm3', text: '會念「ㄅㄧㄝˊ」，想查別的意思', categoryId: 'zy', feedbackCorrect: '沒錯！用注音最快。' },
            { id: 'm4', text: '路牌上有個不認識的生字「矗」', categoryId: 'rad', feedbackCorrect: '正確！先找部首查筆畫。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
