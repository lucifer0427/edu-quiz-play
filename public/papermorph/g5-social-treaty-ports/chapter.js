(function () {
  'use strict';

  function drawTaiwanBase(svg, s, subtitle) {
    svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 274, rx: 16, fill: '#e0f2fe', stroke: '#7dd3fc', 'stroke-width': 2 }));
    svg.appendChild(s.svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, subtitle));

    // Simplified Taiwan island outline centered around x=300..360
    svg.appendChild(s.svgEl('path', {
      d: 'M 332 56 C 362 60, 384 90, 376 130 C 370 164, 354 214, 326 254 C 314 268, 298 258, 290 236 C 276 202, 266 160, 276 120 C 284 86, 304 54, 332 56 Z',
      fill: '#bbf7d0',
      stroke: '#15803d',
      'stroke-width': 2.5,
    }));
    // Central Mountain Range sketch
    svg.appendChild(s.svgEl('path', {
      d: 'M 338 88 L 326 112 L 348 112 Z M 332 126 L 318 156 L 346 156 Z M 322 172 L 308 202 L 336 202 Z',
      fill: '#86efac',
      stroke: '#16a34a',
      'stroke-width': 1.2,
    }));
    // Compass rose hint
    svg.appendChild(s.svgEl('text', { x: 56, y: 74, fill: '#0369a1', 'font-size': 13, 'font-weight': 900 }, '↑ 北'));
    svg.appendChild(s.svgEl('text', { x: 56, y: 100, fill: '#0369a1', 'font-size': 12, 'font-weight': 800 }, '臺灣海峽'));
  }

  function renderFourPortsMap(stageEl, controlsEl, ctx) {
    ctx.primitives.createHotspotScene(stageEl, controlsEl, {
      ariaLabel: '1860 年後臺灣四大通商口岸地圖',
      viewBox: '0 0 640 290',
      setZhuyinText: ctx.setZhuyinText,
      initialId: 'tamsui',
      renderScene: function (svg, s) {
        drawTaiwanBase(svg, s, '1860 年後被迫開放的臺灣四大通商口岸');
        svg.appendChild(s.svgEl('text', { x: 406, y: 80, fill: '#0f172a', 'font-size': 12, 'font-weight': 800 }, '北：淡水・雞籠（基隆）'));
        svg.appendChild(s.svgEl('text', { x: 406, y: 214, fill: '#0f172a', 'font-size': 12, 'font-weight': 800 }, '南：安平・打狗（高雄）'));
      },
      hotspots: [
        {
          id: 'tamsui',
          label: '淡水',
          badge: '北',
          x: 312,
          y: 74,
          title: '北部：淡水港',
          body: '位於淡水河口，連結艋舺與大稻埕。開港後外商洋行聚集，烏龍茶與樟腦經此出口，也是馬偕牧師宣教行醫的重要起點。',
        },
        {
          id: 'keelung',
          label: '雞籠（基隆）',
          badge: '北',
          x: 356,
          y: 72,
          title: '北部：雞籠港（今基隆）',
          body: '港灣水深且靠近產煤區，是北臺灣另一座通商大港，與淡水共同帶動臺北地區商業崛起。',
        },
        {
          id: 'anping',
          label: '安平',
          badge: '南',
          x: 276,
          y: 196,
          title: '南部：安平港（臺南）',
          body: '清領前期最繁榮的府城門戶，開港後外銷蔗糖等物產，但後來因港口淤積，大船轉往打狗停泊。',
        },
        {
          id: 'takao',
          label: '打狗（高雄）',
          badge: '南',
          x: 288,
          y: 230,
          title: '南部：打狗港（今高雄）',
          body: '水深港闊的南臺灣出口重鎮，主要輸出蔗糖，馬雅各醫師也曾在旗後一帶開設西醫館服務民眾。',
        },
      ],
    });
  }

  function renderThreeExports(stageEl, controlsEl, ctx) {
    ctx.primitives.createHotspotScene(stageEl, controlsEl, {
      ariaLabel: '開港後北茶南糖樟腦三大外銷物產地圖',
      viewBox: '0 0 640 290',
      setZhuyinText: ctx.setZhuyinText,
      initialId: 'tea',
      renderScene: function (svg, s) {
        drawTaiwanBase(svg, s, '開港三寶：北茶・南糖・樟腦（重心漸漸北移）');
        svg.appendChild(s.svgEl('path', { d: 'M 250 104 L 180 104', stroke: '#0284c7', 'stroke-width': 3, 'stroke-dasharray': '5 4' }));
        svg.appendChild(s.svgEl('text', { x: 118, y: 108, fill: '#0369a1', 'font-size': 12, 'font-weight': 900 }, '外銷歐美全球市場'));
        svg.appendChild(s.svgEl('text', { x: 406, y: 146, fill: '#b45309', 'font-size': 12, 'font-weight': 900 }, '高價茶與樟腦集中在北中部'));
      },
      hotspots: [
        {
          id: 'tea',
          label: '北茶（烏龍茶）',
          badge: '茶',
          x: 330,
          y: 92,
          title: '北茶：大稻埕與丘陵茶園',
          body: '北臺灣氣候溫潤多雨適合種茶，大稻埕茶行加工的福爾摩沙烏龍茶遠銷歐美，吸引大批人口移居臺北。',
        },
        {
          id: 'camphor',
          label: '樟腦（世界第一）',
          badge: '腦',
          x: 320,
          y: 140,
          title: '樟腦：中北部山區高價原料',
          body: '當時全球製造賽璐珞底片與無煙火藥非常需要天然樟腦，臺灣產量曾躍居世界第一！腦丁深入山林熬製，帶動山區開發。',
        },
        {
          id: 'sugar',
          label: '南糖（蔗糖）',
          badge: '糖',
          x: 288,
          y: 206,
          title: '南糖：南臺灣傳統出口主力',
          body: '南臺灣日照充足、適合種植甘蔗，蔗糖由安平與打狗出口海外，是南部最重要的外銷經濟命脈。',
        },
      ],
    });
  }

  function renderMissionaries(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var s = p.svgAnim;
    var svg = s.svgEl('svg', { viewBox: '0 0 640 245', role: 'img', 'aria-label': '馬偕、馬雅各與巴克禮醫療教育貢獻' });
    stageEl.appendChild(svg);

    function draw(mode) {
      s.clearEl(svg);
      var isNorth = mode === 'north';
      svg.appendChild(s.svgEl('rect', { x: 8, y: 8, width: 624, height: 229, rx: 16, fill: isNorth ? '#ecfdf5' : '#e0f2fe', stroke: isNorth ? '#34d399' : '#38bdf8', 'stroke-width': 2 }));
      svg.appendChild(s.svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: isNorth ? '#065f46' : '#0c4a6e', 'font-size': 17, 'font-weight': 900 }, isNorth ? '北部代表：馬偕牧師（淡水）' : '南部代表：馬雅各醫師 ＆ 巴克禮牧師（臺南／旗後）'));

      var cards = isNorth
        ? [
            { title: '偕醫館', desc: '免費贈藥與拔牙兩萬餘顆' },
            { title: '牛津學堂', desc: '引進自然科學等新式課程' },
            { title: '淡水女學堂', desc: '提倡女子受教權的先驅' },
          ]
        : [
            { title: '馬雅各醫師', desc: '臺南與旗後行醫（新樓醫院先驅）' },
            { title: '巴克禮牧師', desc: '推動白話字印刷，普及閱讀' },
            { title: '臺灣府城教會報', desc: '發行臺灣第一份報紙' },
          ];
      for (var i = 0; i < cards.length; i += 1) {
        var cx = 36 + i * 194;
        svg.appendChild(s.svgEl('rect', { x: cx, y: 74, width: 178, height: 112, rx: 14, fill: '#ffffff', stroke: isNorth ? '#10b981' : '#0284c7', 'stroke-width': 2 }));
        svg.appendChild(s.svgEl('text', { x: cx + 89, y: 112, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 16, 'font-weight': 900 }, cards[i].title));
        svg.appendChild(s.svgEl('text', { x: cx + 89, y: 148, 'text-anchor': 'middle', fill: '#475569', 'font-size': 12, 'font-weight': 800 }, cards[i].desc));
      }
      svg.appendChild(s.svgEl('text', { x: 320, y: 214, 'text-anchor': 'middle', fill: '#334155', 'font-size': 13, 'font-weight': 800 }, '提醒：別把北部的「馬偕」和南部的「馬雅各、巴克禮」搞混囉！'));
    }

    p.createExperimentToggle(controlsEl, {
      label: '切換北部與南部文化醫療先驅',
      initial: 'north',
      options: [
        { label: '北部：馬偕牧師', value: 'north' },
        { label: '南部：馬雅各與巴克禮', value: 'south' },
      ],
      onChange: draw,
    });
  }

  function renderImpactSummary(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var grid = p.el('div', { className: 'exp-info-grid' });
    stageEl.appendChild(grid);

    var items = [
      { id: 'ports', title: '四大港口開放', body: '1860 年後被迫開港，北部淡水、雞籠與南部安平、打狗正式進入全球貿易網。' },
      { id: 'shift', title: '經濟重心北移', body: '高價的烏龍茶與樟腦集中在北中部，帶動大稻埕與臺北城迅速崛起超越府城。' },
      { id: 'culture', title: '西醫與新式教育', body: '傳教士帶來西醫醫院、新式學校、女子教育、白話字印刷與臺灣首份報紙。' },
    ];

    function draw(activeId) {
      p.clearEl(grid);
      for (var i = 0; i < items.length; i += 1) {
        var it = items[i];
        var card = p.el('div', {
          className: 'exp-stat-card',
          style: it.id === activeId ? 'border: 2.5px solid #0284c7; background: #e0f2fe;' : 'opacity: 0.78;',
        });
        card.appendChild(p.el('div', { className: 'exp-stat-value' }, it.title));
        card.appendChild(p.el('div', { className: 'exp-stat-label', style: 'margin-top:6px; color:#0f172a;' }, it.body));
        grid.appendChild(card);
      }
    }

    p.createExperimentToggle(controlsEl, {
      label: '高亮重點回顧',
      initial: 'ports',
      options: [
        { label: '港口開放', value: 'ports' },
        { label: '重心北移', value: 'shift' },
        { label: '醫療與教育', value: 'culture' },
      ],
      onChange: draw,
    });
  }

  function renderCheckpoint(stageEl, controlsEl, ctx) {
    var p = ctx.primitives;
    var tip = p.el('div', { className: 'exp-stat-card' });
    var tipText = p.el('div', { className: 'exp-stat-label' });
    ctx.setZhuyinText(tipText, 'cp-soc-tip', '提示：分清北臺灣（淡水、雞籠、茶、樟腦）、南臺灣（安平、打狗、蔗糖）與醫療教育貢獻！');
    tip.appendChild(tipText);
    stageEl.appendChild(tip);

    p.createTapOrDragClassifier(controlsEl, {
      hintText: '請點選或拖曳下面 6 張史實卡片，歸類到正確的區域或主題：',
      completeText: '6 題全對！你已掌握開港通商的四大港口、物產與醫療教育貢獻，已解鎖 +10 XP！',
      setZhuyinText: ctx.setZhuyinText,
      categories: [
        { id: 'north', label: '北臺灣港口與產業' },
        { id: 'south', label: '南臺灣港口與產業' },
        { id: 'medical-edu', label: '西方醫療與教育奉獻' },
      ],
      items: [
        {
          id: 's1',
          text: '淡水與雞籠（基隆）開港通商',
          categoryId: 'north',
          feedbackCorrect: '答對了！淡水與雞籠都是北臺灣開放的通商口岸。',
          feedbackRetry: '想一想，淡水和基隆位在臺灣的北部還是南部呢？',
        },
        {
          id: 's2',
          text: '大稻埕茶行加工外銷烏龍茶',
          categoryId: 'north',
          feedbackCorrect: '答對了！大稻埕位在臺北，是「北茶」出口加工重鎮。',
          feedbackRetry: '記得口訣「北茶、南糖」喔！大稻埕在哪裡？',
        },
        {
          id: 's3',
          text: '安平與打狗（高雄）出口蔗糖',
          categoryId: 'south',
          feedbackCorrect: '答對了！安平與打狗是南臺灣港口，主力外銷蔗糖。',
          feedbackRetry: '安平在臺南、打狗在高雄，是屬於哪一區呢？',
        },
        {
          id: 's4',
          text: '馬偕在淡水創辦偕醫館與牛津學堂',
          categoryId: 'medical-edu',
          feedbackCorrect: '答對了！偕醫館與牛津學堂是馬偕在醫療與教育上的重要貢獻。',
          feedbackRetry: '偕醫館免費看病拔牙、牛津學堂辦教育，屬於哪一類？',
        },
        {
          id: 's5',
          text: '馬雅各在南臺灣行醫成為新樓醫院先驅',
          categoryId: 'medical-edu',
          feedbackCorrect: '答對了！馬雅各把現代西醫帶進南臺灣。',
          feedbackRetry: '馬雅各是遠渡重洋來臺行醫的醫師，屬於哪一類？',
        },
        {
          id: 's6',
          text: '巴克禮發行臺灣首份報紙《臺灣府城教會報》',
          categoryId: 'medical-edu',
          feedbackCorrect: '答對了！白話字印刷與首份報紙帶動了文化教育推廣。',
          feedbackRetry: '發行報紙與推廣白話字屬於文化教育類貢獻喔！',
        },
      ],
      onAttempt: ctx.notifyCheckpointAttempt,
      onComplete: ctx.notifyCheckpointPassed,
    });
  }

  window.EduExplainerCore.mount({
    slug: 'g5-social-treaty-ports',
    badge: '五下社會 · 互動地圖探索',
    title: '開港通商與臺灣轉變',
    steps: [
      {
        id: 'four-ports-map',
        label: '四大港口地圖',
        title: '1860 年後臺灣打開了哪四座大港？',
        caption: '點選地圖上的港口圓點或下方按鈕，認識北部與南部的四大通商口岸。',
        takeaway: '北「淡水、雞籠（基隆）」、南「安平、打狗（高雄）」是開港通商的四大口岸。',
        render: renderFourPortsMap,
      },
      {
        id: 'three-exports',
        label: '北茶南糖樟腦',
        title: '外銷三寶如何讓經濟重心北移？',
        caption: '點選地圖上的三大物產熱點，觀察哪兩項高價商品集中在北中部！',
        takeaway: '開港三寶為「北茶、南糖、樟腦」；高價茶葉與樟腦帶動臺北大稻埕迅速崛起。',
        render: renderThreeExports,
      },
      {
        id: 'missionaries',
        label: '醫療與教育',
        title: '遠渡重洋的西醫與教育先驅',
        caption: '切換南北對照，分清馬偕、馬雅各與巴克禮各自的代表貢獻。',
        takeaway: '北有馬偕（偕醫館、牛津學堂、女學堂）；南有馬雅各（新樓醫院先驅）與巴克禮（首份報紙）。',
        render: renderMissionaries,
      },
      {
        id: 'impact-summary',
        label: '影響總整理',
        title: '開港通商為臺灣帶來三大轉變',
        caption: '點選三個面向複習重點，準備挑戰 6 題史實分類任務！',
        takeaway: '開港讓臺灣接軌全球貿易，經濟重心北移，並引進現代醫療、教育與報業。',
        render: renderImpactSummary,
      },
    ],
    checkpoint: {
      id: 'cp-treaty-ports',
      label: '史實歸類挑戰',
      title: '6 張開港通商史實卡片分類',
      caption: '全對解鎖 +10 XP，立刻進入實戰測驗！',
      render: renderCheckpoint,
    },
  });
})();
