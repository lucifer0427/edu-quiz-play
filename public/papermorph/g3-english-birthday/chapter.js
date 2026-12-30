(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g3-english-birthday',
    badge: '三上英語 · 旗艦互動解說',
    title: 'Unit 1 The Birthday Party',
    steps: [
      {
        id: 'greet',
        label: '問年齡句型',
        title: 'Happy birthday! 與 How old are you?',
        caption: '祝別人生日快樂說「Happy birthday!」；想知道對方幾歲，要問「How old are you?」。',
        takeaway: '回答年齡：I am 8. 或 I\'m eight.（也可以說 I\'m eight years old.）',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '生日派對對話' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '點選切換對話並朗讀',
            initial: 'ask',
            options: [
              { value: 'hb', label: 'Happy birthday!' },
              { value: 'ask', label: 'How old are you?' },
              { value: 'ans', label: 'I\'m nine.' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var en = v === 'hb' ? 'Happy birthday!' : v === 'ask' ? 'How old are you?' : 'I\'m nine.';
              var zh = v === 'hb' ? '生日快樂！' : v === 'ask' ? '你幾歲了？' : '我九歲。';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f5f3ff', stroke: '#c4b5fd', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 84, 'text-anchor': 'middle', fill: '#4c1d95', 'font-size': 30, 'font-weight': 900 }, en));
              svg.appendChild(svgEl('text', { x: 320, y: 130, 'text-anchor': 'middle', fill: '#6d28d9', 'font-size': 18, 'font-weight': 800 }, zh));
            },
          });
          var speakBtn = ctx.primitives.el('button', { type: 'button', className: 'exp-btn exp-btn-violet' }, '🔊 聽英文朗讀：How old are you?');
          speakBtn.addEventListener('click', function () {
            ctx.bridge.sfx.tap();
            ctx.bridge.speak('Happy birthday! How old are you? I am nine.');
          });
          controlsEl.appendChild(speakBtn);
        },
      },
      {
        id: 'numbers',
        label: '數字 1–10',
        title: '滑動蠟燭數，認識英文數字 1 到 10！',
        caption: '蛋糕上有幾根蠟燭，就用對應的英文數字回答喔！',
        takeaway: '特別記熟拼法：five (5)、six (6)、seven (7)、eight (8)、nine (9)、ten (10)。',
        render: function (stageEl, controlsEl, ctx) {
          var words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '生日蛋糕蠟燭計數' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整生日蠟燭數量（1–10）',
            min: 1,
            max: 10,
            step: 1,
            initial: 8,
            format: function (n) { return n + ' → ' + words[Math.round(n)]; },
            onChange: function (nVal) {
              clearEl(svg);
              var n = Math.round(nVal);
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 160, y: 126, width: 320, height: 48, rx: 12, fill: '#fb7185' }));
              for (var i = 0; i < n; i += 1) {
                var cx = 320 - ((n - 1) * 26) / 2 + i * 26;
                svg.appendChild(svgEl('rect', { x: cx - 5, y: 86, width: 10, height: 40, rx: 3, fill: '#38bdf8' }));
                svg.appendChild(svgEl('circle', { cx: cx, cy: 78, r: 6, fill: '#facc15' }));
              }
              svg.appendChild(svgEl('text', { x: 320, y: 50, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 22, 'font-weight': 900 },
                'I\'m ' + words[n] + '!（' + n + ' 歲）'));
            },
          });
        },
      },
      {
        id: 'gift',
        label: '送禮與道謝',
        title: 'This is for you. → Thank you!',
        caption: '送禮物給朋友時說「This is for you.」，收到禮物要有禮貌地回應「Thank you!」。',
        takeaway: '也可以搭配回答：You\'re welcome.（不客氣！）',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 160', role: 'img', 'aria-label': '送禮物禮貌對話' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 136, rx: 16, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 22, 'font-weight': 900 }, 'This is for you.（這是給你的。）'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#047857', 'font-size': 22, 'font-weight': 900 }, 'Thank you!（謝謝你！）'),
          ]));
        },
      },
      {
        id: 'how-vs-what',
        label: '分辨問句',
        title: '別搞混：How old vs. What\'s your name?',
        caption: '聽到 How old 是問「幾歲」；聽到 What\'s your name 是問「名字」。',
        takeaway: '關鍵字配對：old → 年齡數字；name → 人名。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '英文問句對照' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 185, y: 66, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 }, 'How old are you?'),
            svgEl('text', { x: 185, y: 104, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 15, 'font-weight': 800 }, '問年齡 → I\'m eight.'),
            svgEl('text', { x: 460, y: 66, 'text-anchor': 'middle', fill: '#5b21b6', 'font-size': 18, 'font-weight': 900 }, 'What\'s your name?'),
            svgEl('text', { x: 460, y: 104, 'text-anchor': 'middle', fill: '#6d28d9', 'font-size': 15, 'font-weight': 800 }, '問名字 → I\'m Amy.'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'en-clf',
      label: '對話配對',
      title: '把句子放進「祝賀／送禮」、「問年齡」或「回答年齡」籃子！',
      caption: '認識生日派對最實用的英文句子！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '英語分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f5f3ff', stroke: '#c4b5fd', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#4c1d95', 'font-size': 16, 'font-weight': 900 }, '看問號和關鍵字，找出每句英文的用途！'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'greet', label: '祝賀／送禮' },
            { id: 'ask', label: '詢問年齡' },
            { id: 'ans', label: '回答年齡' },
          ],
          items: [
            { id: 'en1', text: 'Happy birthday!', categoryId: 'greet', feedbackCorrect: 'Good! 生日快樂。' },
            { id: 'en2', text: 'This is for you.', categoryId: 'greet', feedbackCorrect: 'Nice! 這是送給你的。' },
            { id: 'en3', text: 'How old are you?', categoryId: 'ask', feedbackCorrect: 'Yes! 這句用來問你幾歲。' },
            { id: 'en4', text: 'I\'m seven.', categoryId: 'ans', feedbackCorrect: 'Great! 我七歲。' },
            { id: 'en5', text: 'I am ten years old.', categoryId: 'ans', feedbackCorrect: 'Awesome! 我十歲。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
