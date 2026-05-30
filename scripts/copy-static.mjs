import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("dist/assets", { recursive: true });
for (const file of ["index.html", "styles.css"]) copyFileSync(`public/${file}`, `dist/${file}`);
copyFileSync("public/assets/app.js", "dist/assets/app.js");
console.log("Built Patina static app into dist/.");
