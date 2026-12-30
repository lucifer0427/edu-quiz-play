(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g4-science-circuit',
    badge: '四上自然 · 旗艦互動解說',
    title: '燈泡亮了（通路與斷路）',
    steps: [
      {
        id: 'parts',
        label: '構造熱點',
        title: '點選電池與燈泡，找到一定要接到的導電點！',
        caption: '電池有正極（＋）和負極（－）；燈泡有側面金屬螺紋和底部金屬接點兩個連接端。',
        takeaway: '只接在電池同一極，或只碰到燈泡的玻璃球，都沒辦法發亮！',
        render: function (stageEl, controlsEl, ctx) {
          ctx.primitives.createHotspotScene(stageEl, controlsEl, {
            viewBox: '0 0 640 220',
            ariaLabel: '電池與燈泡導電構造圖',
            setZhuyinText: ctx.setZhuyinText,
            hotspots: [
              { id: 'pos', label: '電池正極＋', title: '電池正極（＋突起帽）', body: '電流流出的起始端，要確實壓緊導線。', x: 185, y: 80, badge: '+' },
              { id: 'neg', label: '電池負極－', title: '電池負極（－平底）', body: '電流要流回這裡，才能形成完整的閉合迴圈。', x: 185, y: 158, badge: '−' },
              { id: 'thread', label: '燈泡螺紋金屬', title: '側面螺紋金屬', body: '燈泡的第一個接點，必須透過導線或直接接觸電池一極。', x: 455, y: 120, badge: '螺' },
              { id: 'tip', label: '燈泡底部接點', title: '底部金屬接點', body: '燈泡的第二個接點，另一條導線要接這裡才能通電！', x: 455, y: 156, badge: '底' },
            ],
            renderScene: function (svg, api) {
              var svgEl = api.svgEl;
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 196, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
              svg.appendChild(svgEl('rect', { x: 162, y: 74, width: 46, height: 12, rx: 3, fill: '#94a3b8' }));
              svg.appendChild(svgEl('rect', { x: 148, y: 86, width: 74, height: 74, rx: 10, fill: '#0284c7' }));
              svg.appendChild(svgEl('circle', { cx: 455, cy: 86, r: 30, fill: '#fef08a', stroke: '#ca8a04', 'stroke-width': 3 }));
              svg.appendChild(svgEl('rect', { x: 438, y: 114, width: 34, height: 34, rx: 5, fill: '#94a3b8' }));
              svg.appendChild(svgEl('circle', { cx: 455, cy: 155, r: 8, fill: '#475569' }));
            },
          });
        },
      },
      {
        id: 'circuit-states',
        label: '三種電路',
        title: '切換比較：通路、斷路與危險短路！',
        caption: '只有形成完整閉合迴圈（通路）燈泡才會發亮；電線不經燈泡直接連電池兩極叫「短路」，會立刻發燙非常危險！',
        takeaway: '記得：只要接法正確，甚至「一條電線＋電池＋燈泡」也能讓燈泡亮起來！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '通路斷路短路實驗' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '選擇接線狀態',
            initial: 'closed',
            options: [
              { value: 'closed', label: '通路（發亮）' },
              { value: 'open', label: '斷路（不亮）' },
              { value: 'short', label: '⚠️ 短路（危險）' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var fill = v === 'closed' ? '#ecfdf5' : v === 'open' ? '#f8fafc' : '#fff1f2';
              var stroke = v === 'closed' ? '#34d399' : v === 'open' ? '#cbd5e1' : '#e11d48';
              var headline = v === 'closed' ? '✅ 通路：電流完整經過燈絲再回到另一極 → 發亮！'
                : v === 'open' ? '⭕ 斷路：中間有缺口或沒接對兩點 → 電流中斷不亮'
                : '🚨 短路：電線直接連正負極 → 發燙耗電，非常危險！';
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: fill, stroke: stroke, 'stroke-width': 3 }));
              svg.appendChild(svgEl('circle', { cx: 320, cy: 118, r: 34, fill: v === 'closed' ? '#fde047' : '#e2e8f0', stroke: v === 'closed' ? '#ca8a04' : '#64748b', 'stroke-width': 3 }));
              svg.appendChild(svgEl('text', { x: 320, y: 124, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 15, 'font-weight': 900 }, v === 'closed' ? '發亮' : '不亮'));
              svg.appendChild(svgEl('text', { x: 320, y: 48, 'text-anchor': 'middle', fill: v === 'short' ? '#9f1239' : '#0c4a6e', 'font-size': 17, 'font-weight': 900 }, headline));
            },
          });
        },
      },
      {
        id: 'one-wire',
        label: '一條電線秘密',
        title: '一定要兩條電線才能點亮燈泡嗎？',
        caption: '不用喔！只要把燈泡底部直接抵住電池正極，再用一條電線把燈泡側面螺紋連到負極，一樣形成通路！',
        takeaway: '關鍵不是電線有幾條，而是「正極 → 燈泡兩接點 → 負極」有沒有接成圓圈。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 160', role: 'img', 'aria-label': '一條電線點亮法' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 136, rx: 16, fill: '#fefce8', stroke: '#fde047', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#854d0e', 'font-size': 20, 'font-weight': 900 }, '💡 1 顆電池 ＋ 1 顆燈泡 ＋ 1 條電線 也能亮！'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#713f12', 'font-size': 15, 'font-weight': 800 }, '底部直接碰正極（＋），電線連螺紋到負極（－）即可形成通路。'),
          ]));
        },
      },
      {
        id: 'conductors',
        label: '導體與絕緣體',
        title: '什麼材質可以接在電路中導電？',
        caption: '大多數金屬（銅線、鋁箔、迴紋針）是電的良導體；橡皮擦、塑膠尺、木棒則是絕緣體。',
        takeaway: '電線外皮包塑膠是為了安全防觸電，裡面則是銅線負責導電。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '導體與絕緣體對照' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
            svgEl('text', { x: 185, y: 66, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 18, 'font-weight': 900 }, '電的導體（燈會亮）'),
            svgEl('text', { x: 185, y: 102, 'text-anchor': 'middle', fill: '#047857', 'font-size': 15, 'font-weight': 800 }, '銅線・鐵釘・迴紋針・鋁箔紙'),
            svgEl('text', { x: 460, y: 66, 'text-anchor': 'middle', fill: '#9f1239', 'font-size': 18, 'font-weight': 900 }, '絕緣體（燈不亮）'),
            svgEl('text', { x: 460, y: 102, 'text-anchor': 'middle', fill: '#881337', 'font-size': 15, 'font-weight': 800 }, '塑膠尺・橡皮擦・木棒・紙片'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'circ-clf',
      label: '導電測試',
      title: '把這些物品放進「會讓燈泡亮（導體）」或「不會亮（絕緣體）」！',
      caption: '測試看看哪些材料能讓電流順利通過。',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '分類提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, '金屬多為導體 ｜ 塑膠、木材、橡膠多為絕緣體'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'cond', label: '導體（燈泡會亮）' },
            { id: 'insu', label: '絕緣體（燈泡不亮）' },
          ],
          items: [
            { id: 'c1', text: '鐵製迴紋針', categoryId: 'cond', feedbackCorrect: '對！鐵製金屬能導電。' },
            { id: 'c2', text: '鋁箔紙', categoryId: 'cond', feedbackCorrect: '答對！鋁是良導體。' },
            { id: 'c3', text: '銅片', categoryId: 'cond', feedbackCorrect: '沒錯！電線裡面就是銅。' },
            { id: 'c4', text: '橡皮擦', categoryId: 'insu', feedbackCorrect: '對！橡膠是絕緣體。' },
            { id: 'c5', text: '塑膠直尺', categoryId: 'insu', feedbackCorrect: '對！塑膠不導電。' },
            { id: 'c6', text: '乾燥竹筷', categoryId: 'insu', feedbackCorrect: '全對！乾木材是絕緣體。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
