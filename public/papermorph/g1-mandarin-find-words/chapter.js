(function () {
  'use strict';

  function renderPictureHunt(stageEl, controlsEl, ctx) {
    ctx.primitives.createHotspotScene(stageEl, controlsEl, {
      ariaLabel: '公園繪本找一找象形字',
      viewBox: '0 0 640 275',
      setZhuyinText: ctx.setZhuyinText,
      initialId: 'sun',
      renderScene: function (svg, s) {
        // Bright sky & hill picture-book scene
        svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 259, rx: 16, fill: '#fef9c3', stroke: '#fde047', 'stroke-width': 2 }));
        svg.appendChild(s.svgEl('rect', { x: 10, y: 155, width: 620, height: 110, rx: 14, fill: '#bbf7d0' }));

        // Sun (日)
        svg.appendChild(s.svgEl('circle', { cx: 120, cy: 76, r: 34, fill: '#fb923c', stroke: '#ea580c', 'stroke-width': 3 }));
        svg.appendChild(s.svgEl('text', { x: 120, y: 132, 'text-anchor': 'middle', fill: '#9a3412', 'font-size': 15, 'font-weight': 900 }, '太陽「日」'));

        // Crescent Moon (月) on right sky
        svg.appendChild(s.svgEl('circle', { cx: 516, cy: 74, r: 30, fill: '#facc15', stroke: '#ca8a04', 'stroke-width': 2.5 }));
        svg.appendChild(s.svgEl('circle', { cx: 528, cy: 68, r: 24, fill: '#fef9c3' }));
        svg.appendChild(s.svgEl('text', { x: 516, y: 126, 'text-anchor': 'middle', fill: '#854d0e', 'font-size': 15, 'font-weight': 900 }, '彎月「月」'));

        // Big Tree (木)
        svg.appendChild(s.svgEl('rect', { x: 222, y: 150, width: 26, height: 68, rx: 6, fill: '#92400e' }));
        svg.appendChild(s.svgEl('circle', { cx: 235, cy: 130, r: 42, fill: '#22c55e', stroke: '#15803d', 'stroke-width': 2.5 }));
        svg.appendChild(s.svgEl('text', { x: 235, y: 240, 'text-anchor': 'middle', fill: '#14532d', 'font-size': 15, 'font-weight': 900 }, '大樹「木」'));

        // River (水)
        svg.appendChild(s.svgEl('path', {
          d: 'M 366 178 Q 418 152 468 182 T 566 184 L 566 226 Q 498 238 446 216 T 366 218 Z',
          fill: '#38bdf8',
          stroke: '#0284c7',
          'stroke-width': 2.5,
        }));
        svg.appendChild(s.svgEl('text', { x: 462, y: 252, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, '小河「水」'));
      },
      hotspots: [
        {
          id: 'sun',
          label: '太陽「日」',
          badge: '日',
          x: 120,
          y: 76,
          title: '日（ㄖˋ）：圓圓的太陽',
          body: '「日」長得像太陽，跟太陽或日子有關。語詞有：日出、生日。',
        },
        {
          id: 'tree',
          label: '大樹「木」',
          badge: '木',
          x: 235,
          y: 130,
          title: '木（ㄇㄨˋ）：高高的大樹',
          body: '「木」長得像有樹枝和樹根的樹。語詞有：樹木、木頭。',
        },
        {
          id: 'water',
          label: '小河「水」',
          badge: '水',
          x: 454,
          y: 196,
          title: '水（ㄕㄨㄟˇ）：流動的小河',
          body: '「水」像流動的水花，寫在左邊常變成「氵」。語詞有：河水、開水。',
        },
        {
          id: 'moon',
          label: '彎月「月」',
          badge: '月',
          x: 516,
          y: 74,
          title: '月（ㄩㄝˋ）：彎彎的月亮',
          body: '「月」長得像天上的彎月亮。語詞有：月亮、一月。',
        },
      ],
    });
  }

  function renderRadicalMorph(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 230', role: 'img', 'aria-label': '部首變身好朋友遊戲' });
    stageEl.appendChild(svg);

    var families = {
      sun: {
        head: '「日」字家族：都和太陽、時間有關！',
        color: '#f59e0b',
        bg: '#fffbeb',
        chars: [
          { ch: '早', word: '早上' },
          { ch: '明', word: '明天' },
          { ch: '晴', word: '晴天' },
        ],
      },
      tree: {
        head: '「木」字家族：都和大樹、木頭有關！',
        color: '#16a34a',
        bg: '#f0fdf4',
        chars: [
          { ch: '林', word: '樹林' },
          { ch: '森', word: '森林' },
          { ch: '樹', word: '大樹' },
        ],
      },
      water: {
        head: '「水（氵）」字家族：都和水有關！',
        color: '#0284c7',
        bg: '#e0f2fe',
        chars: [
          { ch: '河', word: '小河' },
          { ch: '湖', word: '湖水' },
          { ch: '海', word: '大海' },
        ],
      },
    };

    function draw(key) {
      var f = families[key];
      s.clearEl(svg);
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 214, rx: 16, fill: f.bg, stroke: f.color, 'stroke-width': 2.5 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 16, 'font-weight': 900 }, f.head));

      for (var i = 0; i < f.chars.length; i += 1) {
        var cx = 54 + i * 188;
        svg.appendChild(s.svgEl('rect', { x: cx, y: 68, width: 156, height: 126, rx: 18, fill: '#ffffff', stroke: f.color, 'stroke-width': 2.5 }));
        svg.appendChild(s.svgEl('text', { x: cx + 78, y: 132, 'text-anchor': 'middle', fill: f.color, 'font-size': 48, 'font-weight': 900 }, f.chars[i].ch));
        svg.appendChild(s.svgEl('text', { x: cx + 78, y: 172, 'text-anchor': 'middle', fill: '#334155', 'font-size': 18, 'font-weight': 900 }, f.chars[i].word));
      }
    }

    p.createExperimentToggle(controlsEl, {
      label: '選擇想變身的部首',
      initial: 'sun',
      options: [
        { label: '日字家族', value: 'sun' },
        { label: '木字家族', value: 'tree' },
        { label: '水部家族', value: 'water' },
      ],
      onChange: draw,
    });
  }

  function renderRiVsMu(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 245', role: 'img', 'aria-label': '日和目筆畫比較圖' });
    stageEl.appendChild(svg);

    function draw(mode) {
      s.clearEl(svg);
      var isRi = mode === 'ri';
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 229, rx: 16, fill: isRi ? '#fffbeb' : '#f0f9ff', stroke: isRi ? '#f59e0b' : '#0284c7', 'stroke-width': 2.5 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 17, 'font-weight': 900 }, isRi ? '「日」裡面只有 1 橫！和太陽、日子有關' : '「目」裡面有 2 橫！和眼睛有關'));

      // Big schematic glyph box
      var bx = 96;
      var by = 68;
      var bw = 128;
      var bh = 136;
      svg.appendChild(s.svgEl('rect', { x: bx, y: by, width: bw, height: bh, rx: 8, fill: '#ffffff', stroke: '#0f172a', 'stroke-width': 8 }));
      if (isRi) {
        svg.appendChild(s.svgEl('line', { x1: bx, y1: by + 68, x2: bx + bw, y2: by + 68, stroke: '#ea580c', 'stroke-width': 10 }));
      } else {
        svg.appendChild(s.svgEl('line', { x1: bx, y1: by + 46, x2: bx + bw, y2: by + 46, stroke: '#0284c7', 'stroke-width': 10 }));
        svg.appendChild(s.svgEl('line', { x1: bx, y1: by + 90, x2: bx + bw, y2: by + 90, stroke: '#0284c7', 'stroke-width': 10 }));
      }

      svg.appendChild(s.svgEl('rect', { x: 266, y: 74, width: 324, height: 124, rx: 16, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 2 }));
      var lines = isRi
        ? ['記住口訣：太陽只有 1 條線！', '例詞：日出、生日、今日', '數一數中間：只有 1 橫']
        : ['記住口訣：眼睛上下 2 條線！', '例詞：目光、題目、節目', '數一數中間：一共有 2 橫'];
      for (var i = 0; i < lines.length; i += 1) {
        svg.appendChild(s.svgEl('text', { x: 292, y: 112 + i * 32, fill: '#0f172a', 'font-size': 16, 'font-weight': 900 }, lines[i]));
      }
    }

    p.createExperimentToggle(controlsEl, {
      label: '比一比「日」和「目」',
      initial: 'ri',
      options: [
        { label: '看「日」（中間 1 橫）', value: 'ri' },
        { label: '看「目」（中間 2 橫）', value: 'mu' },
      ],
      onChange: draw,
    });
  }

  function renderCheckpoint(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var tip = p.el('div', { className: 'exp-stat-card' });
    var tipText = p.el('div', { className: 'exp-stat-label' });
    ctx.setZhuyinText(tipText, 'cp-g1-tip', '看一看每個詞裡面藏著「日」、「木」還是「目」？');
    tip.appendChild(tipText);
    stageEl.appendChild(tip);

    p.createTapOrDragClassifier(controlsEl, {
      hintText: '請點選或拖曳下面 6 個語詞卡片，放進對應的字籃：',
      completeText: '你好棒！6 個語詞全部分對了，已解鎖 +10 XP！',
      setZhuyinText: ctx.setZhuyinText,
      categories: [
        { id: 'ri', label: '日（太陽與日子）' },
        { id: 'mu-tree', label: '木（大樹與木頭）' },
        { id: 'mu-eye', label: '目（眼睛相關）' },
      ],
      items: [
        {
          id: 'w1',
          text: '日出',
          categoryId: 'ri',
          feedbackCorrect: '答對了！「日出」裡面有太陽的「日」。',
          feedbackRetry: '再看一次「日出」，第一個字只有 1 橫喔！',
        },
        {
          id: 'w2',
          text: '生日',
          categoryId: 'ri',
          feedbackCorrect: '答對了！「生日」裡面有日子的「日」。',
          feedbackRetry: '「生日」和日子有關，要放哪一籃呢？',
        },
        {
          id: 'w3',
          text: '樹木',
          categoryId: 'mu-tree',
          feedbackCorrect: '答對了！「樹木」裡面有大樹的「木」。',
          feedbackRetry: '找一找「樹木」裡面的「木」字喔！',
        },
        {
          id: 'w4',
          text: '木頭',
          categoryId: 'mu-tree',
          feedbackCorrect: '答對了！「木頭」裡面有「木」。',
          feedbackRetry: '「木頭」的第一個字就是「木」喔！',
        },
        {
          id: 'w5',
          text: '目光',
          categoryId: 'mu-eye',
          feedbackCorrect: '答對了！「目光」裡面有 2 橫的「目」。',
          feedbackRetry: '數一數「目」裡面有幾橫？是眼睛的「目」喔！',
        },
        {
          id: 'w6',
          text: '題目',
          categoryId: 'mu-eye',
          feedbackCorrect: '答對了！「題目」裡面有 2 橫的「目」。',
          feedbackRetry: '看看「題目」的第二個字，裡面有 2 橫喔！',
        },
      ],
      onAttempt: ctx.notifyCheckpointAttempt,
      onComplete: ctx.notifyCheckpointPassed,
    });
  }

  window.EduExplainerCore.mount({
    slug: 'g1-mandarin-find-words',
    badge: '一上國語 · 繪本找一找',
    title: '找一找：象形與部首遊戲',
    steps: [
      {
        id: 'picture-hunt',
        label: '公園找一找',
        title: '在公園畫裡找出 4 個象形字好朋友！',
        caption: '點一點圖上的圓點，看看日、木、水、月長得像什麼。',
        takeaway: '日像太陽、木像大樹、水像小河、月像月亮。',
        render: renderPictureHunt,
      },
      {
        id: 'radical-morph',
        label: '部首變身',
        title: '部首好朋友會變出好多新字！',
        caption: '點選不同家族按鈕，看看它們怎麼變身成新語詞。',
        takeaway: '記住部首的意思，就能更快認識新國字。',
        render: renderRadicalMorph,
      },
      {
        id: 'ri-vs-mu',
        label: '日和目比一比',
        title: '中間是 1 橫還是 2 橫？',
        caption: '切換看「日」和「目」，數清楚中間有幾條線就不會寫錯！',
        takeaway: '「日」中間 1 橫（日出、生日）；「目」中間 2 橫（目光、題目）。',
        render: renderRiVsMu,
      },
    ],
    checkpoint: {
      id: 'cp-find-words',
      label: '找詞小挑戰',
      title: '把 6 張語詞卡片送回家',
      caption: '全部分對就能得到 +10 XP，準備去闖關囉！',
      render: renderCheckpoint,
    },
  });
})();
