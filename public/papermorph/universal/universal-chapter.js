(function () {
  'use strict';

  var bridge = window.EduExplainerBridge;
  var primitives = window.EduExplainerPrimitives;
  var el = primitives.el;
  var clearEl = primitives.clearEl;
  var mounted = false;

  var REGISTRY = Object.assign(
    {},
    window.EduUnivMath || {},
    window.EduUnivScience || {},
    window.EduUnivConcept || {},
  );

  function renderSpatialLabels(container, spec, ctx) {
    var labels = spec && Array.isArray(spec.spatialLabels) ? spec.spatialLabels : [];
    if (labels.length === 0) return;
    var strip = el('div', { className: 'univ-label-strip' });
    labels.forEach(function (lbl, idx) {
      var chip = el('button', { type: 'button', className: 'univ-label-chip' });
      ctx.setZhuyinText(chip, 'sl-' + idx, String(lbl.text || ''));
      chip.addEventListener('click', function () {
        ctx.bridge.sfx.tap();
        ctx.bridge.speak(String(lbl.text || ''));
      });
      strip.appendChild(chip);
    });
    container.appendChild(strip);
  }

  function renderChunksGrid(container, chunks, sceneId, ctx) {
    if (!Array.isArray(chunks) || chunks.length === 0) return;
    var enh = window.EduUnivEnhancements;
    var checked = {};
    var karaokeNodes = [];
    var karaokeBtn = null;
    if (enh && chunks.length >= 2) {
      var karaokeRow = el('div', { style: 'margin-bottom:8px; display:flex; gap:8px; flex-wrap:wrap;' });
      karaokeBtn = el('button', { type: 'button', className: 'exp-btn' }, '🎵 逐句高亮朗讀');
      var playing = false;
      karaokeBtn.addEventListener('click', function () {
        ctx.bridge.sfx.tap();
        if (playing) {
          playing = false;
          karaokeBtn.textContent = '🎵 逐句高亮朗讀';
          enh.stopKaraoke();
          return;
        }
        playing = true;
        karaokeBtn.textContent = '⏹ 停止逐句朗讀';
        enh.playKaraokeSequence(karaokeNodes, ctx.bridge, {
          slowMode: Boolean(ctx.state && ctx.state.speechSlowMode),
          onDone: function () {
            playing = false;
            karaokeBtn.textContent = '🎵 逐句高亮朗讀';
          },
        });
      });
      karaokeRow.appendChild(karaokeBtn);
      container.appendChild(karaokeRow);
    }
    var grid = el('div', { className: 'univ-card-grid' });
    chunks.forEach(function (chunk, idx) {
      var card = el('button', { type: 'button', className: 'univ-chunk-card' });
      var meta = el('span', { className: 'univ-chunk-meta' }, '重點 ' + (idx + 1) + ' · 點擊朗讀並打勾');
      var body = el('span');
      ctx.setZhuyinText(body, sceneId + '-chk-' + idx, String(chunk));
      card.appendChild(meta);
      card.appendChild(body);
      karaokeNodes.push({ el: card, text: String(chunk) });
      card.addEventListener('click', function () {
        if (enh) enh.stopKaraoke();
        checked[idx] = true;
        card.className = 'univ-chunk-card is-checked';
        meta.textContent = '✓ 已掌握重點 ' + (idx + 1);
        ctx.bridge.sfx.tap();
        ctx.bridge.speak(String(chunk));
      });
      grid.appendChild(card);
    });
    container.appendChild(grid);
  }

  function renderAnchorOrTopic(scene, stageEl, controlsEl, ctx, lessonMeta) {
    var spec = scene.visualSpec;
    var enh = window.EduUnivEnhancements;
    if (spec && spec.templateId && REGISTRY[spec.templateId]) {
      stageEl.hidden = false;
      var effectiveSpec = spec;
      if (
        spec.templateId === 'line_chart' &&
        lessonMeta &&
        lessonMeta.sharedData &&
        Array.isArray(lessonMeta.sharedData.series) &&
        (!spec.params || !Array.isArray(spec.params.points))
      ) {
        effectiveSpec = Object.assign({}, spec, {
          params: Object.assign({}, spec.params || {}, {
            unit: lessonMeta.sharedData.unit || '',
            points: lessonMeta.sharedData.series.map(function (pt) {
              return pt.label + ':' + pt.value;
            }),
          }),
        });
      }
      REGISTRY[spec.templateId](stageEl, controlsEl, effectiveSpec, ctx);
      renderSpatialLabels(controlsEl, effectiveSpec, ctx);
    } else if (scene.analogyAnchor) {
      stageEl.hidden = false;
      var card = el('div', { className: 'univ-analogy' });
      ctx.setZhuyinText(card, 'aa-' + scene.sceneId, '生活聯想：' + scene.analogyAnchor);
      stageEl.appendChild(card);
    } else {
      stageEl.hidden = true;
    }
    if (scene.analogyAnchor && spec && spec.templateId) {
      var ana = el('div', { className: 'univ-analogy' });
      ctx.setZhuyinText(ana, 'aa2-' + scene.sceneId, '生活聯想：' + scene.analogyAnchor);
      controlsEl.appendChild(ana);
    }
    if (enh && lessonMeta && lessonMeta.glossary && scene.componentType === 'ANCHOR_SCENE') {
      enh.createGlossaryStrip(controlsEl, lessonMeta.glossary, ctx);
    }
    if (enh && scene.errorHunt) {
      enh.createErrorHuntWidget(controlsEl, scene.errorHunt, ctx);
    }
    renderChunksGrid(controlsEl, scene.cognitiveChunks, scene.sceneId, ctx);
  }

  function renderWorkedExample(scene, stageEl, controlsEl, ctx) {
    var we = scene.workedExampleData;
    if (!we) {
      renderAnchorOrTopic(scene, stageEl, controlsEl, ctx);
      return;
    }
    stageEl.hidden = false;
    var problem = el('div', { className: 'univ-problem-box' });
    ctx.setZhuyinText(problem, 'we-prob', '例題：' + String(we.problemStatement || ''));
    stageEl.appendChild(problem);

    var panelWrap = el('div', { style: 'margin-top:10px;' });
    stageEl.appendChild(panelWrap);

    var steps = Array.isArray(we.steps) ? we.steps : [];
    var currentMode = 'good';
    var activeStep = 0;
    var sliderWrap = el('div');

    function paintPanel() {
      clearEl(panelWrap);
      sliderWrap.hidden = currentMode === 'trap';
      if (currentMode === 'trap' && we.commonErrorContrast) {
        var trap = el('div', { className: 'univ-worked-panel is-trap' });
        var tHead = el('div', { className: 'univ-compare-title' }, '常見陷阱避錯提醒');
        var tBody = el('div', { style: 'font-size:15px;font-weight:800;color:#9f1239;' });
        ctx.setZhuyinText(tBody, 'we-trap', String(we.commonErrorContrast));
        trap.appendChild(tHead);
        trap.appendChild(tBody);
        panelWrap.appendChild(trap);
        return;
      }
      var good = el('div', { className: 'univ-worked-panel' });
      steps.forEach(function (st, idx) {
        var row = el('div', { className: 'univ-step-item' + (idx === activeStep ? ' is-active' : '') });
        row.appendChild(el('span', { className: 'univ-step-num' }, String(idx + 1)));
        var txt = el('span');
        ctx.setZhuyinText(txt, 'we-st-' + idx, String(st));
        row.appendChild(txt);
        good.appendChild(row);
      });
      if (we.finalAnswer) {
        var ans = el('div', { className: 'univ-answer-pill' });
        ctx.setZhuyinText(ans, 'we-ans', '答案：' + String(we.finalAnswer));
        good.appendChild(ans);
      }
      panelWrap.appendChild(good);
    }

    var toggleOpts = [{ value: 'good', label: '正確思考步驟' }];
    if (we.commonErrorContrast) {
      toggleOpts.push({ value: 'trap', label: '常見錯誤避開' });
    }
    ctx.primitives.createExperimentToggle(controlsEl, {
      label: '切換解法與避錯對照',
      initial: 'good',
      options: toggleOpts,
      onChange: function (v) {
        currentMode = v;
        paintPanel();
      },
    });

    if (steps.length > 1) {
      controlsEl.appendChild(sliderWrap);
      ctx.primitives.createSliderLab(sliderWrap, {
        label: '跟著點亮解題步驟',
        min: 1,
        max: steps.length,
        step: 1,
        initial: 1,
        format: function (v) { return '第 ' + Math.round(v) + ' / ' + steps.length + ' 步'; },
        onChange: function (v) {
          activeStep = Math.round(v) - 1;
          currentMode = 'good';
          paintPanel();
        },
      });
    }
    paintPanel();
  }

  function renderSpatial3DPreview(scene, stageEl, controlsEl, ctx) {
    stageEl.hidden = false;
    var svgEl = ctx.primitives.svgAnim.svgEl;
    var modelType = (scene.spatial3dSpec && scene.spatial3dSpec.modelType) || 'CUBOID_BLOCKS';
    var wrap = el('div', { className: 'univ-3d-wrap' });
    var svg = svgEl('svg', { viewBox: '0 0 640 210', role: 'img', 'aria-label': '立體模型預覽' });
    svg.appendChild(svgEl('rect', { x: 14, y: 12, width: 612, height: 186, rx: 16, fill: '#eef2ff', stroke: '#a5b4fc', 'stroke-width': 2 }));
    if (modelType === 'EARTH_MOON_SUN') {
      svg.appendChild(svgEl('circle', { cx: 195, cy: 112, r: 34, fill: '#facc15', stroke: '#d97706', 'stroke-width': 3 }));
      svg.appendChild(svgEl('ellipse', { cx: 390, cy: 112, rx: 74, ry: 32, fill: 'none', stroke: '#6366f1', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }));
      svg.appendChild(svgEl('circle', { cx: 390, cy: 112, r: 22, fill: '#38bdf8', stroke: '#0369a1', 'stroke-width': 3 }));
      svg.appendChild(svgEl('circle', { cx: 462, cy: 112, r: 10, fill: '#cbd5e1', stroke: '#475569', 'stroke-width': 2 }));
    } else if (modelType === 'CYLINDER_UNFOLD') {
      svg.appendChild(svgEl('ellipse', { cx: 245, cy: 74, rx: 46, ry: 14, fill: '#818cf8', stroke: '#3730a3', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('rect', { x: 199, y: 74, width: 92, height: 78, fill: '#6366f1', stroke: '#3730a3', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('ellipse', { cx: 245, cy: 152, rx: 46, ry: 14, fill: '#4f46e5', stroke: '#3730a3', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('rect', { x: 350, y: 80, width: 138, height: 68, rx: 6, fill: '#c7d2fe', stroke: '#3730a3', 'stroke-width': 2.5 }));
    } else if (modelType === 'NET_UNFOLD' || modelType === 'PRISM_PYRAMID_NET') {
      svg.appendChild(svgEl('rect', { x: 250, y: 88, width: 42, height: 42, fill: '#818cf8', stroke: '#3730a3', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('rect', { x: 292, y: 88, width: 42, height: 42, fill: '#6366f1', stroke: '#3730a3', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('rect', { x: 334, y: 88, width: 42, height: 42, fill: '#818cf8', stroke: '#3730a3', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('rect', { x: 376, y: 88, width: 42, height: 42, fill: '#6366f1', stroke: '#3730a3', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('rect', { x: 292, y: 46, width: 42, height: 42, fill: '#a5b4fc', stroke: '#3730a3', 'stroke-width': 2.5 }));
      svg.appendChild(svgEl('rect', { x: 292, y: 130, width: 42, height: 42, fill: '#a5b4fc', stroke: '#3730a3', 'stroke-width': 2.5 }));
    } else if (modelType === 'ANGLE_SYMMETRY_3D') {
      svg.appendChild(svgEl('line', { x1: 220, y1: 152, x2: 420, y2: 152, stroke: '#3730a3', 'stroke-width': 5 }));
      svg.appendChild(svgEl('line', { x1: 220, y1: 152, x2: 360, y2: 58, stroke: '#6366f1', 'stroke-width': 5 }));
      svg.appendChild(svgEl('path', { d: 'M290 152 A70 70 0 0 0 278 114', fill: 'none', stroke: '#e11d48', 'stroke-width': 4 }));
    } else {
      svg.appendChild(svgEl('polygon', { points: '320,44 410,88 320,132 230,88', fill: '#818cf8', stroke: '#3730a3', 'stroke-width': 3 }));
      svg.appendChild(svgEl('polygon', { points: '230,88 320,132 320,180 230,136', fill: '#6366f1', stroke: '#3730a3', 'stroke-width': 3 }));
      svg.appendChild(svgEl('polygon', { points: '410,88 320,132 320,180 410,136', fill: '#4f46e5', stroke: '#3730a3', 'stroke-width': 3 }));
    }
    svg.appendChild(svgEl('text', { x: 320, y: 34, 'text-anchor': 'middle', fill: '#312e81', 'font-size': 15, 'font-weight': 900 }, '3D 立體模型：' + modelType));
    wrap.appendChild(svg);

    var openBtn = el('button', { type: 'button', className: 'univ-3d-cta' }, '開啟 3D 立體模型（可旋轉拖曳）');
    openBtn.addEventListener('click', function () {
      ctx.bridge.sfx.tap();
      ctx.bridge.open3D();
    });
    wrap.appendChild(openBtn);
    stageEl.appendChild(wrap);
    renderChunksGrid(controlsEl, scene.cognitiveChunks, scene.sceneId, ctx);
  }

  function renderWarmupCheck(scene, stageEl, controlsEl, ctx) {
    stageEl.hidden = false;
    var rawList = Array.isArray(scene.warmupChecks) && scene.warmupChecks.length > 0
      ? scene.warmupChecks
      : (scene.warmupCheck ? [scene.warmupCheck] : []);
    if (rawList.length === 0) {
      ctx.notifyCheckpointPassed({ auto: true });
      return;
    }

    var qIdx = 0;
    var eliminatedIdx = null;
    var selectedIdx = null;
    var passedAll = false;

    function paintQuestion() {
      clearEl(stageEl);
      clearEl(controlsEl);
      var q = rawList[qIdx];
      var badges = ['A', 'B', 'C', 'D'];

      var head = el('div', { className: 'univ-problem-box' });
      var prefix = rawList.length > 1 ? '小試身手（第 ' + (qIdx + 1) + ' / ' + rawList.length + ' 題）：' : '小試身手：';
      ctx.setZhuyinText(head, 'wc-q-' + qIdx, prefix + String(q.prompt || ''));
      stageEl.appendChild(head);

      var optGrid = el('div', { className: 'univ-warmup-options', style: 'margin-top:12px;' });
      (q.options || []).forEach(function (optText, idx) {
        var cls = 'univ-opt-btn';
        if (selectedIdx === idx) {
          cls += idx === q.answerIndex ? ' is-correct' : ' is-wrong';
        }
        var isElim = eliminatedIdx === idx;
        if (isElim) {
          cls += ' is-eliminated';
        }
        var btn = el('button', {
          type: 'button',
          className: cls,
          disabled: isElim ? 'true' : undefined,
          'data-warmup-opt': String(idx),
        });
        btn.appendChild(el('span', { className: 'univ-opt-badge' }, badges[idx] || String(idx + 1)));
        var span = el('span');
        ctx.setZhuyinText(span, 'wc-o-' + qIdx + '-' + idx, String(optText));
        btn.appendChild(span);
        btn.addEventListener('click', function () {
          if (passedAll || isElim) return;
          selectedIdx = idx;
          if (idx === q.answerIndex) {
            ctx.bridge.sfx.correct();
            ctx.notifyCheckpointAttempt({ qIdx: qIdx, correct: true });
            if (qIdx >= rawList.length - 1) {
              passedAll = true;
              ctx.notifyCheckpointPassed({ questions: rawList.length });
            }
          } else {
            ctx.bridge.sfx.wrong();
            ctx.notifyCheckpointAttempt({ qIdx: qIdx, correct: false });
          }
          paintQuestion();
        });
        optGrid.appendChild(btn);
      });
      stageEl.appendChild(optGrid);

      if (selectedIdx !== null) {
        var ok = selectedIdx === q.answerIndex;
        var fb = el('div', { className: 'univ-feedback ' + (ok ? 'is-ok' : 'is-err'), 'aria-live': 'polite' });
        var fbText = ok ? String(q.feedbackCorrect || '答對了！太棒了！') : String(q.feedbackRetry || '再想一想喔，可以先看提示！');
        ctx.setZhuyinText(fb, 'wc-fb-' + qIdx + '-' + (ok ? 'ok' : 'err'), fbText);
        controlsEl.appendChild(fb);

        if (ok && qIdx < rawList.length - 1) {
          var nextQ = el('button', { type: 'button', className: 'exp-btn exp-btn-primary' }, '挑戰下一小題 →');
          nextQ.addEventListener('click', function () {
            qIdx += 1;
            selectedIdx = null;
            eliminatedIdx = null;
            ctx.bridge.sfx.step();
            paintQuestion();
          });
          controlsEl.appendChild(nextQ);
        }
      }

      if (!passedAll && selectedIdx !== q.answerIndex) {
        var helpBtn = el('button', { type: 'button', className: 'exp-btn exp-btn-violet' }, '小智老師幫我排除一個選項');
        helpBtn.addEventListener('click', function () {
          ctx.bridge.sfx.tap();
          var opts = q.options || [];
          var pick = -1;
          for (var i = 0; i < opts.length; i += 1) {
            if (i !== q.answerIndex && i !== selectedIdx) {
              pick = i;
              break;
            }
          }
          if (pick >= 0) {
            eliminatedIdx = pick;
            paintQuestion();
          }
        });
        controlsEl.appendChild(helpBtn);

        var hintBtn = el('button', { type: 'button', className: 'exp-btn' }, '💡 看提示重點');
        hintBtn.addEventListener('click', function () {
          ctx.bridge.sfx.tap();
          if (typeof ctx.revealTakeaway === 'function') {
            ctx.revealTakeaway();
          }
        });
        controlsEl.appendChild(hintBtn);
      }
    }

    paintQuestion();
  }

  function sceneOrderRank(scene) {
    if (scene.componentType === 'ANCHOR_SCENE') return 0;
    if (scene.componentType === 'WORKED_EXAMPLE_SPLIT') return 1;
    if (scene.componentType === 'TOPIC_SIGNAL_BOX' || scene.componentType === 'SPATIAL_3D_SCENE') return 2;
    if (scene.componentType === 'WARMUP_CHECK') return 3;
    return 2;
  }

  function sceneLabel(scene, idx) {
    if (scene.componentType === 'WORKED_EXAMPLE_SPLIT') return '跟著做';
    if (scene.componentType === 'WARMUP_CHECK') return '小試身手';
    if (scene.componentType === 'TOPIC_SIGNAL_BOX') return '抓錯與延伸';
    if (scene.componentType === 'SPATIAL_3D_SCENE') return '立體觀察';
    return idx === 0 ? '看懂原理' : '重點整理';
  }

  function buildAndMount(msg) {
    if (mounted) return;
    var lp = msg.lessonPayload;
    if (!lp || !Array.isArray(lp.scenes) || lp.scenes.length === 0) {
      bridge.post('RUNTIME_ERROR', { message: '缺少互動解說課程資料' });
      return;
    }
    mounted = true;

    var orderedScenes = lp.scenes
      .map(function (sc, i) { return { sc: sc, i: i, r: sceneOrderRank(sc) }; })
      .sort(function (a, b) { return a.r !== b.r ? a.r - b.r : a.i - b.i; })
      .map(function (x) { return x.sc; });

    var steps = [];
    var checkpoint = null;
    orderedScenes.forEach(function (scene, idx) {
      var isWarmup = scene.componentType === 'WARMUP_CHECK';
      var takeawayText = Array.isArray(scene.cognitiveChunks) && scene.cognitiveChunks[0]
        ? String(scene.cognitiveChunks[0])
        : '';
      var beat = {
        id: scene.sceneId || ('beat-' + idx),
        label: sceneLabel(scene, idx),
        title: scene.title || lp.stageTitle || '觀念探索',
        caption: scene.narrationText || '',
        takeaway: isWarmup ? takeawayText : (scene.takeaway || ''),
        hideTakeawayUntilAnswered: isWarmup,
        render: function (stageEl, controlsEl, ctx) {
          if (window.EduUnivEnhancements) window.EduUnivEnhancements.stopKaraoke();
          if (scene.componentType === 'WORKED_EXAMPLE_SPLIT') {
            renderWorkedExample(scene, stageEl, controlsEl, ctx);
          } else if (scene.componentType === 'SPATIAL_3D_SCENE') {
            renderSpatial3DPreview(scene, stageEl, controlsEl, ctx);
          } else if (isWarmup) {
            renderWarmupCheck(scene, stageEl, controlsEl, ctx);
          } else {
            renderAnchorOrTopic(scene, stageEl, controlsEl, ctx, lp);
          }
        },
      };
      if (isWarmup && !checkpoint) {
        checkpoint = beat;
      } else {
        steps.push(beat);
      }
    });

    window.EduExplainerCore.mount({
      slug: 'universal',
      badge: '互動解說',
      title: lp.stageTitle || '觀念微課程',
      steps: steps,
      checkpoint: checkpoint,
      skipReady: true,
      initialPrefs: {
        alreadyCompleted: msg.alreadyCompleted,
        showZhuyin: msg.showZhuyin,
        speechSlowMode: msg.speechSlowMode,
        fontScale: msg.fontScale,
      },
    });
  }

  var root = document.getElementById('app') || document.body;
  root.appendChild(el('div', { className: 'univ-loading' }, '正在準備互動解說舞台...'));

  bridge.onMessage(function (type, payload) {
    if (type === 'INIT_LESSON_PAYLOAD') {
      buildAndMount(payload || {});
    }
  });

  bridge.post('READY', { slug: 'universal', mode: 'universal' });
})();
