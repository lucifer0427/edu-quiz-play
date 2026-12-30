import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const BAD_TEXT_RE = /(?:\bNaN\b|\bundefined\b|\bInfinity\b|\uFFFD)/;

function createStubDom() {
  const byId = new Map();
  const windowListeners = new Map();
  const docListeners = new Map();

  function makeClassList(el) {
    const getSet = () =>
      new Set(
        String(el._className || '')
          .split(/\s+/)
          .filter(Boolean),
      );
    const write = (set) => {
      el._className = [...set].join(' ');
    };
    return {
      add: (...names) => {
        const s = getSet();
        names.forEach((n) => n && s.add(n));
        write(s);
      },
      remove: (...names) => {
        const s = getSet();
        names.forEach((n) => s.delete(n));
        write(s);
      },
      contains: (name) => getSet().has(name),
      toggle: (name, force) => {
        const s = getSet();
        const next = force !== undefined ? Boolean(force) : !s.has(name);
        if (next) s.add(name);
        else s.delete(name);
        write(s);
        return next;
      },
    };
  }

  function makeEl(tag, ns = null) {
    const listeners = new Map();
    const attrs = new Map();
    const children = [];
    const el = {
      tagName: String(tag || 'div').toUpperCase(),
      nodeType: 1,
      namespaceURI: ns,
      parentNode: null,
      parentElement: null,
      childNodes: children,
      children,
      _text: '',
      _className: '',
      dataset: {},
      style: {
        setProperty: () => {},
        removeProperty: () => {},
        cssText: '',
      },
      value: '',
      min: '',
      max: '',
      step: '',
      type: '',
      disabled: false,
      checked: false,
      tabIndex: 0,
      isConnected: true,
      get className() {
        return this._className;
      },
      set className(v) {
        this._className = String(v ?? '');
      },
      get textContent() {
        if (children.length === 0) return this._text;
        return this._text + children.map((c) => c.textContent || '').join('');
      },
      set textContent(v) {
        children.length = 0;
        this._text = String(v ?? '');
      },
      get firstChild() {
        return children[0] || null;
      },
      get id() {
        return attrs.get('id') || '';
      },
      set id(v) {
        const s = String(v);
        attrs.set('id', s);
        byId.set(s, el);
      },
      setAttribute(name, val) {
        const s = String(val ?? '');
        attrs.set(name, s);
        if (name === 'id') byId.set(s, el);
        if (name === 'class') el._className = s;
        if (name === 'disabled') el.disabled = true;
        if (name === 'type') el.type = s;
        if (name === 'min') el.min = s;
        if (name === 'max') el.max = s;
        if (name === 'step') el.step = s;
        if (name === 'value') el.value = s;
        if (name.startsWith('data-')) {
          const camel = name
            .slice(5)
            .replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
          el.dataset[camel] = s;
        }
      },
      getAttribute(name) {
        if (name === 'class') return el._className;
        return attrs.has(name) ? attrs.get(name) : null;
      },
      removeAttribute(name) {
        attrs.delete(name);
        if (name === 'disabled') el.disabled = false;
      },
      hasAttribute(name) {
        return attrs.has(name);
      },
      appendChild(child) {
        if (!child) return child;
        if (child.parentNode && Array.isArray(child.parentNode.childNodes)) {
          const idx = child.parentNode.childNodes.indexOf(child);
          if (idx >= 0) child.parentNode.childNodes.splice(idx, 1);
        }
        child.parentNode = el;
        child.parentElement = el;
        children.push(child);
        return child;
      },
      removeChild(child) {
        const idx = children.indexOf(child);
        if (idx >= 0) {
          children.splice(idx, 1);
          child.parentNode = null;
          child.parentElement = null;
        }
        return child;
      },
      insertBefore(node, ref) {
        const idx = children.indexOf(ref);
        node.parentNode = el;
        node.parentElement = el;
        if (idx < 0) children.push(node);
        else children.splice(idx, 0, node);
        return node;
      },
      replaceChildren(...nodes) {
        children.length = 0;
        nodes.forEach((n) => el.appendChild(n));
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      removeEventListener(type, fn) {
        const list = listeners.get(type) || [];
        listeners.set(
          type,
          list.filter((f) => f !== fn),
        );
      },
      dispatchEvent(ev) {
        const event = ev || { type: '' };
        event.target = event.target || el;
        event.currentTarget = el;
        event.preventDefault = event.preventDefault || (() => {});
        event.stopPropagation = event.stopPropagation || (() => {});
        const list = listeners.get(event.type) || [];
        for (const fn of list) fn(event);
        return true;
      },
      click() {
        el.dispatchEvent({ type: 'click', target: el });
      },
      focus() {},
      blur() {},
      setPointerCapture() {},
      releasePointerCapture() {},
      scrollIntoView() {},
      getBoundingClientRect() {
        return { x: 0, y: 0, top: 0, left: 0, right: 320, bottom: 200, width: 320, height: 200 };
      },
      querySelector(sel) {
        return el.querySelectorAll(sel)[0] || null;
      },
      querySelectorAll(sel) {
        const results = [];
        const match = (node) => {
          if (!node || node.nodeType !== 1) return false;
          if (sel.startsWith('#')) return node.id === sel.slice(1);
          if (sel.startsWith('.')) return node.classList.contains(sel.slice(1));
          const attrMatch = sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
          if (attrMatch) {
            const v = node.getAttribute(attrMatch[1]);
            return attrMatch[2] === undefined ? v !== null : v === attrMatch[2];
          }
          return node.tagName === sel.toUpperCase();
        };
        const walk = (node) => {
          for (const c of node.childNodes || []) {
            if (match(c)) results.push(c);
            walk(c);
          }
        };
        walk(el);
        return results;
      },
      _attrs: attrs,
      _listeners: listeners,
    };
    el.classList = makeClassList(el);
    return el;
  }

  function makeText(str) {
    return {
      nodeType: 3,
      _text: String(str ?? ''),
      parentNode: null,
      parentElement: null,
      isConnected: true,
      get textContent() {
        return this._text;
      },
      set textContent(v) {
        this._text = String(v ?? '');
      },
    };
  }

  const head = makeEl('head');
  const body = makeEl('body');
  const documentElement = makeEl('html');
  documentElement.appendChild(head);
  documentElement.appendChild(body);
  const appRoot = makeEl('div');
  appRoot.id = 'app';
  body.appendChild(appRoot);

  const postedMessages = [];
  const doc = {
    nodeType: 9,
    documentElement,
    head,
    body,
    title: '',
    createElement: (tag) => makeEl(tag, null),
    createElementNS: (ns, tag) => makeEl(tag, ns),
    createTextNode: (t) => makeText(t),
    getElementById: (id) => byId.get(id) || null,
    querySelector: (sel) => documentElement.querySelector(sel),
    querySelectorAll: (sel) => documentElement.querySelectorAll(sel),
    addEventListener: (type, fn) => {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener: (type, fn) => {
      const list = docListeners.get(type) || [];
      docListeners.set(
        type,
        list.filter((f) => f !== fn),
      );
    },
  };

  const pendingTimers = [];
  const win = {
    document: doc,
    location: { href: 'http://localhost/papermorph/test/', origin: 'http://localhost', pathname: '/papermorph/test/', search: '', hash: '' },
    history: { replaceState: () => {}, pushState: () => {} },
    navigator: { userAgent: 'node-smoke' },
    matchMedia: () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }),
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    setTimeout: (fn) => {
      pendingTimers.push(fn);
      return pendingTimers.length;
    },
    clearTimeout: () => {},
    localStorage: {
      _map: new Map(),
      getItem(k) { return this._map.has(k) ? this._map.get(k) : null; },
      setItem(k, v) { this._map.set(k, String(v)); },
      removeItem(k) { this._map.delete(k); },
    },
    addEventListener: (type, fn) => {
      if (!windowListeners.has(type)) windowListeners.set(type, []);
      windowListeners.get(type).push(fn);
    },
    removeEventListener: (type, fn) => {
      const list = windowListeners.get(type) || [];
      windowListeners.set(
        type,
        list.filter((f) => f !== fn),
      );
    },
    dispatchMessage(data) {
      const msg = Object.assign({ source: 'edu-quiz-play' }, data);
      const ev = { data: msg, origin: 'http://localhost', source: win.parent };
      for (const fn of windowListeners.get('message') || []) fn(ev);
    },
    flushTimers() {
      let guard = 0;
      while (pendingTimers.length > 0 && guard < 20) {
        const batch = pendingTimers.splice(0, pendingTimers.length);
        for (const fn of batch) fn();
        guard += 1;
      }
    },
    parent: {
      postMessage(msg) {
        postedMessages.push(msg);
      },
    },
    scrollTo: () => {},
    AudioContext: undefined,
    webkitAudioContext: undefined,
    MutationObserver: function () {
      this.observe = () => {};
      this.disconnect = () => {};
    },
    Event: function (type) {
      this.type = type;
    },
  };
  win.window = win;
  win.self = win;
  win.top = {};

  return { win, doc, appRoot, postedMessages, makeEl };
}

