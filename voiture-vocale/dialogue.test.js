require("./js/commands.js");
require("./js/dialogue.js");
const assert = require("node:assert/strict");
const V = globalThis.Voiture;
const state = { profil: { prenom: "Lorenzo" }, turns: [] };

const hello = V.dialogue.reply("bonjour", V.fold, state);
assert.equal(hello.indexOf("Sillage") >= 0, true);
assert.equal(hello.indexOf("Lorenzo") >= 0, true);

const who = V.dialogue.reply("comment tu t'appelles", V.fold, state);
assert.equal(who.indexOf("Sillage") >= 0, true);

const open = V.dialogue.reply("pourquoi la voiture", V.fold, state);
assert.equal(open.indexOf("sans serveur") >= 0, true);
assert.equal(V.dialogue.PROMPT.indexOf("Sillage") >= 0, true);
console.log("dialogue ok");
