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

  function parse(raw) {
    var text = fold(raw);
    if (!text) return { type: "empty" };
    if (text.indexOf("economie") >= 0 || text.indexOf("mode eco") >= 0) return { type: "eco" };
    if (text.indexOf("mode normal") >= 0 || text === "reprends") return { type: "normal" };
    if (text.indexOf("optimis") >= 0) return { type: "optim" };
    if (text.indexOf("prompt") >= 0) return { type: "prompt" };
    if (text.indexOf("appelle") === 0) return { type: "call", who: after(text, "appelle") };
    if (text.indexOf("telephone") >= 0) return { type: "phone" };
    if (text.indexOf("whatsapp") >= 0) return { type: "whatsapp", text: after(text, "whatsapp") || "message" };
    if (text.indexOf("texto") >= 0 || text.indexOf("sms") >= 0) {
      return { type: "sms", text: after(text, "texto") || after(text, "sms") || "message" };
    }
    if (text.indexOf("fichier") >= 0 && (text.indexOf("envoie") >= 0 || text.indexOf("envoi") >= 0)) {
      return { type: "send-file", name: after(text, "fichier") || "document-voiture.txt" };
    }
    if (text.indexOf("email") >= 0 || text.indexOf("courriel") >= 0) {
      return { type: "email", text: after(text, "email") || after(text, "courriel") || "message" };
    }
    if (text.indexOf("reseau") >= 0 || text.indexOf("social") >= 0) {
      return { type: "social", text: after(text, "social") || text };
    }
    if (text.indexOf("fichier") >= 0) return { type: "file", name: after(text, "fichier") };
    if (text.indexOf("internet") >= 0 || text.indexOf("navigateur") >= 0 || text.indexOf("fenetre") >= 0) {
      var address = "";
      if (text.indexOf("fenetre internet") >= 0) address = after(text, "fenetre internet");
      else if (text.indexOf("internet") >= 0) address = after(text, "internet");
      else if (text.indexOf("navigateur") >= 0) address = after(text, "navigateur");
      return { type: "internet", address: address };
    }
    if (text.indexOf("signature") >= 0) return { type: "signature" };
    if (text.indexOf("signe") >= 0) return { type: "sign" };
    if (text.indexOf("rempli") >= 0 || text.indexOf("document") >= 0) return { type: "fill" };
    if (text.indexOf("copie") >= 0) return { type: "copy", text: after(text, "copie") || text };
    if (text.indexOf("contact") >= 0) return { type: "contact", name: after(text, "contact") };
    if (text.indexOf("renseignement") >= 0 || text.indexOf("information") >= 0 || text === "profil") return { type: "profile" };
    if (text.indexOf("mon prenom est ") === 0) return { type: "set", field: "prenom", value: after(text, "mon prenom est ") };
    if (text.indexOf("je m appelle ") === 0) return { type: "name", value: after(text, "je m appelle ") };
    if (text.indexOf("mon nom est ") === 0) return { type: "set", field: "nom", value: after(text, "mon nom est ") };
    if (text.indexOf("date de naissance est ") >= 0) return { type: "set", field: "naissance", value: after(text, "date de naissance est ") };
    if (text.indexOf("telephone est ") >= 0) return { type: "set", field: "telephone", value: after(text, "telephone est ") };
    if (text.indexOf("mon email est ") === 0 || text.indexOf("mon courriel est ") === 0) {
      return { type: "set", field: "email", value: after(text, "mon email est ") || after(text, "mon courriel est ") };
    }
    if (text.indexOf("adresse est ") >= 0) return { type: "set", field: "adresse", value: after(text, "adresse est ") };
    return { type: "show", text: String(raw || "").trim() };
  }

  root.Voiture = root.Voiture || {};
  root.Voiture.parse = parse;
  root.Voiture.fold = fold;
})(typeof window !== "undefined" ? window : globalThis);
