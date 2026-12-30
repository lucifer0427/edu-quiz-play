(function () {
  'use strict';

  window.EduExplainerCore.mount({
    slug: 'g2-life-protect-trees',
    badge: '二上生活 · 旗艦互動解說',
    title: '單元3 愛護樹朋友',
    steps: [
      {
        id: 'save-paper',
        label: '節約用紙循環',
        title: '少用一張紙，就能保護遠方的大森林！',
        caption: '紙張是用木頭做的，雙面使用、少抽衛生紙並做好廢紙回收，大樹就能安心長大！',
        takeaway: '愛樹行動就在教室裡：回收紙張背面再畫圖、擦手改用手帕。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          var clearEl = ctx.primitives.clearEl;
          var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '節約用紙循環' });
          stageEl.appendChild(svg);
          ctx.primitives.createExperimentToggle(controlsEl, {
            label: '點選看護樹四步',
            initial: '1',
            options: [
              { value: '1', label: '① 雙面用紙' },
              { value: '2', label: '② 少砍大樹' },
              { value: '3', label: '③ 清潔回收' },
              { value: '4', label: '④ 再生新紙' },
            ],
            onChange: function (v) {
              clearEl(svg);
              var txt = {
                '1': '用過的單面紙留起來計算或畫圖，把每一張紙都用滿！',
                '2': '全班一起省紙，就減少砍伐珍貴的森林大樹。',
                '3': '乾淨廢紙壓平放進資源回收箱，不要沾到油污！',
                '4': '回收紙漿能再造成再生紙，地球變得更綠更健康！',
              }[v];
              svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }));
              svg.appendChild(svgEl('text', { x: 320, y: 98, 'text-anchor': 'middle', fill: '#166534', 'font-size': 19, 'font-weight': 900 }, txt));
            },
          });
        },
      },
      {
        id: 'tree-skin',
        label: '保護樹皮',
        title: '可以在樹幹上刻名字或折樹枝嗎？',
        caption: '不行！樹皮就像人的皮膚一樣保護大樹，割破會讓大樹生病、流出汁液甚至枯死。',
        takeaway: '愛惜校園樹木：不攀爬、不刻字、不任意折枝摘葉。',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '保護樹皮提醒' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#fff7ed', stroke: '#fdba74', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#9a3412', 'font-size': 21, 'font-weight': 900 }, '樹皮是大樹的保護衣，受傷了會生病喔！'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#7c2d12', 'font-size': 16, 'font-weight': 800 }, '改成自備環保筷、畫愛樹海報，才是好朋友的表現！'),
          ]));
        },
      },
      {
        id: 'poster',
        label: '愛樹海報',
        title: '怎麼做出超吸睛的愛樹海報？',
        caption: '響亮短口號（少用一張紙、多留一棵樹）＋鮮明畫面對比（綠林 vs 荒漠）＋貼在明顯的地方！',
        takeaway: '好海報讓人一眼就懂，願意跟著一起做環保！',
        render: function (stageEl, controlsEl, ctx) {
          var svgEl = ctx.primitives.svgAnim.svgEl;
          stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 155', role: 'img', 'aria-label': '愛樹海報三要素' }, [
            svgEl('rect', { x: 14, y: 12, width: 612, height: 130, rx: 16, fill: '#ecfdf5', stroke: '#6ee7b7', 'stroke-width': 2 }),
            svgEl('text', { x: 320, y: 66, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 20, 'font-weight': 900 }, '「少用一張紙，多留一棵樹！」'),
            svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#047857', 'font-size': 16, 'font-weight': 800 }, '大標題短口號 ＋ 清楚插畫 ＋ 貼在走廊愛紙區'),
          ]));
        },
      },
    ],
    checkpoint: {
      id: 'tr-clf',
      label: '護樹小達人',
      title: '分一分！哪些是「愛護樹朋友」，哪些是「傷害大樹」？',
      caption: '選對行為，一起守護綠色地球！',
      render: function (stageEl, controlsEl, ctx) {
        var svgEl = ctx.primitives.svgAnim.svgEl;
        stageEl.appendChild(svgEl('svg', { viewBox: '0 0 640 78', role: 'img', 'aria-label': '提示' }, [
          svgEl('rect', { x: 14, y: 10, width: 612, height: 58, rx: 14, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }),
          svgEl('text', { x: 320, y: 45, 'text-anchor': 'middle', fill: '#166534', 'font-size': 16, 'font-weight': 900 }, '省紙回收護森林，不刻不折愛大樹！'),
        ]));
        ctx.primitives.createTapOrDragClassifier(controlsEl, {
          setZhuyinText: ctx.setZhuyinText,
          categories: [
            { id: 'good', label: '愛護樹朋友 ✓' },
            { id: 'bad', label: '會傷害大樹 ✗' },
          ],
          items: [
            { id: 'tr1', text: '把計算紙雙面寫滿再回收', categoryId: 'good', feedbackCorrect: '超棒！節約用紙救森林。' },
            { id: 'tr2', text: '自備環保筷少用免洗筷', categoryId: 'good', feedbackCorrect: '答對！減少砍伐竹木。' },
            { id: 'tr3', text: '用小刀在樹幹上刻字留念', categoryId: 'bad', feedbackCorrect: '對！不能傷害樹皮。' },
            { id: 'tr4', text: '隨手抽很多衛生紙折飛機丟掉', categoryId: 'bad', feedbackCorrect: '全對！浪費紙張就是浪費樹木。' },
          ],
          onComplete: function (summary) {
            ctx.notifyCheckpointPassed(summary);
          },
        });
      },
    },
  });
})();
