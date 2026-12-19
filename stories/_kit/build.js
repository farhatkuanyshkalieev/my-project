// Рендер сторис 1080x1920: node build.js <папка_серии>
// В папке серии: stories.json (тексты) и bg/<id>.png (фоны со статуями)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const K=__dirname,F=K+"/node_modules/@fontsource",DIR=path.resolve(process.argv[2]);
const ff=(n,p,w)=>["latin","cyrillic"].map(s=>`@font-face{font-family:'${n}';src:url('file://${F}/${p}-${s}-${w}-normal.woff2');font-weight:${w};}`).join("");
const FONTS=ff("Roman","cormorant-sc/files/cormorant-sc",700)+ff("Accent","playfair-display/files/playfair-display",900)+ff("Script","great-vibes/files/great-vibes",400)+ff("Osw","oswald/files/oswald",600);
const TPL=fs.readFileSync(K+"/story.html","utf8");
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
const tmp=fs.mkdtempSync(require('os').tmpdir()+"/story-");
for(const st of JSON.parse(fs.readFileSync(DIR+"/stories.json","utf8"))){
 const html=TPL.replace("/*FONTS*/",FONTS).replace("__DATA__",JSON.stringify(st)).replaceAll("__K__",K).replaceAll("__BG__",DIR+"/bg");
 const p=`${tmp}/${st.id}.html`;fs.writeFileSync(p,html);
 await pg.goto("file://"+p);await pg.evaluate(async()=>{await document.fonts.ready;window.fit();});await pg.waitForTimeout(500);
 await pg.screenshot({path:`${DIR}/${st.id}.png`});console.log("rendered",st.id);}
await b.close();})();
