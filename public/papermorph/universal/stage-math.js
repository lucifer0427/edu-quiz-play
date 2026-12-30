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
    var denom = Math.max(2, Math.min(12, Math.round(num(p.denominator, 4))));
    var numer = Math.max(0, Math.min(denom, Math.round(num(p.numerator, 1))));
    var scale = Math.max(1, Math.min(4, Math.round(num(p.scaleFactor, 1))));

    var svg = svgEl('svg', { viewBox: '0 0 640 190', role: 'img', 'aria-label': '分數條圖解' });
    stageEl.appendChild(svg);

    function draw(val) {
      clearEl(svg);
      var k = Math.max(1, Math.min(6, Math.round(val)));
      var totalParts = denom * k;
      var filledParts = numer * k;
      var barW = 540;
      var x0 = 50;
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 166, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      svg.appendChild(svgEl('text', { x: 320, y: 46, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 },
        numer + '/' + denom + (k > 1 ? ' ＝ ' + filledParts + '/' + totalParts + '（擴分 ×' + k + '）' : '（平分成 ' + denom + ' 份取 ' + numer + ' 份）')));

      var w1 = barW / denom;
      for (var i = 0; i < denom; i += 1) {
        svg.appendChild(svgEl('rect', {
          x: x0 + i * w1,
          y: 66,
          width: w1,
          height: 38,
          fill: i < numer ? '#38bdf8' : '#e2e8f0',
          stroke: '#ffffff',
          'stroke-width': 2,
        }));
      }
      svg.appendChild(svgEl('text', { x: x0, y: 125, fill: '#475569', 'font-size': 13, 'font-weight': 800 }, '原本分數：' + numer + ' / ' + denom));

      var w2 = barW / totalParts;
      for (var j = 0; j < totalParts; j += 1) {
        svg.appendChild(svgEl('rect', {
          x: x0 + j * w2,
          y: 136,
          width: w2,
          height: 28,
          fill: j < filledParts ? '#f59e0b' : '#e2e8f0',
          stroke: '#ffffff',
          'stroke-width': totalParts > 24 ? 0.8 : 1.5,
        }));
      }
    }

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
      var maxDrawW = 360;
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
    var maxVal = Math.max.apply(null, pts.map(function (x) { return x.value; }).concat([10]));
    var minVal = Math.min.apply(null, pts.map(function (x) { return x.value; }).concat([0]));
    if (maxVal === minVal) maxVal = minVal + 10;

    var svg = svgEl('svg', { viewBox: '0 0 640 220', role: 'img', 'aria-label': '互動折線圖' });
    stageEl.appendChild(svg);

    function draw(idxVal) {
      clearEl(svg);
      var activeIdx = Math.max(0, Math.min(pts.length - 1, Math.round(idxVal)));
      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 196, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      var x0 = 84;
      var x1 = 568;
      var y0 = 166;
      var y1 = 54;
      svg.appendChild(svgEl('line', { x1: x0, y1: y1, x2: x0, y2: y0, stroke: '#64748b', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('line', { x1: x0, y1: y0, x2: x1, y2: y0, stroke: '#64748b', 'stroke-width': 2.5 }));

      function getPos(i) {
        var rx = pts.length === 1 ? (x0 + x1) / 2 : x0 + (i / (pts.length - 1)) * (x1 - x0);
        var ry = y0 - ((pts[i].value - minVal) / (maxVal - minVal)) * (y0 - y1);
        return { x: rx, y: ry };
      }

      var pathPts = [];
      for (var i = 0; i < pts.length; i += 1) {
        var pt = getPos(i);
        pathPts.push(pt.x + ',' + pt.y);
      }
      svg.appendChild(svgEl('polyline', { fill: 'none', stroke: '#0284c7', 'stroke-width': 4, points: pathPts.join(' ') }));

      for (var j = 0; j < pts.length; j += 1) {
        var pos = getPos(j);
        var isSel = j === activeIdx;
        svg.appendChild(svgEl('circle', { cx: pos.x, cy: pos.y, r: isSel ? 10 : 7, fill: isSel ? '#f59e0b' : '#0284c7', stroke: '#ffffff', 'stroke-width': 2.5 }));
        svg.appendChild(svgEl('text', { x: pos.x, y: pos.y - 14, 'text-anchor': 'middle', fill: isSel ? '#b45309' : '#0f172a', 'font-size': 13, 'font-weight': 900 }, pts[j].value + unit));
        svg.appendChild(svgEl('text', { x: pos.x, y: y0 + 22, 'text-anchor': 'middle', fill: '#334155', 'font-size': 13, 'font-weight': 800 }, pts[j].label));
      }

      var cur = pts[activeIdx];
      svg.appendChild(svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 15, 'font-weight': 900 },
        '目前觀察：' + cur.label + ' → ' + cur.value + unit));
    }

    ctx.primitives.createSliderLab(controlsEl, {
      label: '切換觀察資料點',
      min: 0,
      max: Math.max(0, pts.length - 1),
      step: 1,
      initial: Math.min(Math.max(0, pts.length - 1), Math.round(num(p.highlightSegment, 0))),
      format: function (v) {
        var item = pts[Math.round(v)] || pts[0];
        return item ? item.label + '：' + item.value + unit : '';
      },
      onChange: draw,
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
    var initial = Math.max(0, Math.round(num(p.value, 148)));
    var ip = spec.interactiveParam || {};

    var svg = svgEl('svg', { viewBox: '0 0 640 205', role: 'img', 'aria-label': '位值積木圖解' });
    stageEl.appendChild(svg);

    function draw(rawVal) {
      clearEl(svg);
      var val = Math.max(0, Math.min(999, Math.round(rawVal)));
      var hundreds = Math.floor(val / 100);
      var tens = Math.floor((val % 100) / 10);
      var ones = val % 10;

      svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 180, rx: 16, fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2 }));
      svg.appendChild(svgEl('text', { x: 320, y: 40, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 18, 'font-weight': 900 },
        val + ' ＝ ' + hundreds + ' 個百 ＋ ' + tens + ' 個十 ＋ ' + ones + ' 個一'));

      var cols = [
        { label: '百位', count: hundreds, color: '#38bdf8', x: 120 },
        { label: '十位', count: tens, color: '#fbbf24', x: 320 },
        { label: '個位', count: ones, color: '#34d399', x: 520 },
      ];
      for (var c = 0; c < cols.length; c += 1) {
        var col = cols[c];
        svg.appendChild(svgEl('rect', { x: col.x - 84, y: 54, width: 168, height: 122, rx: 14, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 2 }));
        svg.appendChild(svgEl('text', { x: col.x, y: 78, 'text-anchor': 'middle', fill: '#334155', 'font-size': 14, 'font-weight': 900 }, col.label + '：' + col.count));
        for (var i = 0; i < col.count; i += 1) {
          var rx = col.x - 66 + (i % 5) * 28;
          var ry = 94 + Math.floor(i / 5) * 28;
          svg.appendChild(svgEl('rect', { x: rx, y: ry, width: 22, height: 22, rx: 5, fill: col.color, stroke: '#ffffff', 'stroke-width': 1.5 }));
        }
      }
    }

    ctx.primitives.createSliderLab(controlsEl, {
      label: ip.label || '調整數值看積木變化',
      min: num(ip.min, 0),
      max: Math.min(999, num(ip.max, 999)),
      step: num(ip.step, 10) > 0 ? num(ip.step, 10) : 10,
      initial: Math.min(999, initial),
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
