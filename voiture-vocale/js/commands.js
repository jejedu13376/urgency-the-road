(function (root) {
  function fold(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/['’]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  function after(text, marker) {
    var i = text.indexOf(marker);
    return i < 0 ? "" : text.slice(i + marker.length).trim();
  }

  function has(text, pattern) { return pattern.test(text); }

  function best(text, raw) {
    var found = [];
    function add(rank, cmd) { found.push({ rank: rank, cmd: cmd }); }
    if (has(text, /econom/)) add(9, { type: "eco" });
    if (has(text, /mode normal/) || text === "reprends") add(9, { type: "normal" });
    if (has(text, /optimis/)) add(8, { type: "optim" });
    if (has(text, /prompt/)) add(7, { type: "prompt" });
    if (has(text, /whatsapp/)) add(9, { type: "whatsapp", text: after(text, "whatsapp") || "message" });
    if (has(text, /texto|sms/)) add(9, { type: "sms", text: after(text, "texto") || after(text, "sms") || "message" });
    if (has(text, /fichier/) && has(text, /envoie|envoi/)) add(9, { type: "send-file", name: after(text, "fichier") || "document-voiture.txt" });
    if (has(text, /mail|courriel/)) add(8, { type: "email", text: after(text, "email") || after(text, "courriel") || after(text, "mail") || "message" });
    if (has(text, /appelle/)) add(8, { type: "call", who: after(text, "appelle") || "contact" });
    if (has(text, /telephone/)) add(7, { type: "phone" });
    if (has(text, /reseau|social/)) add(7, { type: "social", text: after(text, "social") || text });
    if (has(text, /signe|signature|paraphe/)) add(8, { type: "sign" });
    if (has(text, /rempli/) || (has(text, /document/) && !has(text, /signe|signature/))) add(7, { type: "fill" });
    if (has(text, /copie/)) add(7, { type: "copy", text: after(text, "copie") || raw });
    if (has(text, /contact/)) add(7, { type: "contact", name: after(text, "contact") || "contact" });
    if (has(text, /renseignement|mes info|profil/)) add(7, { type: "profile" });
    if (text.indexOf("mon prenom est ") === 0) add(10, { type: "set", field: "prenom", value: after(text, "mon prenom est ") });
    if (text.indexOf("je m appelle ") === 0) add(10, { type: "name", value: after(text, "je m appelle ") });
    if (text.indexOf("mon nom est ") === 0) add(10, { type: "set", field: "nom", value: after(text, "mon nom est ") });
    if (has(text, /date de naissance est /)) add(10, { type: "set", field: "naissance", value: after(text, "date de naissance est ") });
    if (has(text, /telephone est /)) add(10, { type: "set", field: "telephone", value: after(text, "telephone est ") });
    if (text.indexOf("mon email est ") === 0 || text.indexOf("mon courriel est ") === 0) {
      add(10, { type: "set", field: "email", value: after(text, "mon email est ") || after(text, "mon courriel est ") });
    }
    if (has(text, /adresse est /)) add(10, { type: "set", field: "adresse", value: after(text, "adresse est ") });
    if (has(text, /fichier|document/)) add(6, { type: "file", name: after(text, "fichier") || after(text, "document") || "document-voiture.txt" });
    if (has(text, /internet|navigateur|google|site|fenetre/)) {
      var address = "";
      if (text.indexOf("fenetre internet") >= 0) address = after(text, "fenetre internet");
      else if (text.indexOf("internet") >= 0) address = after(text, "internet");
      else if (text.indexOf("navigateur") >= 0) address = after(text, "navigateur");
      else if (text.indexOf("google") >= 0) address = after(text, "google");
      add(8, { type: "internet", address: address });
    }
    if (has(text, /ouvre|montre|affiche|lance/)) {
      if (has(text, /fichier|document/)) add(8, { type: "file", name: after(text, "fichier") || "document-voiture.txt" });
      else if (has(text, /tel/)) add(8, { type: "phone" });
      else add(5, { type: "internet", address: after(text, "ouvre") || after(text, "montre") || after(text, "affiche") || "" });
    }
    if (has(text, /envoie|envoi|message/) && !has(text, /whatsapp|texto|sms|fichier/)) {
      add(4, { type: "email", text: raw });
    }
    if (!found.length) {
      if (has(text, /fais|fait|veux|voudrais|peux/)) add(2, { type: "internet", address: raw });
      else add(1, { type: "copy", text: raw });
    }
    found.sort(function (a, b) { return b.rank - a.rank; });
    return found[0].cmd;
  }

  function parse(raw) {
    var text = fold(raw);
    if (!text) return { type: "empty" };
    return best(text, String(raw || "").trim());
  }

  root.Voiture = root.Voiture || {};
  root.Voiture.parse = parse;
  root.Voiture.fold = fold;
})(typeof window !== "undefined" ? window : globalThis);
