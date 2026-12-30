(function () {
  'use strict';

  var ORIGIN = window.location.origin;
  var listeners = [];
  var pendingZhuyin = new Map();
  var reqSeq = 0;
  var audioCtx = null;

  function playTone(freq, duration, type, volume, endFreq) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (typeof endFreq === 'number') {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }
      gain.gain.setValueAtTime(volume || 0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_err) {
      // 瀏覽器不支援或靜音模式時略過音效
    }
  }

  var sfx = {
    tap: function () {
      playTone(520, 0.06, 'sine', 0.04, 620);
    },
    step: function () {
      playTone(440, 0.08, 'triangle', 0.045, 587);
    },
    correct: function () {
      playTone(523.25, 0.12, 'triangle', 0.07, 659.25);
      setTimeout(function () {
        playTone(783.99, 0.18, 'triangle', 0.07, 1046.5);
      }, 90);
    },
    wrong: function () {
      playTone(260, 0.18, 'sawtooth', 0.04, 190);
    },
  };

  function post(type, payload) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        { source: 'edu-explainer', type: type, payload: payload || {} },
        ORIGIN,
      );
    }
  }

  window.addEventListener('message', function (event) {
    if (event.origin !== ORIGIN) return;
    if (event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.source !== 'edu-quiz-play' || typeof data.type !== 'string') {
      return;
    }
    if (data.type === 'ZHUYIN_DATA' && data.payload && data.payload.requestId) {
      var entry = pendingZhuyin.get(data.payload.requestId);
      if (entry) {
        clearTimeout(entry.timer);
        pendingZhuyin.delete(data.payload.requestId);
        entry.resolve(data.payload.segmentsByKey || {});
      }
      return;
    }
    for (var i = 0; i < listeners.length; i += 1) {
      listeners[i](data.type, data.payload || {});
    }
  });

  window.addEventListener('error', function (event) {
    post('RUNTIME_ERROR', { message: String(event.message || '互動解說發生執行期錯誤') });
  });

  window.addEventListener('unhandledrejection', function (event) {
    post('RUNTIME_ERROR', { message: String(event.reason || '互動解說非同步錯誤') });
  });

  function onMessage(handler) {
    listeners.push(handler);
  }

  function requestZhuyin(textsByKey) {
    if (!window.parent || window.parent === window) {
      return Promise.resolve({});
    }
    var keys = Object.keys(textsByKey || {});
    if (keys.length === 0) return Promise.resolve({});
    reqSeq += 1;
    var requestId = 'zy-' + reqSeq;
    return new Promise(function (resolve) {
      var timer = setTimeout(function () {
        pendingZhuyin.delete(requestId);
        resolve({});
      }, 2500);
      pendingZhuyin.set(requestId, { resolve: resolve, timer: timer });
      post('REQUEST_ZHUYIN', { requestId: requestId, textsByKey: textsByKey });
    });
  }

  function speak(text) {
    post('SPEAK_TEXT', { text: String(text || '') });
  }

  function stopSpeech() {
    post('STOP_SPEECH', {});
  }

  function reportResize(height) {
    if (typeof height === 'number' && Number.isFinite(height)) {
      post('RESIZE', { height: Math.ceil(height) });
    }
  }

  function openExternal(url) {
    post('OPEN_EXTERNAL_LINK', { url: String(url || '') });
  }

  function open3D() {
    post('REQUEST_OPEN_3D', {});
  }

  window.EduExplainerBridge = {
    post: post,
    onMessage: onMessage,
    requestZhuyin: requestZhuyin,
    speak: speak,
    stopSpeech: stopSpeech,
    reportResize: reportResize,
    openExternal: openExternal,
    open3D: open3D,
    sfx: sfx,
  };
})();