function scanTreeForBadTokens(node, label, issues) {
  if (!node) return;
  if (node.nodeType === 3) {
    if (BAD_TEXT_RE.test(node._text)) {
      issues.push(`${label}: text 含異常標記「${node._text.slice(0, 60)}」`);
    }
    return;
  }
  if (node._text && BAD_TEXT_RE.test(node._text)) {
    issues.push(`${label}: textContent 含異常標記「${node._text.slice(0, 60)}」`);
  }
  if (node._attrs) {
    for (const [k, v] of node._attrs.entries()) {
      if (BAD_TEXT_RE.test(v)) {
        issues.push(`${label}: attr ${k} 含異常標記「${v.slice(0, 60)}」`);
      }
    }
  }
  for (const c of node.childNodes || []) {
    scanTreeForBadTokens(c, label, issues);
  }
}

function loadScript(ctx, filePath) {
  const code = fs.readFileSync(filePath, 'utf8');
  vm.runInContext(code, ctx, { filename: filePath });
}

function createExplainerCtx(libDir) {
  const env = createStubDom();
  const ctx = vm.createContext(
    Object.assign(
      {
        console,
        Math,
        Date,
        JSON,
        Number,
        String,
        Boolean,
        Array,
        Object,
        RegExp,
        Error,
        Set,
        Map,
        parseInt,
        parseFloat,
        isNaN,
        isFinite,
        encodeURIComponent,
        decodeURIComponent,
        URL,
      },
      env.win,
    ),
  );
  // Ensure window === globalThis inside VM context
  vm.runInContext('this.window = this; this.self = this; this.globalThis = this;', ctx);
  for (const name of ['bridge.js', 'primitives.js', 'explainer-core.js']) {
    loadScript(ctx, path.join(libDir, name));
  }
  return { env, ctx };
}

