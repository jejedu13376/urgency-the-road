const fs = require("node:fs");
const path = require("node:path");
const dir = __dirname;
const css = fs.readFileSync(path.join(dir, "css/voiture.css"), "utf8");
const order = ["session.js", "cache.js", "documents.js", "commands.js", "speech.js", "dialogue.js", "app.js"];
const js = order.map((name) => fs.readFileSync(path.join(dir, "js", name), "utf8")).join("\n");
let html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
html = html.replace('<link rel="stylesheet" href="css/voiture.css">', "<style>\n" + css + "\n</style>");
html = html.replace(/<script src="js\/[^"]+"><\/script>\n/g, "");
html = html.replace("</body>", "<script>\n" + js + "\n</script>\n</body>");
if (html.includes("fetch(") || html.includes("http://") || html.includes("https://")) {
  throw new Error("Le fichier final ne doit contenir ni fetch ni adresse externe.");
}
const out = path.join(dir, "Voiture-vocale.html");
fs.writeFileSync(out, html);
console.log(out);
