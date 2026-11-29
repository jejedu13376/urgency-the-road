require("./js/commands.js");
const assert = require("node:assert/strict");
const parseCmd = globalThis.Voiture.parse;

assert.equal(parseCmd("ouvre une fenêtre internet").type, "internet");
assert.equal(parseCmd("ouvre une fenêtre internet").address, "");
assert.equal(parseCmd("ouvre le fichier profil").type, "file");
assert.equal(parseCmd("signe le document").type, "sign");
assert.equal(parseCmd("enregistre ma signature").type, "sign");
assert.equal(parseCmd("envoie un message à Paul").type, "email");
assert.equal(parseCmd("montre moi le téléphone").type, "phone");
assert.equal(parseCmd("envoie un email à la maison").type, "email");
assert.equal(parseCmd("envoie le fichier contrat").type, "send-file");
assert.equal(parseCmd("mode économie d'énergie").type, "eco");
assert.equal(parseCmd("mon prénom est Lorenzo").field, "prenom");
assert.equal(parseCmd("je m'appelle Lorenzo Martin").type, "name");
assert.equal(parseCmd("bonjour robot").type, "copy");
console.log("commands ok");
