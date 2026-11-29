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
    var local = false;
    if ("processLocally" in rec) {
      try {
        rec.processLocally = true;
        local = rec.processLocally === true;
      } catch (e) { local = false; }
    }
    rec.onresult = function (ev) {
      var last = ev.results[ev.results.length - 1];
      if (last && last[0] && last[0].transcript) handlers.onresult(last[0].transcript);
    };
    rec.onerror = function () { if (handlers.onerror) handlers.onerror(); };
    rec.onend = function () { if (handlers.onend) handlers.onend(); };
    return {
      local: local,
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

  root.Voiture = root.Voiture || {};
  root.Voiture.speech = { say: say, listen: listen, compressDataUrl: compressDataUrl, isTalking: function () { return talking; } };
})(typeof window !== "undefined" ? window : globalThis);
