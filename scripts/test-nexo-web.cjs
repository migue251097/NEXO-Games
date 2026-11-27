const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const source = fs.readFileSync(path.join(__dirname,'../src/shared/web-catalogue.ts'),'utf8');
const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
assert.equal(js.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
const compiled = {exports:{}};
new Function('exports','module',js.outputText)(compiled.exports,compiled);
const {webCatalogueUrl, publicIPv4, languageHint, normalizeWebItems} = compiled.exports;
const checks = [
 ['URLs HTTPS',()=>assert.equal(webCatalogueUrl('https://example.org/games#x'),'https://example.org/games')],
 ['Rutas relativas',()=>assert.equal(webCatalogueUrl('/game','https://example.org/feed'),'https://example.org/game')],
 ['Esquemas y credenciales',()=>{for(const u of ['http://example.org','file:///a','javascript:alert(1)','https://user:pass@example.org','https://example.org:444/','https://127.0.0.1/','https://[::1]/']) assert.equal(webCatalogueUrl(u),null);}],
 ['Redes no públicas',()=>{for(const ip of ['127.0.0.1','192.168.1.1','10.1.1.1','172.16.0.1','169.254.0.1','100.64.0.1','224.0.0.1','198.18.0.1','203.0.113.1','999.9.1.1']) assert.equal(publicIPv4(ip),false,ip);assert.equal(publicIPv4('1.1.1.1'),true);}],
 ['Idioma',()=>{assert.equal(languageHint('es-419'),'Latino (mención)');assert.equal(languageHint('castellano'),'Castellano (mención)');assert.equal(languageHint('MULTI'),'Sin confirmar');assert.equal(languageHint('es'),'Español (mención)');}],
 ['Normalización y deduplicación',()=>assert.deepEqual(normalizeWebItems([{title:' Juego A ',url:'/game',language:'es-419'},{title:'duplicado',url:'/game#1'},{title:'otro origen',url:'https://other.org/'},{title:'inválido',url:'file:///game'}],'https://example.org/feed'),[{title:'Juego A',url:'https://example.org/game',language:'Latino (mención)'}])],
 ['Límite de resultados',()=>assert.equal(normalizeWebItems(Array.from({length:300},(_,i)=>({title:`Game ${i}`,url:`/game-${i}`})),'https://example.org').length,150)],
];
for(const [name,run] of checks){run(); console.log(`OK: ${name}`);} console.log(`${checks.length} comprobaciones aprobadas.`);
