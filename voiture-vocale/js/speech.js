(function (root) {
  var talking = false;
  var listening = false;
  var alive = false;
  var rec = null;
  var restartTimer = 0;
  var backoff = 180;
  var saying = "";
  var held = [];
  var handlersRef = null;
  var watch = 0;

  function frenchVoice() {
    if (!root.speechSynthesis || !root.speechSynthesis.getVoices) return null;
    var voices = root.speechSynthesis.getVoices() || [];
    var i;
    var any = null;
    for (i = 0; i < voices.length; i++) {
      var lang = (voices[i].lang || "").toLowerCase();
      if (lang.indexOf("fr") !== 0) continue;
      any = voices[i];
      if (voices[i].localService) return voices[i];
    }
    return any;
  }

  function plain(value) {
    return String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function release() {
    if (talking || !handlersRef || !held.length) return;
    var text = held[held.length - 1];
    held = [];
    handlersRef.onresult(text);
  }

  function say(text, hooks) {
    hooks = hooks || {};
    if (!root.speechSynthesis || typeof root.SpeechSynthesisUtterance !== "function") {
      if (hooks.onend) hooks.onend();
      return;
    }
    var tries = 0;
    var done = false;
    saying = text;
    function finish() {
      if (done) return;
      done = true;
      talking = false;
      saying = "";
      root.clearTimeout(watch);
      if (hooks.onend) hooks.onend();
      if (!alive) kick(80);
      release();
    }
    function attempt() {
      var u = new root.SpeechSynthesisUtterance(text);
      var voice = frenchVoice();
      u.lang = "fr-FR";
      if (voice) u.voice = voice;
      u.rate = hooks.eco ? 1 : 1.05;
      u.volume = hooks.eco ? 0.75 : 1;
      talking = true;
      if (tries === 0 && hooks.onstart) hooks.onstart();
      u.onend = finish;
      u.onerror = function (ev) {
        var code = ev && ev.error ? ev.error : "";
        if ((code === "interrupted" || code === "canceled") && tries < 2) {
          tries += 1;
          root.setTimeout(attempt, 50);
          return;
        }
        finish();
      };
      try {
        if (root.speechSynthesis.paused && root.speechSynthesis.resume) root.speechSynthesis.resume();
      } catch (e) { /* déjà actif */ }
      root.speechSynthesis.speak(u);
    }
    root.clearTimeout(watch);
    watch = root.setTimeout(finish, Math.min(12000, 900 + String(text).length * 80));
    attempt();
  }

  function kick(delay) {
    if (!listening || alive || !rec) return;
    root.clearTimeout(restartTimer);
    restartTimer = root.setTimeout(function () {
      if (!listening || alive) return;
      try {
        rec.start();
      } catch (e) {
        backoff = Math.min(1200, backoff * 2);
        kick(backoff);
      }
    }, delay == null ? backoff : delay);
  }

  function listen(handlers) {
    var Ctor = root.SpeechRecognition || root.webkitSpeechRecognition;
    if (!Ctor) return { local: false, start: function () { handlers.onmissing(); } };
    rec = new Ctor();
    rec.lang = "fr-FR";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    var lastSent = "";
    rec.onstart = function () { alive = true; backoff = 180; };
    handlersRef = handlers;
    rec.onresult = function (ev) {
      var i;
      for (i = ev.resultIndex; i < ev.results.length; i++) {
        var piece = ev.results[i][0] && ev.results[i][0].transcript;
        if (!piece) continue;
        if (!ev.results[i].isFinal && handlers.ready && !handlers.ready(piece)) continue;
        if (piece === lastSent) continue;
        var heard = plain(piece);
        var voice = plain(saying);
        if (talking && voice && (heard === voice || voice.indexOf(heard) >= 0 || heard.indexOf(voice) >= 0)) continue;
        lastSent = piece;
        if (talking) {
          held.push(piece);
          continue;
        }
        handlers.onresult(piece);
      }
    };
    rec.onerror = function (ev) {
      var code = ev && ev.error ? ev.error : "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        listening = false;
        if (handlers.onerror) handlers.onerror(ev);
        return;
      }
      if (handlers.onerror) handlers.onerror(ev);
      if (code === "network" || code === "audio-capture") backoff = Math.min(1200, backoff * 2);
    };
    rec.onend = function () {
      alive = false;
      if (!listening || talking) return;
      kick(codeDelay());
    };
    function codeDelay() { return backoff; }
    return {
      local: false,
      start: function () { listening = true; kick(0); },
      stop: function () {
        listening = false;
        root.clearTimeout(restartTimer);
        try { rec.stop(); } catch (e) { /* déjà arrêté */ }
      }
    };
  }

  function compressDataUrl(dataUrl, done) {
    if (!dataUrl || !root.document) { done(dataUrl || ""); return; }
    var img = new root.Image();
    img.onload = function () {
      var canvas = root.document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 100;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      done(canvas.toDataURL("image/jpeg", 0.6));
    };
    img.onerror = function () { done(dataUrl); };
    img.src = dataUrl;
  }

  function openMic(onlevel) {
    var media = root.navigator && root.navigator.mediaDevices;
    if (!media || !media.getUserMedia) return Promise.resolve(false);
    return media.getUserMedia({ audio: true }).then(function (stream) {
      var Ctx = root.AudioContext || root.webkitAudioContext;
      if (!Ctx) return true;
      var audio = new Ctx();
      var source = audio.createMediaStreamSource(stream);
      var meter = audio.createAnalyser();
      meter.fftSize = 256;
      source.connect(meter);
      var data = new Uint8Array(meter.fftSize);
      function tick() {
        meter.getByteTimeDomainData(data);
        var sum = 0;
        var i;
        for (i = 0; i < data.length; i++) {
          var v = (data[i] - 128) / 128;
          sum += v * v;
        }
        onlevel(Math.min(1, Math.sqrt(sum / data.length) * 5));
        root.requestAnimationFrame(tick);
      }
      tick();
      return true;
    }).catch(function () { return false; });
  }

  root.Voiture = root.Voiture || {};
  root.Voiture.speech = {
    say: say,
    listen: listen,
    openMic: openMic,
    compressDataUrl: compressDataUrl,
    isTalking: function () { return talking; }
  };
})(typeof window !== "undefined" ? window : globalThis);
