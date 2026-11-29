(function (root) {
  var KEY = "voiture-vocale.v1";
  var BUILD_START = 1795922839462;
  var DURATION = 15 * 60 * 1000;

  function empty() {
    return {
      profil: { prenom: "", nom: "", naissance: "", telephone: "", email: "", adresse: "" },
      signature: "",
      outbox: [],
      contacts: [],
      files: [{ name: "document-voiture.txt", body: "Document local de la voiture." }],
      copies: [],
      lastStage: "optim",
      lastText: "",
      eco: false
    };
  }

  function load() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(KEY);
      if (!raw) return empty();
      var data = JSON.parse(raw);
      var base = empty();
      base.profil = Object.assign(base.profil, data.profil || {});
      base.signature = data.signature || "";
      base.outbox = Array.isArray(data.outbox) ? data.outbox.slice(0, 20) : [];
      base.contacts = Array.isArray(data.contacts) ? data.contacts.slice(0, 50) : [];
      base.files = Array.isArray(data.files) && data.files.length ? data.files.slice(0, 20) : base.files;
      base.copies = Array.isArray(data.copies) ? data.copies.slice(0, 10) : [];
      base.lastStage = data.lastStage || "optim";
      base.lastText = data.lastText || "";
      base.eco = !!data.eco;
      return base;
    } catch (e) {
      return empty();
    }
  }

  function save(state) {
    try {
      if (root.localStorage) root.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) { /* quota local */ }
  }

  root.Voiture = root.Voiture || {};
  root.Voiture.session = { KEY: KEY, BUILD_START: BUILD_START, DURATION: DURATION, load: load, save: save, empty: empty };
})(typeof window !== "undefined" ? window : globalThis);
