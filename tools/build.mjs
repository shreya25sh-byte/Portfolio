// Minifies the hand-written sources into the files the pages actually load.
// Edit style.css / main.js / jenga3d.js, then run:  npm run build   (needs `npm install` once)
// Outputs: assets/css/style.min.css · assets/js/main.min.js · assets/js/jenga3d.min.js
import { readFileSync, writeFileSync } from "node:fs";
import { transform as cssTransform } from "lightningcss";
import { transformSync } from "esbuild";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(root + p, "utf8");
const write = (p, s) => { writeFileSync(root + p, s); console.log(p.padEnd(28), (Buffer.byteLength(s) / 1024).toFixed(0), "KB"); };

// CSS: whitespace, comments and redundant syntax only; browser targets kept broad so nothing is rewritten in a way older Safari can't read
const css = cssTransform({ filename: "style.css", code: Buffer.from(read("assets/css/style.css")), minify: true,
  targets: { safari: 15 << 16, chrome: 100 << 16, firefox: 100 << 16 } });
write("assets/css/style.min.css", css.code.toString());

// JS: a plain script and an ES module; names inside functions shortened, behaviour unchanged
write("assets/js/main.min.js", transformSync(read("assets/js/main.js"), { minify: true, target: "es2020", legalComments: "none" }).code);
write("assets/js/jenga3d.min.js", transformSync(read("assets/js/jenga3d.js"), { minify: true, format: "esm", target: "es2020", legalComments: "none" }).code);
