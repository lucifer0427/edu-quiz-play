(function () {
  'use strict';

  function num(val, fallback) {
    var n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function renderNumberLine(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var min = num(p.min, 0);
    var max = num(p.max, 10);
    if (max <= min) max = min + 10;
    var step = num(p.step, Math.max(1, Math.round((max - min) / 10)));
    if (step <= 0) step = 1;
    var initial = num(p.highlight !== undefined ? p.highlight : p.highlightStart, min);
    var hs = p.highlightStart !== undefined ? num(p.highlightStart, min) : null;
    var he = p.highlightEnd !== undefined ? num(p.highlightEnd, max) : null;
    var markers = Array.isArray(p.markers) ? p.markers : null;

    var svg = svgEl('svg', { viewBox: '0 0 640 165', role: 'img', 'aria-label': '互動數線' });
    stageEl.appendChild(svg);

    function draw(val) {
      clearEl(svg);
      var x0 = 48;
      var x1 = 592;
      var span = max - min;
      function toX(v) {
        return x0 + ((v - min) / span) * (x1 - x0);
      }

      svg.appendChild(svgEl('rect', { x: 10, y: 12, width: 620, height: 140, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      svg.appendChild(svgEl('line', { x1: x0 - 12, y1: 92, x2: x1 + 14, y2: 92, stroke: '#0f172a', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('polygon', { points: (x1 + 22) + ',92 ' + (x1 + 8) + ',84 ' + (x1 + 8) + ',100', fill: '#0f172a' }));

      if (hs !== null && he !== null && he > hs) {
        svg.appendChild(svgEl('rect', {
          x: toX(hs),
          y: 78,
          width: Math.max(4, toX(he) - toX(hs)),
          height: 28,
          rx: 6,
          fill: '#bae6fd',
          opacity: '0.85',
        }));
      }

      var ticks = [];
      for (var t = min; t <= max && ticks.length <= 16; t += step) {
        ticks.push(Math.round(t * 100) / 100);
      }
      if (ticks[ticks.length - 1] !== max && ticks.length <= 18) {
        ticks.push(max);
      }
      for (var i = 0; i < ticks.length; i += 1) {
        var tx = toX(ticks[i]);
        svg.appendChild(svgEl('line', { x1: tx, y1: 82, x2: tx, y2: 102, stroke: '#475569', 'stroke-width': 2.5 }));
        svg.appendChild(svgEl('text', { x: tx, y: 126, 'text-anchor': 'middle', fill: '#334155', 'font-size': 14, 'font-weight': 800 }, String(ticks[i])));
      }

      if (markers) {
        for (var m = 0; m < markers.length; m += 1) {
          var mv = num(markers[m], min);
          var mx = toX(Math.min(max, Math.max(min, mv)));
          svg.appendChild(svgEl('circle', { cx: mx, cy: 92, r: 7, fill: '#f59e0b', stroke: '#ffffff', 'stroke-width': 2 }));
        }
      }

      var cx = toX(Math.min(max, Math.max(min, val)));
      svg.appendChild(svgEl('line', { x1: toX(min), y1: 92, x2: cx, y2: 92, stroke: '#0284c7', 'stroke-width': 6, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('circle', { cx: cx, cy: 92, r: 12, fill: '#0284c7', stroke: '#ffffff', 'stroke-width': 3 }));
      svg.appendChild(svgEl('rect', { x: cx - 32, y: 30, width: 64, height: 34, rx: 10, fill: '#0284c7' }));
      svg.appendChild(svgEl('text', { x: cx, y: 53, 'text-anchor': 'middle', fill: '#ffffff', 'font-size': 16, 'font-weight': 900 }, String(Math.round(val * 100) / 100)));
    }

    var ip = spec.interactiveParam;
    ctx.primitives.createSliderLab(controlsEl, {
      label: (ip && ip.label) || '移動數線指標',
      min: min,
      max: max,
      step: step,
      initial: Math.min(max, Math.max(min, initial)),
      format: function (v) {
        return String(Math.round(v * 100) / 100) + ((ip && ip.unit) ? ' ' + ip.unit : '');
      },
      onChange: draw,
    });
  }

  function renderFractionBar(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var denom = Math.max(2, Math.round(num(p.denominator, 4)));
    var numer = Math.max(0, Math.round(num(p.numerator, 1)));
    var scale = Math.max(1, Math.min(4, Math.round(num(p.scaleFactor, 1))));
    var isGrid = denom > 12;

    var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '分數條圖解' });
    stageEl.appendChild(svg);

    function draw(val) {
      clearEl(svg);
      if (isGrid) {
        var gridDen = Math.min(100, denom);
        var cols = gridDen === 100 ? 10 : Math.ceil(Math.sqrt(gridDen));
        var rows = Math.ceil(gridDen / cols);
        var pct = Math.round((numer / denom) * 1000) / 10;
        var exactEq = (numer * 100) % denom === 0;
        svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
        svg.appendChild(svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 17, 'font-weight': 900 },
          numer + '/' + denom + (exactEq ? ' ＝ ' + pct + '%' : ' ≈ ' + pct + '%')));
        var cell = Math.min(14, Math.floor(130 / Math.max(rows, cols)));
        var startX = 320 - (cols * cell) / 2;
        var startY = 52;
        var filled = Math.min(gridDen, Math.round((numer / denom) * gridDen));
        for (var idx = 0; idx < gridDen; idx += 1) {
          var r = Math.floor(idx / cols);
          var c = idx % cols;
          svg.appendChild(svgEl('rect', {
            x: startX + c * cell,
            y: startY + r * cell,
            width: cell - 1,
            height: cell - 1,
            fill: idx < filled ? '#38bdf8' : '#e2e8f0',
          }));
        }
        return;
      }

      var bars = Math.max(1, Math.min(4, Math.ceil(numer / denom)));
      var k = numer > denom ? 1 : Math.max(1, Math.min(4, Math.round(val)));
      var totalParts = denom * k;
      var filledParts = numer * k;
      var barW = bars > 1 ? Math.floor((540 - (bars - 1) * 14) / bars) : 540;
      var x0 = 50;
      var whole = Math.floor(numer / denom);
      var rem = numer % denom;
      var mixed = whole > 0 && rem > 0 ? '（' + whole + '又' + rem + '/' + denom + '）' : (rem === 0 && whole > 0 ? '（＝ ' + whole + '）' : '');
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      svg.appendChild(svgEl('text', { x: 320, y: 44, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 17, 'font-weight': 900 },
        numer + '/' + denom + mixed + (k > 1 ? ' ＝ ' + filledParts + '/' + totalParts + '（擴分 ×' + k + '）' : '')));

      for (var bIdx = 0; bIdx < bars; bIdx += 1) {
        var bx = x0 + bIdx * (barW + 14);
        var w1 = barW / denom;
        for (var i = 0; i < denom; i += 1) {
          var partGlobal = bIdx * denom + i;
          svg.appendChild(svgEl('rect', {
            x: bx + i * w1,
            y: 66,
            width: Math.max(2, w1),
            height: 40,
            fill: partGlobal < numer ? '#38bdf8' : '#e2e8f0',
            stroke: '#ffffff',
            'stroke-width': 2,
          }));
        }
        if (bars > 1) {
          svg.appendChild(svgEl('text', { x: bx + barW / 2, y: 126, 'text-anchor': 'middle', fill: '#475569', 'font-size': 13, 'font-weight': 800 }, '第 ' + (bIdx + 1) + ' 條'));
        }
      }

      if (bars === 1) {
        svg.appendChild(svgEl('text', { x: x0, y: 128, fill: '#475569', 'font-size': 13, 'font-weight': 800 }, '原本分數：' + numer + ' / ' + denom));
        var w2 = barW / totalParts;
        for (var j = 0; j < totalParts; j += 1) {
          svg.appendChild(svgEl('rect', {
            x: x0 + j * w2,
            y: 138,
            width: Math.max(2, w2),
            height: 30,
            fill: j < filledParts ? '#f59e0b' : '#e2e8f0',
            stroke: '#ffffff',
            'stroke-width': totalParts > 24 ? 0.8 : 1.5,
          }));
        }
      } else {
        svg.appendChild(svgEl('text', { x: 320, y: 158, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 15, 'font-weight': 900 },
          '每一條平分成 ' + denom + ' 份，共塗滿 ' + numer + ' 份' + mixed));
      }
    }

    if (isGrid) {
      draw(1);
      controlsEl.appendChild(ctx.primitives.el('div', { className: 'univ-analogy' },
        '百格圖共 ' + Math.min(100, denom) + ' 格，塗色表示 ' + numer + '/' + denom + '。'));
    } else if (numer > denom) {
      draw(1);
      controlsEl.appendChild(ctx.primitives.el('div', { className: 'univ-analogy' },
        '假分數大於 1：分子 ' + numer + ' ＞ 分母 ' + denom + '，所以需要 ' + Math.ceil(numer / denom) + ' 條等分條來表示！'));
    } else {
      ctx.primitives.createSliderLab(controlsEl, {
        label: (spec.interactiveParam && spec.interactiveParam.label) || '細分等份（等值分數）',
        min: 1,
        max: 4,
        step: 1,
        initial: scale,
        format: function (v) { return '× ' + Math.round(v) + ' 倍細分'; },
        presets: [
          { label: '原圖', value: 1 },
          { label: '×2 擴分', value: 2 },
          { label: '×3 擴分', value: 3 },
        ],
        onChange: draw,
      });
    }
  }

  function renderRectGeometry(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var base0 = Math.max(1, Math.round(num(p.base, 6)));
    var height0 = Math.max(1, Math.round(num(p.height, 4)));
    var topBase = p.topBase !== undefined ? Math.max(1, Math.round(num(p.topBase, Math.max(2, base0 - 2)))) : null;
    var unit = String(p.unit || '公分');
    var shape = String(p.shape || (topBase !== null ? 'trapezoid' : 'rect'));

    var svg = svgEl('svg', { viewBox: '0 0 640 220', role: 'img', 'aria-label': '幾何面積圖解' });
    stageEl.appendChild(svg);

    function draw(bVal) {
      clearEl(svg);
      var b = Math.max(2, Math.round(bVal));
      var h = height0;
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 196, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      var maxDrawW = 340;
      var maxDrawH = 120;
      var px = Math.min(maxDrawW / Math.max(b, 8), maxDrawH / Math.max(h, 5));
      var w = b * px;
      var hh = h * px;
      var ox = 320 - w / 2;
      var oy = 112 - hh / 2;

      var areaLabel = '';
      if (shape === 'triangle') {
        svg.appendChild(svgEl('polygon', {
          points: ox + ',' + (oy + hh) + ' ' + (ox + w) + ',' + (oy + hh) + ' ' + (ox + w * 0.35) + ',' + oy,
          fill: '#bae6fd',
          stroke: '#0284c7',
          'stroke-width': 3,
        }));
        areaLabel = '面積 ＝ ' + b + ' × ' + h + ' ÷ 2 ＝ ' + (b * h / 2) + ' 平方' + unit;
      } else if (shape === 'parallelogram') {
        var skew = Math.min(44, hh * 0.45);
        svg.appendChild(svgEl('polygon', {
          points: (ox + skew) + ',' + oy + ' ' + (ox + w + skew) + ',' + oy + ' ' + (ox + w) + ',' + (oy + hh) + ' ' + ox + ',' + (oy + hh),
          fill: '#bbf7d0',
          stroke: '#059669',
          'stroke-width': 3,
        }));
        svg.appendChild(svgEl('line', { x1: ox + skew, y1: oy, x2: ox + skew, y2: oy + hh, stroke: '#e11d48', 'stroke-width': 2.5, 'stroke-dasharray': '5 4' }));
        areaLabel = '平行四邊形面積 ＝ 底 ' + b + ' × 高 ' + h + ' ＝ ' + (b * h) + ' 平方' + unit;
      } else if (shape === 'trapezoid' && topBase !== null) {
        var tw = Math.min(w - 20, topBase * px);
        svg.appendChild(svgEl('polygon', {
          points: ox + ',' + (oy + hh) + ' ' + (ox + w) + ',' + (oy + hh) + ' ' + (ox + (w + tw) / 2) + ',' + oy + ' ' + (ox + (w - tw) / 2) + ',' + oy,
          fill: '#fde68a',
          stroke: '#d97706',
          'stroke-width': 3,
        }));
        areaLabel = '面積 ＝ (' + topBase + ' + ' + b + ') × ' + h + ' ÷ 2 ＝ ' + ((topBase + b) * h / 2) + ' 平方' + unit;
      } else {
        svg.appendChild(svgEl('rect', { x: ox, y: oy, width: w, height: hh, rx: 4, fill: '#bae6fd', stroke: '#0284c7', 'stroke-width': 3 }));
        if (p.showGrid) {
          for (var gx = 1; gx < b; gx += 1) {
            svg.appendChild(svgEl('line', { x1: ox + gx * px, y1: oy, x2: ox + gx * px, y2: oy + hh, stroke: '#38bdf8', 'stroke-width': 1 }));
          }
          for (var gy = 1; gy < h; gy += 1) {
            svg.appendChild(svgEl('line', { x1: ox, y1: oy + gy * px, x2: ox + w, y2: oy + gy * px, stroke: '#38bdf8', 'stroke-width': 1 }));
          }
        }
        if (p.showSymmetryAxes) {
          svg.appendChild(svgEl('line', { x1: ox + w / 2, y1: oy - 10, x2: ox + w / 2, y2: oy + hh + 10, stroke: '#e11d48', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }));
          svg.appendChild(svgEl('line', { x1: ox - 10, y1: oy + hh / 2, x2: ox + w + 10, y2: oy + hh / 2, stroke: '#e11d48', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }));
        }
        areaLabel = '長 ' + b + ' × 寬 ' + h + ' ＝ ' + (b * h) + ' 平方' + unit;
      }

      svg.appendChild(svgEl('text', { x: 320, y: oy + hh + 24, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': 14, 'font-weight': 800 }, '底 / 長：' + b + ' ' + unit));
      svg.appendChild(svgEl('text', { x: ox - 12, y: oy + hh / 2 + 5, 'text-anchor': 'end', fill: '#0f172a', 'font-size': 14, 'font-weight': 800 }, '高 ' + h));
      svg.appendChild(svgEl('text', { x: 320, y: 38, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 16, 'font-weight': 900 }, p.formula && b === base0 ? String(p.formula) : areaLabel));
    }

    ctx.primitives.createSliderLab(controlsEl, {
      label: '調整底邊 / 長度',
      min: 2,
      max: Math.max(10, base0 + 4),
      step: 1,
      initial: base0,
      format: function (v) { return Math.round(v) + ' ' + unit; },
      onChange: draw,
    });
  }

  function renderLineChart(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var unit = String(p.unit || '');
    var rawPts = Array.isArray(p.points) ? p.points : ['甲:10', '乙:20', '丙:15', '丁:25'];
    var pts = rawPts.map(function (item, idx) {
      var parts = String(item).split(':');
      return { label: parts[0] || ('項' + (idx + 1)), value: num(parts[1], 0) };
    });
    var rawMax = Math.max.apply(null, pts.map(function (x) { return x.value; }).concat([10]));
    var rawMin = Math.min.apply(null, pts.map(function (x) { return x.value; }));
    var hasAxisBreakCapable = Boolean(p.axisBreak || (rawMin >= 50 && rawMax - rawMin < rawMin * 0.5));
    var breakMin = typeof p.breakMin === 'number' ? p.breakMin : Math.max(0, Math.floor((rawMin - 2) / 5) * 5);
    var breakMax = typeof p.breakMax === 'number' ? p.breakMax : rawMax + 2;

    var chartMode = 'line';
    var useAxisBreak = Boolean(p.axisBreak);
    var activeIdx = Math.min(Math.max(0, pts.length - 1), Math.round(num(p.highlightSegment, 0)));

    var svg = svgEl('svg', { viewBox: '0 0 640 232', role: 'img', 'aria-label': '互動統計圖表' });
    stageEl.appendChild(svg);

    function draw() {
      clearEl(svg);
      var minVal = useAxisBreak && hasAxisBreakCapable ? breakMin : Math.min(0, rawMin);
      var maxVal = useAxisBreak && hasAxisBreakCapable ? breakMax : Math.max(rawMax, minVal + 10);
      if (maxVal === minVal) maxVal = minVal + 10;

      svg.appendChild(svgEl('rect', { x: 14, y: 10, width: 612, height: 212, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      var x0 = 92;
      var x1 = 562;
      var y0 = 176;
      var y1 = 56;
      svg.appendChild(svgEl('line', { x1: x0, y1: y1, x2: x0, y2: y0, stroke: '#64748b', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('line', { x1: x0, y1: y0, x2: x1, y2: y0, stroke: '#64748b', 'stroke-width': 2.5 }));

      // Axis ticks (min / mid / max)
      [minVal, Math.round((minVal + maxVal) / 2), maxVal].forEach(function (tv) {
        var ty = y0 - ((tv - minVal) / (maxVal - minVal)) * (y0 - y1);
        svg.appendChild(svgEl('line', { x1: x0 - 6, y1: ty, x2: x1, y2: ty, stroke: '#e2e8f0', 'stroke-width': 1, 'stroke-dasharray': '4 4' }));
        svg.appendChild(svgEl('text', { x: x0 - 10, y: ty + 4, 'text-anchor': 'end', fill: '#475569', 'font-size': 12, 'font-weight': 700 }, String(tv)));
      });

      // Zigzag axis-break mark when folded
      if (useAxisBreak && hasAxisBreakCapable) {
        svg.appendChild(svgEl('path', {
          d: 'M' + (x0 - 8) + ' ' + (y0 - 20) + ' L' + (x0 + 8) + ' ' + (y0 - 15) + ' L' + (x0 - 8) + ' ' + (y0 - 10) + ' L' + (x0 + 8) + ' ' + (y0 - 5),
          fill: 'none',
          stroke: '#f97316',
          'stroke-width': 3.5,
          'stroke-linejoin': 'round',
        }));
      }

      function getPos(i) {
        var rx = pts.length === 1 ? (x0 + x1) / 2 : x0 + (i / (pts.length - 1)) * (x1 - x0);
        if (chartMode === 'bar') {
          rx = x0 + ((i + 0.5) / Math.max(1, pts.length)) * (x1 - x0);
        }
        var clamped = Math.max(minVal, Math.min(maxVal, pts[i].value));
        var ry = y0 - ((clamped - minVal) / (maxVal - minVal)) * (y0 - y1);
        return { x: rx, y: ry };
      }

      if (chartMode === 'bar') {
        var barW = Math.min(64, ((x1 - x0) / Math.max(1, pts.length)) * 0.58);
        for (var b = 0; b < pts.length; b += 1) {
          var bp = getPos(b);
          var isSelB = b === activeIdx;
          svg.appendChild(svgEl('rect', {
            x: bp.x - barW / 2,
            y: bp.y,
            width: barW,
            height: Math.max(4, y0 - bp.y),
            rx: 8,
            fill: isSelB ? '#f59e0b' : '#38bdf8',
            stroke: isSelB ? '#b45309' : '#0284c7',
            'stroke-width': 2,
            class: 'svg-morph-el',
          }));
          svg.appendChild(svgEl('text', { x: bp.x, y: bp.y - 8, 'text-anchor': 'middle', fill: isSelB ? '#b45309' : '#0f172a', 'font-size': 13, 'font-weight': 900 }, pts[b].value + unit));
          svg.appendChild(svgEl('text', { x: bp.x, y: y0 + 22, 'text-anchor': 'middle', fill: '#334155', 'font-size': 13, 'font-weight': 800 }, pts[b].label));
        }
      } else {
        var pathPts = [];
        for (var i = 0; i < pts.length; i += 1) {
          var pt = getPos(i);
          pathPts.push(pt.x + ',' + pt.y);
        }
        svg.appendChild(svgEl('polyline', { fill: 'none', stroke: '#0284c7', 'stroke-width': 4, points: pathPts.join(' '), class: 'svg-morph-el' }));
        if (activeIdx > 0 && pts[activeIdx - 1]) {
          var pPrev = getPos(activeIdx - 1);
          var pCur = getPos(activeIdx);
          var delta = pts[activeIdx].value - pts[activeIdx - 1].value;
          svg.appendChild(svgEl('line', { x1: pPrev.x, y1: pPrev.y, x2: pCur.x, y2: pCur.y, stroke: '#f97316', 'stroke-width': 6, 'stroke-linecap': 'round' }));
          var sign = delta > 0 ? '+' : '';
          svg.appendChild(svgEl('text', { x: (pPrev.x + pCur.x) / 2, y: Math.min(pPrev.y, pCur.y) - 18, 'text-anchor': 'middle', fill: '#c2410c', 'font-size': 13, 'font-weight': 900 }, sign + delta + unit));
        }
        for (var j = 0; j < pts.length; j += 1) {
          var pos = getPos(j);
          var isSel = j === activeIdx;
          svg.appendChild(svgEl('circle', { cx: pos.x, cy: pos.y, r: isSel ? 10 : 7, fill: isSel ? '#f59e0b' : '#0284c7', stroke: '#ffffff', 'stroke-width': 2.5, class: 'svg-morph-el' }));
          svg.appendChild(svgEl('text', { x: pos.x, y: pos.y - 14, 'text-anchor': 'middle', fill: isSel ? '#b45309' : '#0f172a', 'font-size': 13, 'font-weight': 900 }, pts[j].value + unit));
          svg.appendChild(svgEl('text', { x: pos.x, y: y0 + 22, 'text-anchor': 'middle', fill: '#334155', 'font-size': 13, 'font-weight': 800 }, pts[j].label));
        }
      }

      var cur = pts[activeIdx];
      var headerTxt = chartMode === 'bar'
        ? '長條圖比多寡：' + cur.label + ' ＝ ' + cur.value + unit
        : (useAxisBreak && hasAxisBreakCapable ? '已摺疊 0～' + breakMin + '：' : '折線圖看趨勢：') + cur.label + ' → ' + cur.value + unit;
      svg.appendChild(svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 }, headerTxt));
    }

    ctx.primitives.createExperimentToggle(controlsEl, {
      label: '切換圖表型態對比',
      initial: 'line',
      options: [
        { value: 'line', label: '折線圖（看趨勢）' },
        { value: 'bar', label: '長條圖（比多寡）' },
      ],
      onChange: function (v) {
        chartMode = v;
        draw();
      },
    });

    if (hasAxisBreakCapable) {
      ctx.primitives.createExperimentToggle(controlsEl, {
        label: '縱軸省略記號實驗',
        initial: useAxisBreak ? 'on' : 'off',
        options: [
          { value: 'off', label: '從 0 開始（平緩）' },
          { value: 'on', label: '加波浪省略記號（放大）' },
        ],
        onChange: function (v) {
          useAxisBreak = v === 'on';
          chartMode = 'line';
          draw();
        },
      });
    }

    ctx.primitives.createSliderLab(controlsEl, {
      label: '切換觀察資料點',
      min: 0,
      max: Math.max(0, pts.length - 1),
      step: 1,
      initial: activeIdx,
      format: function (v) {
        var item = pts[Math.round(v)] || pts[0];
        return item ? item.label + '：' + item.value + unit : '';
      },
      onChange: function (v) {
        activeIdx = Math.max(0, Math.min(pts.length - 1, Math.round(v)));
        draw();
      },
    });
  }

  function renderClockFace(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var baseHour = Math.round(num(p.hour !== undefined ? p.hour : p.startHour, 3));
    var baseMinute = Math.round(num(p.minute, 0));

    var svg = svgEl('svg', { viewBox: '0 0 640 230', role: 'img', 'aria-label': '互動時鐘' });
    stageEl.appendChild(svg);

    function draw(mins) {
      clearEl(svg);
      var m = Math.round(mins) % 60;
      var h = (baseHour + Math.floor(Math.round(mins) / 60)) % 12 || 12;
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 206, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      var cx = 220;
      var cy = 115;
      var r = 84;
      svg.appendChild(svgEl('circle', { cx: cx, cy: cy, r: r, fill: '#ffffff', stroke: '#0284c7', 'stroke-width': 6 }));
      for (var i = 1; i <= 12; i += 1) {
        var ang = (i * 30 - 90) * Math.PI / 180;
        svg.appendChild(svgEl('text', {
          x: cx + Math.cos(ang) * (r - 18),
          y: cy + Math.sin(ang) * (r - 18) + 5,
          'text-anchor': 'middle',
          fill: '#0f172a',
          'font-size': 14,
          'font-weight': 900,
        }, String(i)));
      }
      var mAng = (m * 6 - 90) * Math.PI / 180;
      var hAng = (((h % 12) + m / 60) * 30 - 90) * Math.PI / 180;
      svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx + Math.cos(hAng) * 44, y2: cy + Math.sin(hAng) * 44, stroke: '#0f172a', 'stroke-width': 7, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx + Math.cos(mAng) * 64, y2: cy + Math.sin(mAng) * 64, stroke: '#e11d48', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('circle', { cx: cx, cy: cy, r: 6, fill: '#f59e0b' }));

      var mm = m < 10 ? '0' + m : String(m);
      svg.appendChild(svgEl('rect', { x: 355, y: 68, width: 220, height: 94, rx: 16, fill: '#e0f2fe', stroke: '#38bdf8', 'stroke-width': 2 }));
      svg.appendChild(svgEl('text', { x: 465, y: 112, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 28, 'font-weight': 900 }, h + ':' + mm));
      svg.appendChild(svgEl('text', { x: 465, y: 142, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 14, 'font-weight': 800 }, p.angle ? ('夾角參考：' + p.angle + '°') : ('短針看時、長針看分')));
    }

    ctx.primitives.createSliderLab(controlsEl, {
      label: '轉動長針（分鐘）',
      min: 0,
      max: 60,
      step: 5,
      initial: Math.min(60, Math.max(0, baseMinute)),
      format: function (v) { return Math.round(v) + ' 分'; },
      presets: [
        { label: '整點 (0分)', value: 0 },
        { label: '一刻 (15分)', value: 15 },
        { label: '半點 (30分)', value: 30 },
        { label: '三刻 (45分)', value: 45 },
      ],
      onChange: draw,
    });
  }

  function renderPlaceValue(stageEl, controlsEl, spec, ctx) {
    var p = spec.params || {};
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var clearEl = ctx.primitives.clearEl;
    var initial = Math.max(0, Math.min(9999, Math.round(num(p.value, 148))));
    var ip = spec.interactiveParam || {};
    var ipMaxRaw = num(ip.max, Number(p.places) >= 4 || initial >= 1000 ? 9999 : 999);
    var allowFour = Number(p.places) >= 4 || initial >= 1000 || ipMaxRaw > 999;
    var sliderMax = Math.min(9999, Math.max(initial, allowFour ? Math.max(1000, ipMaxRaw) : Math.min(999, ipMaxRaw)));
    var sliderMin = Math.max(0, Math.min(sliderMax, num(ip.min, 0)));
    var step = num(ip.step, allowFour ? 100 : 10);
    if (step <= 0) step = allowFour ? 100 : 10;

    var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '位值積木圖解' });
    stageEl.appendChild(svg);

    function draw(rawVal) {
      clearEl(svg);
      var val = Math.max(0, Math.min(9999, Math.round(rawVal)));
      var useFour = allowFour || val >= 1000;
      var thousands = Math.floor(val / 1000);
      var hundreds = Math.floor((val % 1000) / 100);
      var tens = Math.floor((val % 100) / 10);
      var ones = val % 10;

      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      var summary = useFour
        ? val + ' ＝ ' + thousands + ' 個千 ＋ ' + hundreds + ' 個百 ＋ ' + tens + ' 個十 ＋ ' + ones + ' 個一'
        : val + ' ＝ ' + hundreds + ' 個百 ＋ ' + tens + ' 個十 ＋ ' + ones + ' 個一';
      svg.appendChild(svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': useFour ? 17 : 18, 'font-weight': 900 }, summary));

      var cols = useFour
        ? [
          { label: '千位', count: thousands, color: '#a78bfa', x: 98 },
          { label: '百位', count: hundreds, color: '#38bdf8', x: 246 },
          { label: '十位', count: tens, color: '#fbbf24', x: 394 },
          { label: '個位', count: ones, color: '#34d399', x: 542 },
        ]
        : [
          { label: '百位', count: hundreds, color: '#38bdf8', x: 120 },
          { label: '十位', count: tens, color: '#fbbf24', x: 320 },
          { label: '個位', count: ones, color: '#34d399', x: 520 },
        ];
      var colW = useFour ? 136 : 168;
      var blockSize = useFour ? 20 : 22;
      var blockGap = useFour ? 24 : 28;
      var startOffsetX = useFour ? -58 : -66;

      for (var c = 0; c < cols.length; c += 1) {
        var col = cols[c];
        svg.appendChild(svgEl('rect', { x: col.x - colW / 2, y: 54, width: colW, height: 122, rx: 14, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 2 }));
        svg.appendChild(svgEl('text', { x: col.x, y: 78, 'text-anchor': 'middle', fill: '#334155', 'font-size': 14, 'font-weight': 900 }, col.label + '：' + col.count));
        for (var i = 0; i < col.count; i += 1) {
          var rx = col.x + startOffsetX + (i % 5) * blockGap;
          var ry = 94 + Math.floor(i / 5) * blockGap;
          svg.appendChild(svgEl('rect', { x: rx, y: ry, width: blockSize, height: blockSize, rx: 5, fill: col.color, stroke: '#ffffff', 'stroke-width': 1.5 }));
        }
      }
    }

    ctx.primitives.createSliderLab(controlsEl, {
      label: ip.label || '調整數值看積木變化',
      min: sliderMin,
      max: sliderMax,
      step: step,
      initial: initial,
      format: function (v) { return String(Math.round(v)); },
      onChange: draw,
    });
  }

  window.EduUnivMath = {
    number_line: renderNumberLine,
    fraction_bar: renderFractionBar,
    rect_geometry: renderRectGeometry,
    line_chart: renderLineChart,
    clock_face: renderClockFace,
    place_value: renderPlaceValue,
  };
})();
