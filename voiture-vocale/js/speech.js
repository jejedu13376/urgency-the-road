(function (root) {
  var talking = false;
  var listening = false;
  var alive = false;
  var rec = null;
  var restartTimer = 0;
  var backoff = 180;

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

  function say(text, hooks) {
    hooks = hooks || {};
    if (!root.speechSynthesis || typeof root.SpeechSynthesisUtterance !== "function") {
      if (hooks.onend) hooks.onend();
      return;
    }
    var u = new root.SpeechSynthesisUtterance(text);
    var voice = frenchVoice();
    u.lang = "fr-FR";
    if (voice) u.voice = voice;
    u.rate = hooks.eco ? 1 : 1.05;
    u.volume = hooks.eco ? 0.75 : 1;
    talking = true;
    if (hooks.onstart) hooks.onstart();
    u.onend = function () {
      talking = false;
      if (hooks.onend) hooks.onend();
      kick(80);
    };
    u.onerror = function () {
      talking = false;
      if (hooks.onend) hooks.onend();
      kick(80);
    };
    root.speechSynthesis.cancel();
    root.speechSynthesis.speak(u);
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
    rec.onresult = function (ev) {
      var i;
      for (i = ev.resultIndex; i < ev.results.length; i++) {
        var piece = ev.results[i][0] && ev.results[i][0].transcript;
        if (!piece) continue;
        if (!ev.results[i].isFinal && handlers.ready && !handlers.ready(piece)) continue;
        if (piece === lastSent) continue;
        lastSent = piece;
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
      if (!listening) return;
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