export function runExplainerSmokeTest({ root, chapters, sampleSpecsByTemplate }) {
  const libDir = path.join(root, 'public', 'papermorph', 'lib');
  const univDir = path.join(root, 'public', 'papermorph', 'universal');
  const errors = [];

  // A. Smoke-mount every flagship chapter.js and step through all beats
  for (const ch of chapters) {
    const scriptPath = path.join(root, 'public', 'papermorph', ch.slug, 'chapter.js');
    if (!fs.existsSync(scriptPath)) continue;
    const { env, ctx } = createExplainerCtx(libDir);
    let capturedConfig = null;
    const origMount = ctx.EduExplainerCore.mount;
    ctx.EduExplainerCore.mount = (cfg) => {
      capturedConfig = cfg;
      return origMount(cfg);
    };
    try {
      loadScript(ctx, scriptPath);
      if (capturedConfig && Array.isArray(capturedConfig.beats)) {
        for (let i = 0; i < capturedConfig.beats.length; i += 1) {
          const stage = env.makeEl('div');
          const controls = env.makeEl('div');
          const beat = capturedConfig.beats[i];
          if (typeof beat.render === 'function') {
            const dummyCtx = {
              bridge: ctx.EduExplainerBridge,
              primitives: ctx.EduExplainerPrimitives,
              setZhuyinText: (node, _key, text) => { node.textContent = String(text ?? ''); },
              unlockQuiz: () => {},
              getZhuyinOn: () => false,
            };
            beat.render(stage, controls, dummyCtx);
            scanTreeForBadTokens(stage, `flagship:${ch.slug}:beat${i + 1}:stage`, errors);
            scanTreeForBadTokens(controls, `flagship:${ch.slug}:beat${i + 1}:controls`, errors);
          }
        }
      }
      scanTreeForBadTokens(env.appRoot, `flagship:${ch.slug}:mount`, errors);
    } catch (err) {
      errors.push(`flagship ${ch.slug} 冒煙執行例外：${err?.message || String(err)}`);
    }
  }

  // B. Smoke-execute all 19 universal templates + every collected sub-mode + boundary specs
  const { env, ctx } = createExplainerCtx(libDir);
  try {
    for (const name of ['stage-math.js', 'stage-science.js', 'stage-concept.js']) {
      loadScript(ctx, path.join(univDir, name));
    }
    const registry = Object.assign(
      {},
      ctx.EduUnivMath || {},
      ctx.EduUnivScience || {},
      ctx.EduUnivConcept || {},
    );
    const dummyCtx = {
      bridge: ctx.EduExplainerBridge,
      primitives: ctx.EduExplainerPrimitives,
      setZhuyinText: (node, _key, text) => { node.textContent = String(text ?? ''); },
      requestOpen3D: () => {},
      openExternalLink: () => {},
    };

    const runCase = (label, templateId, spec, assertFn, assertAfterMaxFn) => {
      const fn = registry[templateId];
      if (typeof fn !== 'function') {
        errors.push(`universal 冒煙找不到渲染器：${templateId}（${label}）`);
        return;
      }
      const stage = env.makeEl('div');
      const controls = env.makeEl('div');
      try {
        fn(stage, controls, spec, dummyCtx);
        scanTreeForBadTokens(stage, `universal:${label}:init:stage`, errors);
        scanTreeForBadTokens(controls, `universal:${label}:init:controls`, errors);
        if (assertFn) assertFn(stage, controls);

        // Trigger any range inputs at max value to verify slider boundary safety
        for (const inp of controls.querySelectorAll('input')) {
          if (inp.getAttribute('type') === 'range' || inp.type === 'range') {
            if (inp.max !== '' && inp.max !== undefined) {
              inp.value = inp.max;
              inp.dispatchEvent({ type: 'input', target: inp });
            }
          }
        }
        if (assertAfterMaxFn) assertAfterMaxFn(stage, controls);

        // Trigger toggle buttons once to exercise alternate states
        const radioBtns = controls.querySelectorAll('button');
        for (const btn of radioBtns.slice(0, 6)) {
          if (btn.getAttribute('role') === 'radio') btn.click();
        }
        scanTreeForBadTokens(stage, `universal:${label}:stage`, errors);
        scanTreeForBadTokens(controls, `universal:${label}:controls`, errors);
      } catch (err) {
        errors.push(`universal ${label} (${templateId}) 冒煙執行例外：${err?.message || String(err)}`);
      }
    };

    for (const [key, entry] of sampleSpecsByTemplate.entries()) {
      runCase(key, entry.templateId, entry.spec);
    }

    // Explicit regression assertions for P1-1 / P1-2 / P1-3
    runCase(
      'reg-place-value-2768',
      'place_value',
      { templateId: 'place_value', params: { value: 2768, places: 4 }, interactiveParam: { min: 0, max: 3268, step: 100 } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('千位') || !txt.includes('2768')) {
          errors.push(`regression place_value 2768 異常，預期含「千位」與「2768」，實際：${txt.slice(0, 80)}`);
        }
      },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('千位') || !txt.includes('3268')) {
          errors.push(`regression place_value 2768→3268 異常，預期含「千位」與「3268」，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-place-value-5409',
      'place_value',
      { templateId: 'place_value', params: { value: 5409, places: 4 }, interactiveParam: { min: 0, max: 5909, step: 100 } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('千位') || !txt.includes('5409')) {
          errors.push(`regression place_value 5409 異常，預期含「千位」與「5409」，實際：${txt.slice(0, 80)}`);
        }
      },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('千位') || !txt.includes('5909')) {
          errors.push(`regression place_value 5409→5909 異常，預期含「千位」與「5909」，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-place-value-635-max1135',
      'place_value',
      { templateId: 'place_value', params: { value: 635, places: 3 }, interactiveParam: { min: 0, max: 1135, step: 100 } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('635')) {
          errors.push(`regression place_value 635 異常，實際：${txt.slice(0, 80)}`);
        }
      },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('千位') || !txt.includes('1135')) {
          errors.push(`regression place_value 635→1135 異常，預期含「千位」與「1135」，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-fraction-7-5',
      'fraction_bar',
      { templateId: 'fraction_bar', params: { numerator: 7, denominator: 5 } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('7/5') || !txt.includes('1又2/5')) {
          errors.push(`regression fraction_bar 7/5 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-fraction-12-5',
      'fraction_bar',
      { templateId: 'fraction_bar', params: { numerator: 12, denominator: 5 } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('12/5') || !txt.includes('2又2/5')) {
          errors.push(`regression fraction_bar 12/5 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-fraction-75-100',
      'fraction_bar',
      { templateId: 'fraction_bar', params: { numerator: 75, denominator: 100 } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('75/100 ＝ 75%')) {
          errors.push(`regression fraction_bar 75/100 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-rect-parallelogram',
      'rect_geometry',
      { templateId: 'rect_geometry', params: { shape: 'parallelogram', base: 6, height: 4, unit: 'cm' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('平行四邊形')) {
          errors.push(`regression rect_geometry parallelogram 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-light-refraction',
      'light_optics',
      { templateId: 'light_optics', params: { mode: 'refraction', angle: 45 } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('折射')) {
          errors.push(`regression light_optics refraction 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-light-shadow',
      'light_optics',
      { templateId: 'light_optics', params: { mode: 'shadow' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('影')) {
          errors.push(`regression light_optics shadow 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-water-capillary',
      'water_states',
      { templateId: 'water_states', params: { mode: 'capillary' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('毛細')) {
          errors.push(`regression water_states capillary 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-water-siphon',
      'water_states',
      { templateId: 'water_states', params: { mode: 'siphon' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('虹吸')) {
          errors.push(`regression water_states siphon 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-water-communicating',
      'water_states',
      { templateId: 'water_states', params: { mode: 'communicating' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('連通管')) {
          errors.push(`regression water_states communicating 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-magnet-gravity',
      'magnet_force',
      { templateId: 'magnet_force', params: { mode: 'gravity' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('引力') && !txt.includes('重力')) {
          errors.push(`regression magnet_force gravity 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-magnet-friction',
      'magnet_force',
      { templateId: 'magnet_force', params: { mode: 'friction' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('摩擦')) {
          errors.push(`regression magnet_force friction 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-magnet-compass',
      'magnet_force',
      { templateId: 'magnet_force', params: { mode: 'compass' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('指北針') && !txt.includes('指針')) {
          errors.push(`regression magnet_force compass 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
    runCase(
      'reg-magnet-gears',
      'magnet_force',
      { templateId: 'magnet_force', params: { mode: 'gears' } },
      (stage) => {
        const txt = stage.textContent;
        if (!txt.includes('齒輪')) {
          errors.push(`regression magnet_force gears 異常，實際：${txt.slice(0, 80)}`);
        }
      },
    );
  } catch (err) {
    errors.push(`universal 引擎載入失敗：${err?.message || String(err)}`);
  }

  // C. Smoke-mount universal-chapter.js via INIT_LESSON_PAYLOAD (spatial3d + warmup disable + Zhuyin refresh)
  const uc = createExplainerCtx(libDir);
  try {
    for (const name of ['stage-math.js', 'stage-science.js', 'stage-concept.js', 'universal-chapter.js']) {
      loadScript(uc.ctx, path.join(univDir, name));
    }
    uc.env.win.dispatchMessage({
      type: 'INIT_LESSON_PAYLOAD',
      payload: {
        alreadyCompleted: false,
        showZhuyin: false,
        speechSlowMode: false,
        lessonPayload: {
          stageId: 'smoke-univ',
          stageTitle: '冒煙單元',
          scenes: [
            {
              sceneId: 's1',
              componentType: 'VISUAL_ANCHOR',
              title: '假分數',
              narrationText: '滿五份就是一條。',
              visualSpec: { templateId: 'fraction_bar', params: { numerator: 7, denominator: 5 } },
            },
            {
              sceneId: 's2',
              componentType: 'SPATIAL_3D_SCENE',
              title: '立體',
              narrationText: '轉轉看。',
              spatial3d: { modelType: 'EARTH_MOON_SUN', prompt: '觀察日地月。' },
            },
            {
              sceneId: 's3',
              componentType: 'WARMUP_CHECK',
              title: '暖身檢查點',
              narrationText: '選出正確答案。',
              warmupCheck: {
                prompt: '7/5 等於幾又幾分之幾？',
                options: ['1又2/5', '2又1/5', '1又1/5', '2又2/5'],
                answerIndex: 0,
                hint: '7 除以 5 商 1 餘 2。',
              },
            },
          ],
        },
      },
    });
    // Trigger Zhuyin ON via PREFS_UPDATE + verify REQUEST_ZHUYIN gets sent
    uc.env.win.dispatchMessage({ type: 'PREFS_UPDATE', payload: { showZhuyin: true } });
    uc.env.win.flushTimers();
    scanTreeForBadTokens(uc.env.appRoot, 'universal-chapter:INIT_LESSON_PAYLOAD', errors);
    const reqs = uc.env.postedMessages.filter((m) => m && m.type === 'REQUEST_ZHUYIN');
    if (reqs.length === 0) {
      errors.push('universal-chapter 開啟注音後未發出 REQUEST_ZHUYIN 訊息');
    }
    // Check switching to warmup checkpoint, clicking wrong option (P2-1 feedback Zhuyin), & eliminating option (P3-1 disabled)
    const navBtns = uc.env.appRoot.querySelectorAll('button');
    const warmupTab = navBtns.find((b) => (b.textContent || '').includes('小試身手'));
    if (!warmupTab) {
      errors.push('universal-chapter 找不到「小試身手」分頁按鈕');
    } else {
      const beforeReqs = uc.env.postedMessages.filter((m) => m && m.type === 'REQUEST_ZHUYIN').length;
      warmupTab.click();
      uc.env.win.flushTimers();
      const afterTabReqs = uc.env.postedMessages.filter((m) => m && m.type === 'REQUEST_ZHUYIN').length;
      if (afterTabReqs <= beforeReqs) {
        errors.push('universal-chapter 切換至暖身檢查點後未自動補發動態 REQUEST_ZHUYIN（P2-1 回歸）');
      }
      const wrongBtn = uc.env.appRoot.querySelectorAll('button').find((b) => (b.textContent || '').includes('2又1/5'));
      if (wrongBtn) {
        const beforeFbReqs = uc.env.postedMessages.filter((m) => m && m.type === 'REQUEST_ZHUYIN').length;
        wrongBtn.click();
        uc.env.win.flushTimers();
        const afterFbReqs = uc.env.postedMessages.filter((m) => m && m.type === 'REQUEST_ZHUYIN').length;
        if (afterFbReqs <= beforeFbReqs) {
          errors.push('universal-chapter 點選暖身錯誤選項後未對動態回饋補發 REQUEST_ZHUYIN（P2-1 回歸）');
        }
      }
      const helpBtn = uc.env.appRoot.querySelectorAll('button').find((b) => (b.textContent || '').includes('小智老師幫我排除一個選項'));
      if (!helpBtn) {
        errors.push('universal-chapter 找不到「小智老師幫我排除一個選項」按鈕');
      } else {
        helpBtn.click();
        const elimBtn = uc.env.appRoot.querySelectorAll('button').find((b) => b.classList.contains('is-eliminated'));
        if (!elimBtn || (!elimBtn.disabled && elimBtn.getAttribute('disabled') === null)) {
          errors.push('universal-chapter 排除錯誤選項後未設 disabled（P3-1 回歸）');
        }
      }
    }
  } catch (err) {
    errors.push(`universal-chapter INIT_LESSON_PAYLOAD 冒煙例外：${err?.message || String(err)}`);
  }

  return errors;
}
