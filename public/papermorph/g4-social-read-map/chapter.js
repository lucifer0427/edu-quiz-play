(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g4-social-read-map',
    badge: '四上社會 · 旗艦互動探索',
    title: '閱讀地圖認識家鄉',
    steps: [
      {
        id: 'map-elements',
        label: '地圖四要素',
        title: '點選地圖上的 4 個秘密密碼，快速讀懂任何地圖！',
        caption: '讀地圖先看圖名（主題）、方位標（方向）、圖例（符號意義）與比例尺（實際距離）。',
        takeaway: '地圖上沒有特別標示方位標時，通常是「上北、下南、左西、右東」。',
        render: function (stageEl, controlsEl, ctx) {
          ctx.primitives.createHotspotScene(stageEl, controlsEl, {
            viewBox: '0 0 640 245',
            ariaLabel: '地圖四要素探索圖',
            setZhuyinText: ctx.setZhuyinText,
            hotspots: [
              { id: 'title', label: '圖名', title: '① 圖名（主題）', body: '放在地圖最上方，告訴你這張地圖在介紹什麼地方與主題。', x: 320, y: 46, badge: '名' },
              { id: 'compass', label: '方位標', title: '② 方位標（方向）', body: '箭頭指的方向通常是「北方」，幫助我們判斷八個方位。', x: 540, y: 66, badge: '北' },
              { id: 'legend', label: '圖例', title: '③ 圖例（符號密碼）', body: '解釋小圖案代表什麼：十字是醫院、書本或學校旗幟代表學校。', x: 135, y: 186, badge: '例' },
              { id: 'scale', label: '比例尺', title: '④ 比例尺（換算距離）', body: '告訴你地圖上 1 公分等於真實世界多少公尺或公里。', x: 485, y: 196, badge: '尺' },
            ],
            renderScene: function (svg, api) {
              var svgEl = api.svgEl;
              svg.appendChild(svgEl('rect', { x: 14, y: 10, width: 612, height: 224, rx: 16, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 205, y: 26, width: 230, height: 40, rx: 10, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('path', { d: 'M120 120 Q280 95 490 135', fill: 'none', stroke: '#38bdf8', 'stroke-width': 12, opacity: '0.65' }));
              svg.appendChild(svgEl('rect', { x: 64, y: 158, width: 145, height: 56, rx: 10, fill: '#fff', stroke: '#94a3b8', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 380, y: 174, width: 210, height: 44, rx: 10, fill: '#fff', stroke: '#94a3b8', 'stroke-width': 2 }));
            },
          });
        },
      },
      {
        id: 'compass-8',
        label: '八方位口訣',
        title: '千萬不能唸成「北東」或「南西」！',
        caption: '讀斜角方向時，永遠把「東、西」放在前面，「南、北」放在後面：東北、東南、西北、西南！',
        takeaway: '口訣：先講東西、再講南北（東北方、東南方、西北方、西南方）。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '八方位讀法練習' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '點選斜角方向檢查正確唸法',
            initial: 'ne',
            options: [
              { value: 'ne', label: '北＋東 之間' },
              { value: 'nw', label: '北＋西 之間' },
              { value: 'se', label: '南＋東 之間' },
              { value: 'sw', label: '南＋西 之間' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var map = {
                ne: '東北方（正確！不可唸成北東方）',
                nw: '西北方（正確！不可唸成北西方）',
                se: '東南方（正確！不可唸成南東方）',
                sw: '西南方（正確！不可唸成南西方）',
              };
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 98, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 22, 'font-weight': 900 }, map[v]));
            },
          });
        },
      },
      {
        id: 'scale-calc',
        label: '比例尺換算',
        title: '地圖 1 公分 ＝ 實際 1 公里，走 3 公分多遠？',
        caption: '比例尺把巨大的城市等比例縮小放進書本，量出地圖距離再乘上倍率就得到真實距離！',
        takeaway: '比例尺 1 公分代表 500 公尺時，地圖上 4 公分就是實際 2 公里。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '比例尺換算實驗' });
          stageEl.appendChild(svg);
          ctx.primitives.createSliderLab(controlsEl, {
            label: '調整地圖上的量測距離（1cm ＝ 500m）',
            min: 1,
            max: 6,
            step: 1,
            initial: 4,
            format: function (cm) { return '地圖 ' + cm + ' 公分 → 實際 ' + (cm * 500) + ' 公尺'; },
            onChange: function (cm) {
              clearEl(svg);
              var c = Math.round(cm);
              var actual = c * 500;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#fffbeb', stroke: '#fde68a', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 80, y: 92, width: c * 80, height: 22, rx: 6, fill: '#f59e0b' }));
              svg.appendChild(svgEl('text', { x: 320, y: 58, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 22, 'font-weight': 900 },
                c + ' × 500 公尺 ＝ ' + actual + ' 公尺' + (actual >= 1000 ? '（' + (actual / 1000) + ' 公里）' : '')));
            },
          });
        },
      },
      {
        id: 'compass-safety',
        label: '指北針注意',
        title: '為什麼拿指北針時要遠離鐵櫃和磁鐵？',
        caption: '指北針裡面有細小的磁針，靠近鐵製品或磁鐵會干擾磁場，指錯方向喔！',
        takeaway: '使用指北針要水平拿好，遠離鐵門、手機喇叭與磁鐵。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '指北針使用提醒' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 20, 'font-weight': 900 }, '指北針三要點：放平、等靜止、遠離鐵製品與磁鐵'),
            svgEl('text', { x: 320, y: 106, 'text-anchor': 'middle', fill: '#047857', 'font-size': 15, 'font-weight': 800 }, '清晨太陽大致從東方升起，傍晚在西方落下，也可輔助辨認方向！'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'map-clf',
      label: '方向與要素',
      title: '把地圖問題放進正確的「查詢要素」籃子！',
      caption: '遇到下面問題時，應該優先看地圖上的哪個要素？',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#166534', 'font-size': 16, 'font-weight': 900 }, '找方向 → 方位標 ｜ 算距離 → 比例尺 ｜ 查符號 → 圖例'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'dir', label: '看方位標' },
            { id: 'scale', label: '看比例尺' },
            { id: 'legend', label: '看圖例' },
          ],
          items: [
            { id: 'mp1', text: '學校在公園的哪一個方向？', categoryId: 'dir', feedbackCorrect: '對！辨認方向要看方位標。' },
            { id: 'mp2', text: '火車站位於醫院的西北方嗎？', categoryId: 'dir', feedbackCorrect: '答對！先對準北方方位標。' },
            { id: 'mp3', text: '從家裡走到圖書館實際幾公里？', categoryId: 'scale', feedbackCorrect: '沒錯！換算真實距離看比例尺。' },
            { id: 'mp4', text: '紅十字圖案代表什麼建築？', categoryId: 'legend', feedbackCorrect: '對！符號意義查圖例。' },
            { id: 'mp5', text: '虛線和粗黃線哪條是高速公路？', categoryId: 'legend', feedbackCorrect: '全對！線條符號也在圖例說明。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
