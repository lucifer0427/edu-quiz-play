(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g3-science-plant',
    badge: '三上自然 · 旗艦互動探索',
    title: '1. 認識植物',
    steps: [
      {
        id: 'organs',
        label: '六大器官',
        title: '點選植物各部位，認識它們怎麼分工合作！',
        caption: '常見植物有「根、莖、葉」負責生長，還有「花、果實、種子」負責繁殖後代！',
        takeaway: '不是一年四季都看得到花和果實，但開花植物一樣具有花果繁殖構造。',
        render: function (stageEl, controlsEl, ctx) {
          ctx.primitives.createHotspotScene(stageEl, controlsEl, {
            viewBox: '0 0 640 265',
            ariaLabel: '植物身體構造探索圖',
            setZhuyinText: ctx.setZhuyinText,
            hotspots: [
              { id: 'flower', label: '花與果實', title: '花、果實與種子（繁殖）', body: '花授粉後會發育成果實，果實裡藏著種子，幫助植物長出下一代。', x: 320, y: 62, badge: '花' },
              { id: 'leaf', label: '葉片', title: '葉子（製造養分）', body: '觀察葉形、葉緣與葉脈排列時，用眼睛看就好，不要隨意摘折植物！', x: 220, y: 128, badge: '葉' },
              { id: 'stem', label: '莖幹', title: '莖（支撐與輸送）', body: '撐起枝葉並輸送水分與養分；可分為柔軟的草本莖和堅硬的木本莖。', x: 320, y: 162, badge: '莖' },
              { id: 'root', label: '根部', title: '根（固定與吸水）', body: '深入土壤穩固植株，並吸收水分和礦物質。', x: 320, y: 228, badge: '根' },
            ],
            renderScene: function (svg, api) {
              var svgEl = api.svgEl;
              svg.appendChild(svgEl('rect', { x: 14, y: 10, width: 612, height: 245, rx: 16, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 14, y: 198, width: 612, height: 57, rx: 12, fill: '#fde68a' }));
              svg.appendChild(svgEl('line', { x1: 320, y1: 68, x2: 320, y2: 202, stroke: '#15803d', 'stroke-width': 12, 'stroke-linecap': 'round' }));
              svg.appendChild(svgEl('ellipse', { cx: 244, cy: 130, rx: 52, ry: 22, fill: '#22c55e', transform: 'rotate(-20 244 130)' }));
              svg.appendChild(svgEl('ellipse', { cx: 396, cy: 130, rx: 52, ry: 22, fill: '#22c55e', transform: 'rotate(20 396 130)' }));
              svg.appendChild(svgEl('circle', { cx: 320, cy: 62, r: 28, fill: '#fb7185', stroke: '#fff1f2', 'stroke-width': 4 }));
              svg.appendChild(svgEl('circle', { cx: 320, cy: 62, r: 10, fill: '#facc15' }));
              svg.appendChild(svgEl('path', { d: 'M320 202 C292 222 268 230 248 240 M320 202 C348 222 372 230 392 240 M320 202 L320 244', stroke: '#92400e', 'stroke-width': 4, fill: 'none' }));
            },
          });
        },
      },
      {
        id: 'habitat',
        label: '陸生與水生',
        title: '認識植物的生長家園：陸地 vs 水池！',
        caption: '紮根在泥土裡的是「陸生植物」（如榕樹、朱槿）；生活在水裡的是「水生植物」（如浮萍、布袋蓮、睡蓮）。',
        takeaway: '依生長環境分類時，先看它是不是靠水而生！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '陸生與水生植物對照' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '切換植物家園',
            initial: 'land',
            options: [
              { value: 'land', label: '陸生植物（泥土）' },
              { value: 'water', label: '水生植物（水池）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var land = v === 'land';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: land ? '#fefce8' : '#e0f2fe', stroke: land ? '#fde047' : '#38bdf8', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 78, 'text-anchor': 'middle', fill: land ? '#854d0e' : '#0c4a6e', 'font-size': 22, 'font-weight': 900 },
                land ? '陸生植物：榕樹、樟樹、朱槿、向日葵' : '水生植物：浮萍、布袋蓮、睡蓮、荷花'));
              svg.appendChild(svgEl('text', { x: 320, y: 124, 'text-anchor': 'middle', fill: '#334155', 'font-size': 15, 'font-weight': 800 },
                land ? '根部抓牢土壤吸收水分，有些莖粗壯（木本），有些柔軟（草本）。' : '許多水生植物具有膨大氣室或飄浮葉片，能浮在水面上！'));
            },
          });
        },
      },
      {
        id: 'stem-type',
        label: '草本與木本',
        title: '用手輕輕觀察樹幹，木本和草本哪裡不同？',
        caption: '木本植物（如榕樹）莖粗硬、高大長壽；草本植物（如牽牛花、酢漿草）莖較柔軟細小。',
        takeaway: '區分木本與草本最主要看「莖」的軟硬與木質化程度。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '草本與木本比較' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }),
            svgEl('text', { x: 185, y: 66, 'text-anchor': 'middle', fill: '#166534', 'font-size': 18, 'font-weight': 900 }, '木本莖（粗硬）'),
            svgEl('text', { x: 185, y: 104, 'text-anchor': 'middle', fill: '#15803d', 'font-size': 15, 'font-weight': 800 }, '榕樹・樟樹・木棉樹'),
            svgEl('text', { x: 460, y: 66, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 }, '草本莖（柔軟）'),
            svgEl('text', { x: 460, y: 104, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 15, 'font-weight': 800 }, '酢漿草・蒲公英・咸豐草'),
          ]));
        },
      },
      {
        id: 'safe-obs',
        label: '安全觀察',
        title: '觀察校園植物時，千萬不能用嘴巴嚐！',
        caption: '許多植物的葉片或汁液帶有刺激性或微毒，應該用眼睛看、放大鏡觀察，並愛護生命不任意摘折。',
        takeaway: '安全第一：不摘折、不亂嚐，觀察完要記得洗手！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '安全觀察原則' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#fff7ed', stroke: '#fdba74', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#9a3412', 'font-size': 20, 'font-weight': 900 }, '觀察植物三不原則：不摘折、不亂碰汁液、不放入口中'),
            svgEl('text', { x: 320, y: 106, 'text-anchor': 'middle', fill: '#7c2d12', 'font-size': 15, 'font-weight': 800 }, '多用放大鏡、拍照和畫圖記錄，才是厲害的小小自然偵探！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'pl-clf',
      label: '家園分類',
      title: '把這些植物放進「陸生植物」或「水生植物」籃子！',
      caption: '想想看它們平常住在哪裡呢？',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#166534', 'font-size': 16, 'font-weight': 900 }, '泥土裡長 → 陸生 ｜ 水池裡長 → 水生'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'land', label: '陸生植物' },
            { id: 'water', label: '水生植物' },
          ],
          items: [
            { id: 'p1', text: '榕樹', categoryId: 'land', feedbackCorrect: '對！榕樹紮根在泥土上。' },
            { id: 'p2', text: '朱槿（扶桑花）', categoryId: 'land', feedbackCorrect: '答對！校園常見陸生花朵。' },
            { id: 'p3', text: '酢漿草', categoryId: 'land', feedbackCorrect: '沒錯！草地常見陸生草本。' },
            { id: 'p4', text: '浮萍', categoryId: 'water', feedbackCorrect: '對！浮萍漂浮在水面上。' },
            { id: 'p5', text: '布袋蓮', categoryId: 'water', feedbackCorrect: '對！葉柄膨大能浮在水上。' },
            { id: 'p6', text: '睡蓮', categoryId: 'water', feedbackCorrect: '全對！睡蓮是經典水生植物。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
