(function () {
  'use strict';

  function num(val, fallback) {
    var n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function renderPlantAnatomy(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var parts = Array.isArray(p.parts) && p.parts.length > 0
      ? p.parts
      : ['花朵|負責繁殖產生種子', '葉片|進行光合作用製造養分', '莖幹|輸送水分與養分', '根部|固定植株並吸收水分'];
    var coords = [
      { x: 320, y: 62 },
      { x: 220, y: 128 },
      { x: 320, y: 162 },
      { x: 320, y: 228 },
      { x: 430, y: 128 },
    ];
    var hotspots = parts.slice(0, 5).map(function (raw, idx) {
      var segs = String(raw).split('|');
      var pt = coords[idx] || { x: 200 + idx * 60, y: 130 };
      return {
        id: 'part-' + idx,
        label: segs[0] || ('部位 ' + (idx + 1)),
        title: segs[0] || ('部位 ' + (idx + 1)),
        body: segs[1] || '點選下方重點卡片，了解更多功能與觀察方法。',
        x: pt.x,
        y: pt.y,
        badge: String(idx + 1),
      };
    });

    ctx.primitives.createHotspotScene(stageEl, controlsEl, {
      viewBox: '0 0 640 270',
      ariaLabel: '構造探索圖',
      hotspots: hotspots,
      setZhuyinText: ctx.setZhuyinText,
      renderScene: function (svg, api) {
        var svgEl = api.svgEl;
        svg.appendChild(svgEl('rect', { x: 14, y: 10, width: 612, height: 250, rx: 16, fill: '#f0fdf4', stroke: '#86efac', 'stroke-width': 2 }));
        svg.appendChild(svgEl('rect', { x: 14, y: 200, width: 612, height: 60, rx: 12, fill: '#fde68a' }));
        svg.appendChild(svgEl('line', { x1: 320, y1: 68, x2: 320, y2: 205, stroke: '#15803d', 'stroke-width': 12, 'stroke-linecap': 'round' }));
        svg.appendChild(svgEl('ellipse', { cx: 245, cy: 130, rx: 52, ry: 22, fill: '#22c55e', transform: 'rotate(-20 245 130)' }));
        svg.appendChild(svgEl('ellipse', { cx: 395, cy: 130, rx: 52, ry: 22, fill: '#22c55e', transform: 'rotate(20 395 130)' }));
        svg.appendChild(svgEl('circle', { cx: 320, cy: 62, r: 28, fill: '#fb7185', stroke: '#fff1f2', 'stroke-width': 4 }));
        svg.appendChild(svgEl('circle', { cx: 320, cy: 62, r: 11, fill: '#facc15' }));
        svg.appendChild(svgEl('path', { d: 'M320 205 C295 225 270 232 248 242 M320 205 C345 225 370 232 392 242 M320 205 L320 245', stroke: '#92400e', 'stroke-width': 4, fill: 'none' }));
      },
    });
  }

  function renderCycleLoop(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var nodes = Array.isArray(p.nodes) && p.nodes.length > 0 ? p.nodes : ['起點', '變化', '結果', '循環'];
    var svg = svgEl('svg', { viewBox: '0 0 640 245', role: 'img', 'aria-label': '循環流程圖' });
    stageEl.appendChild(svg);

    function draw(activeVal) {
      clearEl(svg);
      var idx = Math.max(0, Math.min(nodes.length - 1, Math.round(activeVal)));
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 220, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      svg.appendChild(svgEl('ellipse', { cx: 320, cy: 124, rx: 190, ry: 74, fill: 'none', stroke: '#38bdf8', 'stroke-width': 4, 'stroke-dasharray': '10 6' }));
      for (var i = 0; i < nodes.length; i += 1) {
        var ang = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
        var nx = 320 + Math.cos(ang) * 190;
        var ny = 124 + Math.sin(ang) * 74;
        var isSel = i === idx;
        svg.appendChild(svgEl('rect', {
          x: nx - 92,
          y: ny - 24,
          width: 184,
          height: 48,
          rx: 14,
          fill: isSel ? '#0284c7' : '#ffffff',
          stroke: isSel ? '#0369a1' : '#94a3b8',
          'stroke-width': isSel ? 3 : 2,
        }));
        var label = String(nodes[i]);
        if (label.length > 12) label = label.slice(0, 12) + '…';
        svg.appendChild(svgEl('text', {
          x: nx,
          y: ny + 5,
          'text-anchor': 'middle',
          fill: isSel ? '#ffffff' : '#0f172a',
          'font-size': 13,
          'font-weight': 900,
        }, (i + 1) + '. ' + label));
      }
      svg.appendChild(svgEl('text', { x: 320, y: 128, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 14, 'font-weight': 900 }, '循環階段 ' + (idx + 1) + '/' + nodes.length));
    }

    var opts = nodes.map(function (text, i) {
      return { value: String(i), label: (i + 1) + '. ' + String(text).slice(0, 8) };
    });
    var descEl = ctx.primitives.el('div', { className: 'univ-analogy' });
    controlsEl.appendChild(descEl);

    ctx.primitives.createExperimentToggle(controlsEl, {
      label: '切換循環階段',
      initial: '0',
      options: opts,
      onChange: function (v) {
        var i = Number(v);
        draw(i);
        ctx.setZhuyinText(descEl, 'cycle-desc-' + i, '階段 ' + (i + 1) + '：' + String(nodes[i] || ''));
      },
    });
  }

  function renderWaterStates(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var mode = String(p.mode || 'states');
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var svg = svgEl('svg', { viewBox: '0 0 640 215', role: 'img', 'aria-label': '水的現象與變化實驗' });
    stageEl.appendChild(svg);

    if (mode === 'capillary') {
      function drawCapillary(val) {
        clearEl(svg);
        var narrow = val === 'narrow';
        var h1 = narrow ? 102 : 44;
        var h2 = narrow ? 68 : 28;
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
        svg.appendChild(svgEl('rect', { x: 150, y: 148, width: 340, height: 42, rx: 8, fill: '#38bdf8', opacity: '0.75' }));
        // 左管：較窄細縫
        svg.appendChild(svgEl('rect', { x: 235, y: 52, width: 22, height: 112, fill: '#ffffff', stroke: '#334155', 'stroke-width': 2.5 }));
        svg.appendChild(svgEl('rect', { x: 237, y: 162 - h1, width: 18, height: h1, fill: '#0284c7' }));
        svg.appendChild(svgEl('text', { x: 246, y: 180, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 13, 'font-weight': 900 }, narrow ? '細縫窄（高）' : '光滑無細縫'));
        // 右管：較寬細縫
        svg.appendChild(svgEl('rect', { x: 365, y: 52, width: 42, height: 112, fill: '#ffffff', stroke: '#334155', 'stroke-width': 2.5 }));
        svg.appendChild(svgEl('rect', { x: 367, y: 162 - h2, width: 38, height: h2, fill: '#0ea5e9' }));
        svg.appendChild(svgEl('text', { x: 386, y: 180, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 13, 'font-weight': 900 }, narrow ? '細縫寬（低）' : '塑膠玻璃'));
        svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
          narrow ? '毛細現象：細縫越窄，水柱爬升越高！' : '沒有細縫（光滑塑膠／玻璃），水幾乎吸不上來！'));
      }
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '比較細縫寬窄與材質',
        initial: 'narrow',
        options: [
          { value: 'narrow', label: '比較細縫寬 vs 窄' },
          { value: 'none', label: '比較有無細縫材質' },
        ],
        onChange: drawCapillary,
      });
      return;
    }

    if (mode === 'siphon') {
      function drawSiphon(val) {
        clearEl(svg);
        var flowing = val === 'flow';
        var filled = val !== 'air';
        var outLow = val === 'flow';
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: flowing ? '#ecfdf5' : '#fff1f2', stroke: flowing ? '#34d399' : '#fda4af', 'stroke-width': 2 }));
        // 魚缸（左）
        svg.appendChild(svgEl('rect', { x: 120, y: 82, width: 140, height: 76, rx: 6, fill: '#bae6fd', stroke: '#0284c7', 'stroke-width': 3 }));
        // 彎管
        var outY = outLow ? 174 : 74;
        svg.appendChild(svgEl('path', {
          d: 'M190 120 L190 58 Q190 46 210 46 L410 46 Q430 46 430 62 L430 ' + outY,
          fill: 'none',
          stroke: filled ? '#0284c7' : '#94a3b8',
          'stroke-width': 10,
          'stroke-dasharray': filled ? 'none' : '12 8',
          'stroke-linecap': 'round',
        }));
        if (flowing) {
          svg.appendChild(svgEl('circle', { cx: 430, cy: 186, r: 7, fill: '#0284c7' }));
        }
        var title = val === 'flow'
          ? '✅ 虹吸成功：管內裝滿水 ＋ 出水口低於水面！'
          : val === 'air'
            ? '❌ 失敗：管內有空氣泡，水流會中斷！'
            : '❌ 失敗：出水口高於魚缸水面，水不會流出！';
        svg.appendChild(svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: flowing ? '#065f46' : '#9f1239', 'font-size': 16, 'font-weight': 900 }, title));
        svg.appendChild(svgEl('text', { x: 190, y: 180, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 13, 'font-weight': 900 }, '魚缸水面'));
        svg.appendChild(svgEl('text', { x: 485, y: Math.min(182, outY + 4), 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 13, 'font-weight': 900 }, outLow ? '出水口較低' : '出水口較高'));
      }
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '切換虹吸條件',
        initial: 'flow',
        options: [
          { value: 'flow', label: '滿水＋低出口' },
          { value: 'air', label: '管內有空氣' },
          { value: 'high', label: '出口高於水面' },
        ],
        onChange: drawSiphon,
      });
      return;
    }

    if (mode === 'communicating') {
      function drawComm(val) {
        clearEl(svg);
        var tilted = val === 'tilt';
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
        // 三管連通器
        svg.appendChild(svgEl('rect', { x: 150, y: 148, width: 340, height: 22, rx: 8, fill: '#0ea5e9' }));
        var offsets = tilted ? [0, 0, 0] : [0, 0, 0];
        var widths = [28, 56, 20];
        var xs = [165, 292, 452];
        var waterY = 104;
        for (var i = 0; i < 3; i += 1) {
          svg.appendChild(svgEl('rect', { x: xs[i], y: 64 + offsets[i], width: widths[i], height: 96, fill: '#ffffff', stroke: '#334155', 'stroke-width': 2.5 }));
          svg.appendChild(svgEl('rect', { x: xs[i] + 2, y: waterY, width: widths[i] - 4, height: 160 - waterY, fill: '#38bdf8' }));
        }
        svg.appendChild(svgEl('line', { x1: 130, y1: waterY, x2: 510, y2: waterY, stroke: '#e11d48', 'stroke-width': 2.5, 'stroke-dasharray': '8 5' }));
        svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
          tilted ? '連通管靜止時：不論傾斜或粗細，各管水面仍維持水平！' : '連通管原理：底部相通時，靜止水面永遠等高且平行地面！'));
      }
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '切換連通管狀態',
        initial: 'flat',
        options: [
          { value: 'flat', label: '粗細不同管子' },
          { value: 'tilt', label: '傾斜觀察水面' },
        ],
        onChange: drawComm,
      });
      return;
    }

    if (mode === 'heat') {
      function drawHeat(val) {
        clearEl(svg);
        var label = val === 'cond' ? '熱傳導：固體（如金屬湯匙）從高溫傳到低溫'
          : val === 'conv' ? '熱對流：液體與氣體受熱上升、遇冷下降形成循環'
          : '熱輻射：不需介質也能傳熱（例：太陽溫暖地球）';
        var col = val === 'cond' ? '#fb923c' : val === 'conv' ? '#38bdf8' : '#facc15';
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#fffbeb', stroke: col, 'stroke-width': 3 }));
        svg.appendChild(svgEl('text', { x: 320, y: 108, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 18, 'font-weight': 900 }, label));
      }
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '切換熱傳播方式',
        initial: 'cond',
        options: [
          { value: 'cond', label: '熱傳導（固體）' },
          { value: 'conv', label: '熱對流（流體）' },
          { value: 'rad', label: '熱輻射（無介質）' },
        ],
        onChange: drawHeat,
      });
      return;
    }

    var isSolution = mode === 'solution';
    var stateMeta = isSolution
      ? [
          { value: '0', label: '少量溶質（未飽和）', title: '完全溶解，水仍澄清', color: '#bae6fd' },
          { value: '1', label: '適中溶質（均勻分散）', title: '持續攪拌或升溫可溶解更多', color: '#7dd3fc' },
          { value: '2', label: '過量溶質（達飽和）', title: '杯底出現沉澱，表示已達溶解上限', color: '#38bdf8' },
        ]
      : [
          { value: '0', label: '冰（固體）', title: '粒子緊密整齊排列，形狀固定', color: '#e0f2fe' },
          { value: '1', label: '水（液體）', title: '會隨容器改變形狀，體積大致不變', color: '#7dd3fc' },
          { value: '2', label: '水蒸氣（氣體）', title: '受熱蒸發擴散到空氣中，肉眼看不見', color: '#f8fafc' },
        ];

    function draw(modeIdx) {
      clearEl(svg);
      var info = stateMeta[modeIdx] || stateMeta[0];
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      svg.appendChild(svgEl('rect', { x: 230, y: 54, width: 180, height: 126, rx: 12, fill: info.color, stroke: '#0284c7', 'stroke-width': 4 }));
      var count = isSolution ? (modeIdx + 1) * 5 : 9;
      for (var i = 0; i < count; i += 1) {
        var cx = modeIdx === 0 && !isSolution ? 275 + (i % 3) * 45 : 255 + ((i * 37) % 130);
        var cy = modeIdx === 0 && !isSolution ? 84 + Math.floor(i / 3) * 32 : (isSolution && modeIdx === 2 && i > 10 ? 166 : 74 + ((i * 29) % 86));
        svg.appendChild(svgEl('circle', { cx: cx, cy: cy, r: 7, fill: isSolution ? '#f59e0b' : '#0284c7', opacity: modeIdx === 2 && !isSolution ? '0.45' : '0.9' }));
      }
      svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 }, info.label + '：' + info.title));
    }

    ctx.primitives.createExperimentToggle(controlsEl, {
      label: isSolution ? '切換溶解程度' : '切換水三態',
      initial: String(Math.max(0, Math.min(2, Math.round(num(p.level, 1))))),
      options: stateMeta.map(function (s) { return { value: s.value, label: s.label }; }),
      onChange: function (v) { draw(Number(v)); },
    });
  }

  function renderLightOptics(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var mode = String(p.mode || 'reflection');
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var svg = svgEl('svg', { viewBox: '0 0 640 215', role: 'img', 'aria-label': '光與聲音實驗' });
    stageEl.appendChild(svg);

    if (mode === 'shadow') {
      function drawShadow(deg) {
        clearEl(svg);
        var elev = Math.max(15, Math.min(75, Math.round(deg)));
        var shadowLen = Math.round(180 * Math.cos(elev * Math.PI / 180) / Math.max(0.32, Math.sin(elev * Math.PI / 180)));
        shadowLen = Math.max(40, Math.min(260, shadowLen));
        var rad = elev * Math.PI / 180;
        var sx = 240 - Math.cos(rad) * 115;
        var sy = 166 - Math.sin(rad) * 115;
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
        svg.appendChild(svgEl('line', { x1: 60, y1: 166, x2: 580, y2: 166, stroke: '#475569', 'stroke-width': 4 }));
        svg.appendChild(svgEl('circle', { cx: sx, cy: sy, r: 16, fill: '#facc15', stroke: '#d97706', 'stroke-width': 2.5 }));
        svg.appendChild(svgEl('line', { x1: sx, y1: sy, x2: 240 + shadowLen, y2: 166, stroke: '#fbbf24', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }));
        svg.appendChild(svgEl('rect', { x: 232, y: 102, width: 16, height: 64, rx: 3, fill: '#0284c7' }));
        svg.appendChild(svgEl('rect', { x: 248, y: 161, width: shadowLen, height: 10, rx: 4, fill: '#334155', opacity: '0.8' }));
        svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
          '光源仰角 ' + elev + '° → 光沿直線前進，影子長約 ' + shadowLen + '（仰角越高影子越短）'));
      }
      ctx.primitives.createSliderLab(controlsEl, {
        label: '調整太陽 / 光源仰角',
        min: 20,
        max: 75,
        step: 5,
        initial: 45,
        format: function (v) { return Math.round(v) + '°'; },
        onChange: drawShadow,
      });
      return;
    }

    if (mode === 'refraction') {
      function drawRefraction(deg) {
        clearEl(svg);
        var inc = Math.max(15, Math.min(70, Math.round(deg)));
        var radIn = inc * Math.PI / 180;
        var radOut = Math.asin(Math.sin(radIn) / 1.33);
        var mx = 320;
        var my = 112;
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 100, rx: 12, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
        svg.appendChild(svgEl('rect', { x: 14, y: 112, width: 612, height: 90, rx: 12, fill: '#bae6fd', stroke: '#0284c7', 'stroke-width': 2 }));
        svg.appendChild(svgEl('line', { x1: mx, y1: 42, x2: mx, y2: 186, stroke: '#94a3b8', 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
        svg.appendChild(svgEl('line', { x1: mx - Math.sin(radIn) * 86, y1: my - Math.cos(radIn) * 86, x2: mx, y2: my, stroke: '#f59e0b', 'stroke-width': 4 }));
        svg.appendChild(svgEl('line', { x1: mx, y1: my, x2: mx + Math.sin(radOut) * 82, y2: my + Math.cos(radOut) * 82, stroke: '#0284c7', 'stroke-width': 4 }));
        var outDeg = Math.round(radOut * 180 / Math.PI);
        svg.appendChild(svgEl('text', { x: 320, y: 36, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
          '光的折射：空氣斜射入水中，入射角 ' + inc + '° → 折射角 ' + outDeg + '°（向法線偏折）'));
        svg.appendChild(svgEl('text', { x: 90, y: 98, fill: '#475569', 'font-size': 13, 'font-weight': 800 }, '空氣'));
        svg.appendChild(svgEl('text', { x: 90, y: 142, fill: '#0369a1', 'font-size': 13, 'font-weight': 800 }, '水'));
      }
      ctx.primitives.createSliderLab(controlsEl, {
        label: '調整斜射入水角度',
        min: 15,
        max: 70,
        step: 5,
        initial: Math.max(15, Math.min(70, Math.round(num(p.angle, 45)))),
        format: function (v) { return Math.round(v) + '°'; },
        onChange: drawRefraction,
      });
      return;
    }

    var isSound = mode === 'sound';
    function draw(val) {
      clearEl(svg);
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      if (isSound) {
        var amp = Math.max(10, Math.min(68, val));
        var pts = [];
        for (var x = 60; x <= 580; x += 8) {
          var y = 112 + Math.sin((x - 60) / 26) * amp;
          pts.push(x + ',' + Math.round(y));
        }
        svg.appendChild(svgEl('polyline', { fill: 'none', stroke: '#7c3aed', 'stroke-width': 4, points: pts.join(' ') }));
        svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#5b21b6', 'font-size': 16, 'font-weight': 900 },
          '振動幅度：' + Math.round(amp) + (amp > 42 ? '（較大聲）' : '（較小聲）')));
      } else {
        var deg = Math.max(15, Math.min(75, val));
        var rad = deg * Math.PI / 180;
        var mx = 320;
        var my = 166;
        svg.appendChild(svgEl('line', { x1: 120, y1: my, x2: 520, y2: my, stroke: '#334155', 'stroke-width': 6 }));
        svg.appendChild(svgEl('line', { x1: mx, y1: 48, x2: mx, y2: my, stroke: '#94a3b8', 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
        var len = 115;
        svg.appendChild(svgEl('line', { x1: mx - Math.sin(rad) * len, y1: my - Math.cos(rad) * len, x2: mx, y2: my, stroke: '#f59e0b', 'stroke-width': 4 }));
        svg.appendChild(svgEl('line', { x1: mx, y1: my, x2: mx + Math.sin(rad) * len, y2: my - Math.cos(rad) * len, stroke: '#0284c7', 'stroke-width': 4 }));
        svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
          '入射角 ' + Math.round(deg) + '° ＝ 反射角 ' + Math.round(deg) + '°'));
      }
    }

    ctx.primitives.createSliderLab(controlsEl, {
      label: isSound ? '調整敲擊力度（振幅）' : '調整入射光角度',
      min: 15,
      max: 70,
      step: 5,
      initial: Math.max(15, Math.min(70, Math.round(num(p.angle, 45)))),
      format: function (v) { return Math.round(v) + (isSound ? ' 單位' : '°'); },
      onChange: draw,
    });
  }

  function renderCircuitSwitch(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var svg = svgEl('svg', { viewBox: '0 0 640 215', role: 'img', 'aria-label': '電路開關通路圖' });
    stageEl.appendChild(svg);

    function draw(mode) {
      clearEl(svg);
      var closed = mode === '1';
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: closed ? '#fefce8' : '#f8fafc', stroke: closed ? '#facc15' : '#cbd5e1', 'stroke-width': 2 }));
      svg.appendChild(svgEl('path', { d: 'M160 154 L160 72 L480 72 L480 154 L365 154 M275 154 L160 154', fill: 'none', stroke: closed ? '#f59e0b' : '#64748b', 'stroke-width': 5 }));
      svg.appendChild(svgEl('line', { x1: 275, y1: 154, x2: closed ? 365 : 345, y2: closed ? 154 : 112, stroke: closed ? '#059669' : '#e11d48', 'stroke-width': 6, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('rect', { x: 132, y: 92, width: 56, height: 40, rx: 8, fill: '#0284c7' }));
      svg.appendChild(svgEl('text', { x: 160, y: 117, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 13, 'font-weight': 900 }, '電池'));
      svg.appendChild(svgEl('circle', { cx: 480, cy: 112, r: 26, fill: closed ? '#fde047' : '#e2e8f0', stroke: closed ? '#d97706' : '#64748b', 'stroke-width': 3 }));
      svg.appendChild(svgEl('text', { x: 480, y: 117, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 13, 'font-weight': 900 }, closed ? '發亮' : '熄滅'));
      svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: closed ? '#065f46' : '#9f1239', 'font-size': 16, 'font-weight': 900 },
        closed ? '開關接通 → 形成通路，燈泡亮起來！' : '開關打開 → 變成斷路，電流無法通過'));
    }

    ctx.primitives.createExperimentToggle(controlsEl, {
      label: '切換電路開關',
      initial: Number(p.closed) === 0 ? '0' : '1',
      options: [
        { value: '1', label: '接通（通路）' },
        { value: '0', label: '打開（斷路）' },
      ],
      onChange: draw,
    });
  }

  function renderMagnetForce(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var mode = String(p.mode || 'poles');
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '力與運動實驗圖' });
    stageEl.appendChild(svg);

    if (mode === 'gravity') {
      function drawGravity(val) {
        clearEl(svg);
        var rest = val === 'rest';
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f0f9ff', stroke: '#7dd3fc', 'stroke-width': 2 }));
        svg.appendChild(svgEl('rect', { x: 120, y: 150, width: 400, height: 22, rx: 8, fill: '#94a3b8' }));
        svg.appendChild(svgEl('circle', { cx: 320, cy: rest ? 124 : 84, r: 24, fill: '#ef4444' }));
        svg.appendChild(svgEl('line', { x1: 320, y1: rest ? 124 : 84, x2: 320, y2: rest ? 174 : 138, stroke: '#0284c7', 'stroke-width': 6 }));
        if (rest) {
          svg.appendChild(svgEl('line', { x1: 344, y1: 150, x2: 344, y2: 100, stroke: '#059669', 'stroke-width': 6 }));
        }
        svg.appendChild(svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
          rest ? '靜止平衡：向下的地球引力 ＝ 向上的桌面支撐力' : '地球引力永遠垂直指向地心，放手就會往下掉落！'));
      }
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '觀察重力與平衡',
        initial: 'fall',
        options: [
          { value: 'fall', label: '空中落下（受重力）' },
          { value: 'rest', label: '桌面靜止（二力平衡）' },
        ],
        onChange: drawGravity,
      });
      return;
    }

    if (mode === 'friction') {
      function drawFriction(val) {
        clearEl(svg);
        var rough = val === 'rough';
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: rough ? '#fff7ed' : '#f0f9ff', stroke: rough ? '#fdba74' : '#7dd3fc', 'stroke-width': 2 }));
        svg.appendChild(svgEl('rect', { x: 90, y: 142, width: 460, height: 22, rx: 6, fill: rough ? '#92400e' : '#38bdf8' }));
        svg.appendChild(svgEl('rect', { x: 260, y: 94, width: 100, height: 48, rx: 10, fill: '#f59e0b' }));
        svg.appendChild(svgEl('line', { x1: 360, y1: 118, x2: 455, y2: 118, stroke: '#059669', 'stroke-width': 6 }));
        svg.appendChild(svgEl('line', { x1: 260, y1: 118, x2: rough ? 150 : 215, y2: 118, stroke: '#e11d48', 'stroke-width': 6 }));
        svg.appendChild(svgEl('text', { x: 320, y: 42, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 16, 'font-weight': 900 },
          rough ? '粗糙表面：摩擦力較大，阻擋前進越明顯！' : '光滑表面：摩擦力較小，物體滑得比較遠！'));
        svg.appendChild(svgEl('text', { x: 408, y: 104, 'text-anchor': 'middle', fill: '#065f46', 'font-size': 13, 'font-weight': 900 }, '推力 →'));
        svg.appendChild(svgEl('text', { x: rough ? 205 : 236, y: 104, 'text-anchor': 'middle', fill: '#9f1239', 'font-size': 13, 'font-weight': 900 }, '← 摩擦力'));
      }
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '切換接觸面材質',
        initial: 'rough',
        options: [
          { value: 'rough', label: '粗糙砂紙（摩擦大）' },
          { value: 'smooth', label: '光滑桌面（摩擦小）' },
        ],
        onChange: drawFriction,
      });
      return;
    }

    if (mode === 'compass') {
      function drawCompass(val) {
        clearEl(svg);
        var near = val === 'near';
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
        svg.appendChild(svgEl('circle', { cx: 290, cy: 114, r: 58, fill: '#ffffff', stroke: '#0284c7', 'stroke-width': 4 }));
        var x2 = near ? 340 : 290;
        var y2 = near ? 114 : 66;
        var x1 = near ? 240 : 290;
        var y1 = near ? 114 : 162;
        svg.appendChild(svgEl('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: '#e11d48', 'stroke-width': 8, 'stroke-linecap': 'round' }));
        if (near) {
          svg.appendChild(svgEl('rect', { x: 420, y: 92, width: 88, height: 44, rx: 8, fill: '#2563eb' }));
          svg.appendChild(svgEl('text', { x: 464, y: 121, 'text-anchor': 'middle', fill: '#fff', 'font-size': 18, 'font-weight': 900 }, 'S 磁鐵'));
        }
        svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
          near ? '磁鐵靠近：指針被磁場干擾而發生偏轉！' : '遠離磁鐵與鐵製品：指北針受地磁引導穩定指向北方！'));
      }
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '測試指北針偏轉',
        initial: 'earth',
        options: [
          { value: 'earth', label: '只受地磁（指北）' },
          { value: 'near', label: '磁鐵靠近（偏轉）' },
        ],
        onChange: drawCompass,
      });
      return;
    }

    if (mode === 'gears') {
      function drawGears(val) {
        clearEl(svg);
        var belt = val === 'belt';
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
        var g2x = belt ? 430 : 352;
        if (belt) {
          svg.appendChild(svgEl('line', { x1: 230, y1: 68, x2: 430, y2: 86, stroke: '#475569', 'stroke-width': 5 }));
          svg.appendChild(svgEl('line', { x1: 230, y1: 160, x2: 430, y2: 142, stroke: '#475569', 'stroke-width': 5 }));
        }
        svg.appendChild(svgEl('circle', { cx: 230, cy: 114, r: 46, fill: '#bae6fd', stroke: '#0284c7', 'stroke-width': 5, 'stroke-dasharray': '10 6' }));
        svg.appendChild(svgEl('circle', { cx: g2x, cy: 114, r: 28, fill: '#fde68a', stroke: '#d97706', 'stroke-width': 5, 'stroke-dasharray': '8 5' }));
        svg.appendChild(svgEl('text', { x: 230, y: 120, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, '順時針 ↻'));
        svg.appendChild(svgEl('text', { x: g2x, y: 120, 'text-anchor': 'middle', fill: '#92400e', 'font-size': 14, 'font-weight': 900 }, belt ? '順時針 ↻' : '逆時針 ↺'));
        svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
          belt ? '皮帶／鍊條傳動：兩輪轉向相同，小輪轉得較快！' : '齒輪直接互咬：相鄰兩輪轉向相反，小輪轉得較快！'));
      }
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '切換動力傳送方式',
        initial: 'gear',
        options: [
          { value: 'gear', label: '齒輪互咬（反向）' },
          { value: 'belt', label: '皮帶鍊條（同向）' },
        ],
        onChange: drawGears,
      });
      return;
    }

    function draw(m) {
      clearEl(svg);
      var attract = m === 'attract';
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      var gap = attract ? 16 : 64;
      svg.appendChild(svgEl('rect', { x: 170 - gap / 2, y: 88, width: 70, height: 48, rx: 8, fill: '#2563eb' }));
      svg.appendChild(svgEl('rect', { x: 240 - gap / 2, y: 88, width: 70, height: 48, rx: 8, fill: '#e11d48' }));
      svg.appendChild(svgEl('text', { x: 205 - gap / 2, y: 118, 'text-anchor': 'middle', fill: '#fff', 'font-size': 18, 'font-weight': 900 }, 'S'));
      svg.appendChild(svgEl('text', { x: 275 - gap / 2, y: 118, 'text-anchor': 'middle', fill: '#fff', 'font-size': 18, 'font-weight': 900 }, 'N'));

      svg.appendChild(svgEl('rect', { x: 330 + gap / 2, y: 88, width: 70, height: 48, rx: 8, fill: attract ? '#2563eb' : '#e11d48' }));
      svg.appendChild(svgEl('rect', { x: 400 + gap / 2, y: 88, width: 70, height: 48, rx: 8, fill: attract ? '#e11d48' : '#2563eb' }));
      svg.appendChild(svgEl('text', { x: 365 + gap / 2, y: 118, 'text-anchor': 'middle', fill: '#fff', 'font-size': 18, 'font-weight': 900 }, attract ? 'S' : 'N'));
      svg.appendChild(svgEl('text', { x: 435 + gap / 2, y: 118, 'text-anchor': 'middle', fill: '#fff', 'font-size': 18, 'font-weight': 900 }, attract ? 'N' : 'S'));

      svg.appendChild(svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: attract ? '#065f46' : '#9f1239', 'font-size': 17, 'font-weight': 900 },
        attract ? '異極相吸（N ↔ S 互相拉近）' : '同極相斥（N ↔ N 互相推開）'));
    }

    ctx.primitives.createExperimentToggle(controlsEl, {
      label: '切換磁極組合',
      initial: Number(p.state) === 1 ? 'repel' : 'attract',
      options: [
        { value: 'attract', label: 'N 面對 S（相吸）' },
        { value: 'repel', label: 'N 面對 N（相斥）' },
      ],
      onChange: draw,
    });
  }

  function renderLeverBalance(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var loadArm = Math.max(1, Math.min(6, Math.round(num(p.loadArm, 2))));
    var effort0 = Math.max(1, Math.min(6, Math.round(num(p.effortArm, 4))));

    var svg = svgEl('svg', { viewBox: '0 0 640 215', role: 'img', 'aria-label': '槓桿平衡實驗' });
    stageEl.appendChild(svg);

    function draw(effortVal) {
      clearEl(svg);
      var effortArm = Math.max(1, Math.min(6, Math.round(effortVal)));
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 190, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      svg.appendChild(svgEl('polygon', { points: '320,126 294,174 346,174', fill: '#f59e0b' }));
      svg.appendChild(svgEl('line', { x1: 320 - loadArm * 36, y1: 126, x2: 320 + effortArm * 36, y2: 126, stroke: '#0f172a', 'stroke-width': 8, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('rect', { x: 320 - loadArm * 36 - 24, y: 78, width: 48, height: 42, rx: 8, fill: '#e11d48' }));
      svg.appendChild(svgEl('text', { x: 320 - loadArm * 36, y: 104, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 13, 'font-weight': 900 }, '抗力'));
      svg.appendChild(svgEl('rect', { x: 320 + effortArm * 36 - 24, y: 84, width: 48, height: 36, rx: 8, fill: '#0284c7' }));
      svg.appendChild(svgEl('text', { x: 320 + effortArm * 36, y: 107, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 13, 'font-weight': 900 }, '施力'));
      var status = effortArm > loadArm ? '施力臂較長 → 省力！' : effortArm < loadArm ? '施力臂較短 → 費力！' : '兩臂等長 → 不省力也不費力';
      svg.appendChild(svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 16, 'font-weight': 900 },
        '抗力臂 ' + loadArm + ' 格 vs. 施力臂 ' + effortArm + ' 格：' + status));
    }

    ctx.primitives.createSliderLab(controlsEl, {
      label: '調整施力臂長度',
      min: 1,
      max: 6,
      step: 1,
      initial: effort0,
      format: function (v) { return Math.round(v) + ' 格'; },
      onChange: draw,
    });
  }

  window.EduUnivScience = {
    plant_anatomy: renderPlantAnatomy,
    cycle_loop: renderCycleLoop,
    water_states: renderWaterStates,
    light_optics: renderLightOptics,
    circuit_switch: renderCircuitSwitch,
    magnet_force: renderMagnetForce,
    lever_balance: renderLeverBalance,
  };
})();
