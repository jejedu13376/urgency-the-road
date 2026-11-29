(function (root) {
  function lines(profil) {
    var p = profil || {};
    return [
      "Nom : " + ((p.prenom || "") + " " + (p.nom || "")).trim(),
      "Naissance : " + (p.naissance || "—"),
      "Téléphone : " + (p.telephone || "—"),
      "Email : " + (p.email || "—"),
      "Adresse : " + (p.adresse || "—")
    ];
  }

  function compose(profil, signature, signed) {
    return {
      title: "Document voiture",
      lines: lines(profil),
      signature: signed ? signature || "" : "",
      missing: signed && !signature
    };
  }

  function fileBody(profil) {
    return lines(profil).join("\n");
  }

  root.Voiture = root.Voiture || {};
  root.Voiture.documents = { compose: compose, fileBody: fileBody };
})(typeof window !== "undefined" ? window : globalThis);
