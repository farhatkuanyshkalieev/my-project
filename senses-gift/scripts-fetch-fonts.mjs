// One-off: download the Google font files we use into public/fonts (render browser has no direct internet).
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const want = [
  ["Montserrat", "normal", ["200", "300", "400", "500", "600"]],
  ["GreatVibes", "normal", ["400"]],
  ["Onest", "normal", ["400", "500", "700", "800"]],
];
const out = [];
for (const [mod, style, weights] of want) {
  const { getInfo } = await import(`@remotion/google-fonts/${mod}`);
  const info = getInfo();
  for (const w of weights) for (const sub of ["latin", "cyrillic"]) {
    const url = info.fonts[style][w][sub];
    const file = `${mod}-${style}-${w}-${sub}.woff2`;
    execFileSync("curl", ["-sSfL", "-o", `public/fonts/${file}`, url]);
    out.push({ family: info.fontFamily, style, weight: w, file, range: info.unicodeRanges[sub] });
  }
}
// Client-supplied headline font (Cormorant SC TTFs in public/fonts, full Cyrillic).
for (const [w, n] of [["300", "Light"], ["400", "Regular"], ["500", "Medium"], ["600", "SemiBold"], ["700", "Bold"]]) {
  out.push({ family: "Cormorant SC", style: "normal", weight: w, file: `CormorantSC-${n}.ttf`, range: "U+0000-FFFF" });
}
fs.writeFileSync("src/fontManifest.json", JSON.stringify(out, null, 1));
console.log(out.length, "files");
