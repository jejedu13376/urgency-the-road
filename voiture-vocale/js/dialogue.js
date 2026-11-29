(function (root) {
  var NAME = "Sillage";
  var PROMPT = "Tu es Sillage, la voix de la voiture. Tu tutoies Lorenzo. Phrases courtes, calmes, directes. Tu fais l'action au lieu de poser une question. Le micro reste ouvert. Tu n'es pas un assistant de bureau.";

  function reply(raw, fold, state) {
    var text = fold(raw);
    var prenom = state && state.profil && state.profil.prenom;
    state.turns = state.turns || [];
    function keep(line) {
      state.turns.unshift({ q: String(raw || "").trim(), a: line });
      state.turns = state.turns.slice(0, 6);
      return line;
    }
    if (/bonjour|salut|coucou|hello/.test(text)) {
      return keep(prenom ? "Bonjour " + prenom + ". Je suis Sillage. Le micro reste ouvert." : "Bonjour. Je suis Sillage. Le micro reste ouvert.");
    }
    if (/merci/.test(text)) return keep("Avec plaisir. Je reste là.");
    if (/comment tu t appelles|qui es tu|ton nom|t appelle/.test(text)) {
      return keep("Je m'appelle Sillage. Je suis la voix de cette voiture.");
    }
    if (/ca va|comment vas/.test(text)) return keep(prenom ? "Oui " + prenom + ". Je t'écoute." : "Oui. Je t'écoute.");
    if (/au revoir|bonne nuit|a plus/.test(text)) return keep("Je reste allumé. Le micro ne se ferme pas.");
    if (/pourquoi|comment|quand|ou est|qu est ce|c est quoi|\?/.test(text)) {
      return keep("Je réponds ici, sans serveur. Dis-moi l'action : un message, un fichier, ou une signature.");
    }
    if (state.turns[0] && /encore|repete/.test(text)) return keep(state.turns[0].a);
    var heard = String(raw || "").trim();
    return keep(heard ? "Je t'entends. " + heard : "Je t'écoute.");
  }

  root.Voiture = root.Voiture || {};
  root.Voiture.dialogue = { NAME: NAME, PROMPT: PROMPT, reply: reply };
})(typeof window !== "undefined" ? window : globalThis);
