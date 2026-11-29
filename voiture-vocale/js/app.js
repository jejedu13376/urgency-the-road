(function () {
  var V = window.Voiture;
  var stage = document.getElementById("stage");
  var heard = document.getElementById("heard");
  var robot = document.getElementById("robot");
  var orb = document.getElementById("orb");
  var listenEl = document.getElementById("listen");
  var state = V.session.load();
  var engine = null;
  var drawing = false;
  var lastHeard = "";
  var lastHeardAt = 0;
  var lastAction = "";
  var lastActionAt = 0;
  var resumed = !!(state.lastText || state.profil.prenom || state.signature || state.outbox.length);

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function el(tag, text, parent) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function remember(stageName) {
    state.lastStage = stageName;
    V.session.save(state);
  }
  function say(text) {
    robot.classList.add("talking");
    V.speech.say(text, {
      eco: state.eco,
      onend: function () { robot.classList.remove("talking"); }
    });
  }
  function enqueue(raw) {
    var text = String(raw || "").replace(/\s+/g, " ").trim();
    if (!text) return;
    var cmd = V.parse(text);
    if (cmd.type === "empty") return;
    var now = Date.now();
    if (text === lastHeard && now - lastHeardAt < 900) return;
    if (cmd.type !== "copy" && cmd.type === lastAction && now - lastActionAt < 1600) return;
    lastHeard = text;
    lastHeardAt = now;
    lastAction = cmd.type;
    lastActionAt = now;
    handle(text);
  }
  function applyEco() {
    document.body.classList.toggle("eco", !!state.eco);
  }

  function tick() {
    var left = Math.max(0, V.session.BUILD_START + V.session.DURATION - Date.now());
    var m = Math.floor(left / 60000);
    var s = Math.floor((left % 60000) / 1000);
    document.getElementById("cd").textContent = m + ":" + String(s).padStart(2, "0");
    document.getElementById("cd-label").textContent = left ? "Création en cours" : "Création terminée";
  }
  tick();
  setInterval(tick, state.eco ? 5000 : 1000);

  function showOptim() {
    remember("optim");
    clear(stage);
    el("h2", "Optimisation", stage);
    var items = [
      "Dossier projet : voiture-vocale, fichiers séparés pour les modifier plus tard.",
      "Reconnaissance : grammaire locale, et moteur du navigateur en local si il le permet.",
      "Documents : moteur natif, sans bibliothèque.",
      "Cache : contacts et messages préchargés au repos.",
      "Face : SVG, animée seulement hors économie d'énergie.",
      "Audio : une seule voix à la fois, signature compressée en JPEG.",
      "Démarrage différé : le micro ne part qu'après l'appui.",
      "Session : tout est repris depuis cet ordinateur."
    ];
    var ul = el("ul", "", stage);
    items.forEach(function (item) { el("li", item, ul); });
    var bytes = 0;
    try { bytes = new Blob([localStorage.getItem(V.session.KEY) || ""]).size; } catch (e) { bytes = 0; }
    el("p", "Mémoire locale : " + bytes + " octets. Cache prêt : " + (V.cache.memory.ready ? "oui" : "non") + ".", stage);
  }

  function field(label, key) {
    var lab = el("label", label, stage);
    var input = document.createElement("input");
    input.value = state.profil[key];
    input.autocomplete = "off";
    input.addEventListener("input", function () {
      state.profil[key] = input.value;
      V.session.save(state);
    });
    lab.appendChild(input);
  }

  function showProfil() {
    remember("profile");
    clear(stage);
    el("h2", "Renseignements", stage);
    el("p", "Gardés seulement sur cet ordinateur.", stage);
    field("Prénom", "prenom");
    field("Nom", "nom");
    field("Date de naissance", "naissance");
    field("Téléphone", "telephone");
    field("Email", "email");
    field("Adresse", "adresse");
  }

  function showSignature() {
    remember("signature");
    clear(stage);
    el("h2", "Signature", stage);
    el("p", "Un tracé. Ensuite, dis « signe ».", stage);
    var canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 200;
    stage.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#101820";
    ctx.lineWidth = 3;
    if (state.signature) {
      var prev = new Image();
      prev.onload = function () { ctx.drawImage(prev, 0, 0, canvas.width, canvas.height); };
      prev.src = state.signature;
    }
    function pos(ev) {
      var r = canvas.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * (canvas.width / r.width), y: (ev.clientY - r.top) * (canvas.height / r.height) };
    }
    canvas.addEventListener("pointerdown", function (ev) {
      drawing = true;
      canvas.setPointerCapture(ev.pointerId);
      var p = pos(ev);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    });
    canvas.addEventListener("pointermove", function (ev) {
      if (!drawing) return;
      var p = pos(ev);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });
    function endDraw() {
      if (!drawing) return;
      drawing = false;
      V.speech.compressDataUrl(canvas.toDataURL("image/png"), function (small) {
        state.signature = small;
        V.session.save(state);
      });
    }
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);
    var wipe = el("button", "Effacer", stage);
    wipe.type = "button";
    wipe.className = "ghost";
    wipe.addEventListener("click", function () {
      state.signature = "";
      V.session.save(state);
      showSignature();
    });
  }

  function showDoc(signed) {
    remember(signed ? "sign" : "fill");
    clear(stage);
    var docData = V.documents.compose(state.profil, state.signature, signed);
    el("h2", docData.title, stage);
    var doc = el("div", "", stage);
    doc.className = "doc";
    docData.lines.forEach(function (line) { el("p", line, doc); });
    if (docData.signature) {
      el("p", "Signature posée sur commande orale.", doc);
      var img = document.createElement("img");
      img.alt = "Signature enregistrée";
      img.src = docData.signature;
      doc.appendChild(img);
    } else if (docData.missing) {
      el("p", "Aucune signature enregistrée.", doc);
    }
  }

  function showInternet(address) {
    remember("internet");
    clear(stage);
    el("h2", "Fenêtre internet", stage);
    var box = el("div", "", stage);
    box.className = "browser";
    el("div", address || "local://ecran-voiture", box).className = "addr";
    var page = el("div", "", box);
    page.className = "page";
    el("p", "Affiché sur l'écran de la voiture.", page);
    el("p", "Mode local : aucun site externe n'est chargé.", page);
    if (address) el("p", "Adresse demandée : " + address, page);
  }

  function showFile(name) {
    remember("file");
    var wanted = name || "document-voiture.txt";
    var found = null;
    state.files.forEach(function (f) {
      if (V.fold(f.name).indexOf(V.fold(wanted)) >= 0 || V.fold(wanted).indexOf(V.fold(f.name)) >= 0) found = f;
    });
    if (!found && V.fold(wanted).indexOf("profil") >= 0) {
      found = { name: "profil.txt", body: V.documents.fileBody(state.profil) };
    }
    clear(stage);
    el("h2", "Fichier", stage);
    el("p", found ? found.name : wanted, stage);
    el("p", found ? found.body : "Fichier local vide. Rien n'est chargé depuis internet.", stage);
  }

  function pushOut(channel, text) {
    state.outbox.unshift({ channel: channel, text: String(text).slice(0, 500), at: new Date().toISOString() });
    state.outbox = state.outbox.slice(0, 20);
    V.session.save(state);
    V.cache.preload(state);
    clear(stage);
    el("h2", channel, stage);
    el("p", "Enregistré dans la boîte locale. Rien n'est parti sur le réseau.", stage);
    state.outbox.forEach(function (item) { el("p", item.channel + " — " + item.text, stage); });
    remember("outbox");
  }

  function showPhone() {
    remember("phone");
    clear(stage);
    el("h2", "Téléphone", stage);
    el("p", "Contacts préchargés : " + (V.cache.memory.contacts.length || state.contacts.length) + ".", stage);
    if (!state.contacts.length) el("p", "Aucun contact. Dis « ajoute le contact » suivi du nom.", stage);
    state.contacts.forEach(function (c) { el("p", c.name, stage); });
  }

  function promptText() {
    return "Application voiture locale, à la voix. Le robot parle. Tout ordre s'affiche sur l'écran. Téléphone, emails, textos, WhatsApp et réseaux restent dans la boîte locale. Documents et signature aussi. Aucune clé, aucun serveur.";
  }

  function handle(raw) {
    var cmd = V.parse(raw);
    if (cmd.type === "empty") return;
    heard.textContent = String(raw).trim();
    state.lastText = heard.textContent;
    V.session.save(state);
    if (cmd.type === "eco") {
      state.eco = true;
      applyEco();
      V.session.save(state);
      showOptim();
      say("Mode économie. L'écran se calme, la session reste là.");
      return;
    }
    if (cmd.type === "normal") {
      state.eco = false;
      applyEco();
      V.session.save(state);
      say("Mode normal.");
      return;
    }
    if (cmd.type === "optim") { showOptim(); say("Voici l'optimisation, sur l'écran."); return; }
    if (cmd.type === "prompt") {
      clear(stage); el("h2", "Prompt", stage); el("p", promptText(), stage); remember("prompt"); say(promptText()); return;
    }
    if (cmd.type === "phone" || cmd.type === "call") {
      if (cmd.type === "call" && cmd.who) pushOut("Appel", cmd.who);
      else showPhone();
      say(cmd.type === "call" && cmd.who ? "J'appelle " + cmd.who + ", ici, sur l'écran." : "Voici le téléphone. Je reste à l'écoute.");
      return;
    }
    if (cmd.type === "whatsapp") { pushOut("WhatsApp", cmd.text); say("C'est noté. Le message WhatsApp est prêt, ici."); return; }
    if (cmd.type === "sms") { pushOut("Texto", cmd.text); say("Texto enregistré. Je te le montre."); return; }
    if (cmd.type === "email") { pushOut("Email", cmd.text); say("Email préparé. Il reste sur cet écran."); return; }
    if (cmd.type === "social") { pushOut("Réseau social", cmd.text); say("Publication notée. Elle est à l'écran."); return; }
    if (cmd.type === "send-file") { pushOut("Fichier", cmd.name); say("J'ajoute le fichier à l'envoi."); return; }
    if (cmd.type === "file") { showFile(cmd.name); say("J'ouvre le fichier."); return; }
    if (cmd.type === "internet") { showInternet(cmd.address); say("Fenêtre ouverte. Elle reste sur ton écran."); return; }
    if (cmd.type === "signature") { showSignature(); say("Trace ta signature une fois. Je la garderai."); return; }
    if (cmd.type === "sign") {
      if (!state.signature) { showSignature(); say("Signature."); return; }
      showDoc(true);
      say("C'est signé.");
      return;
    }
    if (cmd.type === "fill") { showDoc(false); say("Document rempli avec tes renseignements."); return; }
    if (cmd.type === "copy") {
      if (V.fold(raw).indexOf("copie") < 0 && V.dialogue) {
        var spoken = V.dialogue.reply(raw, V.fold, state);
        clear(stage);
        el("h2", V.dialogue.NAME, stage);
        el("p", spoken, stage);
        remember("talk");
        say(spoken);
        return;
      }
      state.copies.unshift(cmd.text);
      state.copies = state.copies.slice(0, 10);
      V.session.save(state);
      clear(stage); el("h2", "Copie", stage); el("p", cmd.text, stage); remember("copy");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cmd.text).catch(function () {});
      say("C'est copié.");
      return;
    }
    if (cmd.type === "contact") {
      if (cmd.name) state.contacts.unshift({ name: cmd.name });
      state.contacts = state.contacts.slice(0, 50);
      V.session.save(state);
      V.cache.preload(state);
      showPhone();
      say("Contact ajouté. Je te montre le téléphone.");
      return;
    }
    if (cmd.type === "profile") { showProfil(); say("Voici tes renseignements."); return; }
    if (cmd.type === "name") {
      var bits = cmd.value.split(" ");
      state.profil.prenom = bits.shift() || "";
      state.profil.nom = bits.join(" ");
      V.session.save(state);
      showProfil();
      say("Enchanté. J'ai retenu ton nom.");
      return;
    }
    if (cmd.type === "set") {
      state.profil[cmd.field] = cmd.value;
      V.session.save(state);
      showProfil();
      say("C'est enregistré. Je m'en souviendrai ici.");
      return;
    }
    var folded = V.fold(cmd.text);
    var line = "Je t'écoute. Tu peux me demander un message, un fichier, ou de signer.";
    if (folded.indexOf("bonjour") >= 0 || folded.indexOf("salut") >= 0 || folded.indexOf("coucou") >= 0) {
      line = "Bonjour. Je suis avec toi. Dis-moi ce que tu veux faire.";
    } else if (folded.indexOf("merci") >= 0) {
      line = "Avec plaisir. Je reste là.";
    } else if (cmd.text) {
      line = "D'accord. Je note : " + cmd.text;
    }
    clear(stage);
    el("h2", "Assistant", stage);
    el("p", line, stage);
    remember("show");
    say(line);
  }

  function startListen() {
    engine = V.speech.listen({
      onresult: enqueue,
      ready: function (text) {
        return V.parse(text).type !== "empty";
      },
      onmissing: function () {
        listenEl.textContent = "Ce navigateur n'écoute pas";
        say("Je parle, mais ce navigateur n'écoute pas. Ouvre le dossier dans Chrome ou Edge.");
      },
      onerror: function (ev) {
        var code = ev && ev.error ? ev.error : "";
        if (code === "no-speech" || code === "aborted") return;
        if (code === "not-allowed" || code === "service-not-allowed") {
          listenEl.textContent = "Micro bloqué. Autorise-le, puis recharge.";
          engine = null;
          return;
        }
        listenEl.textContent = "J'écoute";
      },
      onend: function () { listenEl.textContent = "J'écoute"; }
    });
    V.speech.openMic(function (level) {
      robot.style.setProperty("--level", String(level));
      robot.classList.toggle("hearing", level > 0.08);
    });
    if (!engine.start) return;
    try {
      engine.start();
      listenEl.textContent = "J'écoute";
    } catch (e) {
      listenEl.textContent = "Micro refusé";
    }
  }

  (function floatOrb() {
    if (orb) {
      var level = parseFloat(getComputedStyle(robot).getPropertyValue("--level")) || 0;
      var t = Date.now() / 1000;
      var bob = Math.sin(t * 1.35) * (state.eco ? 6 : 16);
      var sway = Math.cos(t * 0.72) * (state.eco ? 4 : 12);
      var pulse = 1 + level * 0.5 + (robot.classList.contains("talking") ? 0.14 : 0);
      orb.style.transform = "translate(" + sway.toFixed(1) + "px," + bob.toFixed(1) + "px) scale(" + pulse.toFixed(3) + ")";
    }
    requestAnimationFrame(floatOrb);
  })();

  applyEco();
  showOptim();
  document.getElementById("go").addEventListener("click", function () {
    document.getElementById("start").hidden = true;
    V.cache.schedule(state, function () {
      document.getElementById("opt-chip").textContent = "Cache prêt, 0 requête réseau";
    });
    say(resumed ? "Me revoilà. Je t'écoute." : "Bonjour. Parle-moi normalement, je m'en occupe.");
    startListen();
  });
})();
