import { useState } from "react";
import { Button } from "@renderer/components/button/button";
import { generateUUID } from "@renderer/helpers";
import { levelDBService } from "@renderer/services/leveldb.service";
import type { Theme } from "@types";
import { parseThemeTree, validateCss, rebaseCss, TREE_URL, type StoreTheme } from "./nexo-theme-catalog";
import "./nexo-theme-store.scss";

const PAGE_SIZE = 24;
async function request(url: string) {
  const response = await fetch(url, { credentials: "omit", signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`Error HTTP ${response.status}${response.status === 403 || response.status === 429 ? " (límite de consultas o acceso rechazado)" : ""}.`);
  return response;
}
export function NexoThemeStore({themes, onListUpdated}: {themes: Theme[]; onListUpdated: () => void}) {
  const [catalog, setCatalog] = useState<StoreTheme[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [expanded, setExpanded] = useState(false);
  const installed = new Set(themes.map(t => t.name));
  const filtered = catalog.filter(t => `${t.name} ${t.folder}`.toLowerCase().includes(query.trim().toLowerCase()));
  const maxPage = Math.max(0, Math.ceil(filtered.length/PAGE_SIZE)-1);
  const current = Math.min(page, maxPage);
  async function load() {
    setLoading(true); setError(""); setNotice("");
    try { const result = parseThemeTree(await (await request(TREE_URL)).json()); setCatalog(result); setLoaded(true); setPage(0); }
    catch(e) { setError(e instanceof Error ? e.message : "No se pudo consultar el catálogo."); }
    finally { setLoading(false); }
  }
  async function save(name: string, code: string) {
    const theme: Theme = {id: generateUUID(), name, code, isActive: false, createdAt: new Date(), updatedAt: new Date()};
    await levelDBService.put(theme.id, theme, "themes"); onListUpdated();
    setNotice(`«${name}» añadido. Activá el tema desde su tarjeta en Mis temas.`);
  }
  async function install(item: StoreTheme) {
    setBusy(item.folder); setError(""); setNotice("");
    try { const css = validateCss(await (await request(item.css)).text()); await save(item.folder, rebaseCss(css, item.css)); }
    catch(e) { setError(e instanceof Error ? e.message : "No se pudo importar el tema."); }
    finally { setBusy(""); }
  }
  async function importFile(file: File) {
    setBusy("file"); setError(""); setNotice("");
    try { if (!/\.css$/i.test(file.name) || file.size > 2_000_000) throw new Error("Seleccioná un CSS de hasta 2 MB."); await save(file.name.replace(/\.css$/i,""), validateCss(await file.text())); }
    catch(e) { setError(e instanceof Error ? e.message : "No se pudo importar el archivo."); }
    finally { setBusy(""); }
  }
  return <section className="nexo-theme-store">
    <div className="nexo-theme-store__header"><div><h3>Temas de la comunidad de Hydra</h3><p>Catálogo público original, sin cuenta. Los temas se guardan en NEXO y se activan desde sus tarjetas.</p></div><Button theme="outline" onClick={() => {setExpanded(!expanded); if (!expanded && !loaded && !loading) void load();}}>{expanded ? "Ocultar catálogo" : "Explorar temas"}</Button></div>
    {expanded && <>
      <div className="nexo-theme-store__controls"><input aria-label="Buscar temas" placeholder="Buscar por nombre…" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/><Button theme="outline" disabled={loading || !!busy} onClick={()=>void load()}>{loading ? "Consultando…" : "Actualizar catálogo"}</Button><Button theme="outline" onClick={()=>window.open("https://themes.hydralauncher.gg/", "_blank")}>Tienda original</Button></div>
      <p>Los estilos comunitarios pueden cambiar la interfaz y cargar recursos externos. Importalos solo si confiás en el autor. La vista previa no activa el tema.</p>
      {loaded && <p>{filtered.length} de {catalog.length} temas del repositorio público</p>}
      <div className="nexo-theme-store__grid">{filtered.slice(current*PAGE_SIZE,(current+1)*PAGE_SIZE).map(item => <article key={item.folder} className="nexo-theme-store__card">
        {item.preview && <img src={item.preview} loading="lazy" referrerPolicy="no-referrer" alt={`Vista previa de ${item.name}`} onError={e=>{e.currentTarget.style.display="none";}}/>}
        <strong>{item.name}</strong><small>{item.folder}</small><Button theme="outline" disabled={!!busy || installed.has(item.folder)} onClick={()=>void install(item)}>{installed.has(item.folder)?"Añadido":busy===item.folder?"Importando…":"Añadir a mis temas"}</Button>
      </article>)}</div>
      {loaded && !filtered.length && <p>No se encontraron temas con esa búsqueda.</p>}
      {loaded && maxPage>0 && <div className="nexo-theme-store__controls"><Button theme="outline" disabled={current===0} onClick={()=>setPage(current-1)}>Anterior</Button><span>Página {current+1} de {maxPage+1}</span><Button theme="outline" disabled={current===maxPage} onClick={()=>setPage(current+1)}>Siguiente</Button></div>}
      <label className="nexo-theme-store__file">Importar CSS manualmente<input type="file" accept=".css,text/css" disabled={!!busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void importFile(f);}}/></label>
      {error && <p role="alert" className="nexo-theme-store__error">{error} También podés descargar un CSS desde la tienda original e importarlo manualmente.</p>}
      {notice && <p role="status">{notice}</p>}
    </>}
  </section>;
}
