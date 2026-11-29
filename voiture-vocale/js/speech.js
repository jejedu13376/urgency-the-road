(function (root) {
  var talking = false;

  function say(text, hooks) {
    hooks = hooks || {};
    if (!root.speechSynthesis || typeof root.SpeechSynthesisUtterance !== "function") {
      if (hooks.onend) hooks.onend();
      return;
    }
    var u = new root.SpeechSynthesisUtterance(text);
    u.lang = "fr-FR";
    u.rate = hooks.eco ? 0.95 : 1;
    u.volume = hooks.eco ? 0.7 : 1;
    talking = true;
    if (hooks.onstart) hooks.onstart();
    u.onend = function () { talking = false; if (hooks.onend) hooks.onend(); };
    u.onerror = function () { talking = false; if (hooks.onend) hooks.onend(); };
    root.speechSynthesis.cancel();
    root.speechSynthesis.speak(u);
  }

  function listen(handlers) {
    var Ctor = root.SpeechRecognition || root.webkitSpeechRecognition;
    if (!Ctor) return { local: false, start: function () { handlers.onmissing(); } };
    var rec = new Ctor();
    rec.lang = "fr-FR";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = function (ev) {
      var last = ev.results[ev.results.length - 1];
      if (last && last[0] && last[0].transcript) handlers.onresult(last[0].transcript);
    };
    rec.onerror = function (ev) { if (handlers.onerror) handlers.onerror(ev); };
    rec.onend = function () { if (handlers.onend) handlers.onend(); };
    return {
      local: false,
      start: function () { rec.start(); },
      stop: function () { rec.onend = null; try { rec.stop(); } catch (e) { /* déjà arrêté */ } }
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
