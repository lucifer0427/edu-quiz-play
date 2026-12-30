(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g5-social-age-of-discovery',
    badge: '五上社會 · 旗艦互動探索',
    title: '大航海時代臺灣如何登上世界舞臺？',
    steps: [
      {
        id: 'route-map',
        label: '航線熱點',
        title: '點選東亞三大航道，看臺灣為何成為搶手轉運站',
        caption: '16–17 世紀歐洲人追求亞洲香料、絲綢與瓷器，臺灣剛好位在中國、日本與南洋航道的交會樞紐！',
        takeaway: '臺灣地理位置優越，成為大航海時代各國必爭的海上貿易據點。',
        render: function (stageEl, controlsEl, ctx) {
          ctx.primitives.createHotspotScene(stageEl, controlsEl, {
            viewBox: '0 0 640 265',
            ariaLabel: '大航海時代東亞航線圖',
            setZhuyinText: ctx.setZhuyinText,
            hotspots: [
              { id: 'china', label: '中國東南', title: '中國東南沿海（絲綢與瓷器）', body: '盛產絲綢、茶葉與精緻瓷器，歐洲商船渴望就近建立轉運港。', x: 165, y: 128, badge: '中' },
              { id: 'japan', label: '日本', title: '日本（白銀貿易）', body: '出產白銀，荷蘭與海商在臺灣交換貨物賺取利潤。', x: 470, y: 66, badge: '日' },
              { id: 'taiwan', label: '臺灣樞紐', title: '臺灣（三大航道正中央）', body: '北通日本、西接中國大陸、南連南洋群島，天然轉運站！', x: 320, y: 138, badge: '臺' },
              { id: 'sea', label: '南洋', title: '南洋（香料群島）', body: '胡椒、丁香、肉豆蔻等香料在沒有冰箱年代非常珍貴！', x: 290, y: 222, badge: '南' },
            ],
            renderScene: function (svg, api) {
              var svgEl = api.svgEl;
              svg.appendChild(svgEl('rect', { x: 14, y: 10, width: 612, height: 244, rx: 16, fill: '#e0f2fe', stroke: '#7dd3fc', 'stroke-width': 2 }));
              svg.appendChild(svgEl('path', { d: 'M165 128 L320 138 L470 66 M320 138 L290 222', fill: 'none', stroke: '#0284c7', 'stroke-width': 4, 'stroke-dasharray': '8 5' }));
              svg.appendChild(svgEl('ellipse', { cx: 320, cy: 138, rx: 22, ry: 44, fill: '#86efac', stroke: '#15803d', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, '東亞海上貿易十字路口'));
            },
          });
        },
      },
      {
        id: 'pioneers',
        label: '早期先驅',
        title: '荷西來到前，誰已經在臺灣雲嘉沿海活動？',
        caption: '漢人海商領袖顏思齊、鄭芝龍曾在北港（笨港）一帶駐紮拓墾與貿易。',
        takeaway: '記住歷史先後順序：原住民族 → 早期海商（顏思齊、鄭芝龍） → 荷西入臺。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '臺灣歷史時間軸' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '切換歷史階段',
            initial: '1604',
            options: [
              { value: '1604', label: '1604 沈有容諭退' },
              { value: '1621', label: '顏思齊・鄭芝龍' },
              { value: '1624', label: '1624 荷蘭人進佔' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var txt = v === '1604'
                ? '1604 年：明將沈有容在澎湖諭退荷蘭人韋麻郎'
                : v === '1621'
                  ? '1620 年代初：顏思齊、鄭芝龍率部駐紮北港（笨港）'
                  : '1624 年：南居益／俞咨皋圍攻澎湖風櫃尾城後，荷蘭轉入臺南大員';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 88, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 18, 'font-weight': 900 }, txt));
              svg.appendChild(svgEl('text', { x: 320, y: 132, 'text-anchor': 'middle', fill: '#78350f', 'font-size': 14, 'font-weight': 800 }, '注意區分：1604 沈有容諭退 vs. 1624 南居益／俞咨皋圍攻澎湖！'));
            },
          });
        },
      },
      {
        id: 'crops',
        label: '新世界作物',
        title: '我們吃的地瓜、玉米，原來不是臺灣原生種？',
        caption: '隨大航海時代跨洋交換，美洲的番薯、玉米、花生、辣椒進入亞洲與臺灣，養活了更多人。',
        takeaway: '番薯好種又耐旱，成為早期臺灣人很重要的糧食作物。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 175', role: 'img', 'aria-label': '作物交換圖' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 150, rx: 16, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }),
            svgEl('text', { x: 185, y: 74, 'text-anchor': 'middle', fill: '#166534', 'font-size': 18, 'font-weight': 900 }, '美洲新世界'),
            svgEl('text', { x: 185, y: 108, 'text-anchor': 'middle', fill: '#15803d', 'font-size': 15, 'font-weight': 800 }, '番薯・玉米・花生・辣椒'),
            svgEl('text', { x: 320, y: 92, 'text-anchor': 'middle', fill: '#d97706', 'font-size': 28, 'font-weight': 900 }, '→'),
            svgEl('text', { x: 465, y: 74, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 }, '亞洲與臺灣'),
            svgEl('text', { x: 465, y: 108, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 15, 'font-weight': 800 }, '跨海船隊引進栽種'),
          ]));
        },
      },
      {
        id: 'why-spice',
        label: '香料為何珍貴',
        title: '沒有電冰箱的年代，歐洲人為何冒險找香料？',
        caption: '胡椒、丁香、肉豆蔻可以掩蓋異味、提味保存肉類，當時在歐洲價格堪比黃金！',
        takeaway: '貿易需求＋航海技術進步（羅盤、帆船）＝ 促成大航海時代。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '三大航海動機' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 140, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 19, 'font-weight': 900 }, '歐洲人遠征亞洲的三大動力'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 800 }, '① 胡椒丁香香料   ② 絲綢與瓷器   ③ 尋找海上新航道'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'disc-clf',
      label: '物產來源分類',
      title: '分一分！哪些是亞洲輸出的珍寶？哪些是美洲傳來的新作物？',
      caption: '把這 6 種大航海時代的熱賣物產放進正確來源籃！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 80', role: 'img', 'aria-label': '分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 60, rx: 14, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 16, 'font-weight': 900 }, '想一想：歐洲人來亞洲買什麼？海船又從美洲帶來什麼？'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'asia', label: '亞洲輸出（歐洲搶購）' },
            { id: 'america', label: '美洲傳入（跨洋新種）' },
          ],
          items: [
            { id: 'd1', text: '黑胡椒與丁香', categoryId: 'asia', feedbackCorrect: '對！南洋盛產香料。' },
            { id: 'd2', text: '絲綢與瓷器', categoryId: 'asia', feedbackCorrect: '答對！中國東南沿海出口。' },
            { id: 'd3', text: '番薯（地瓜）', categoryId: 'america', feedbackCorrect: '沒錯！番薯來自美洲。' },
            { id: 'd4', text: '玉米', categoryId: 'america', feedbackCorrect: '對！玉米是美洲作物。' },
            { id: 'd5', text: '花生', categoryId: 'america', feedbackCorrect: '對！花生隨海商傳入亞洲。' },
            { id: 'd6', text: '肉豆蔻', categoryId: 'asia', feedbackCorrect: '全對！肉豆蔻是亞洲珍貴香料。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
