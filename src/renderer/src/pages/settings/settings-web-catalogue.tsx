import { useState } from 'react';
import { Button, TextField, Badge } from '@renderer/components';
import { GlobeIcon, SyncIcon, TrashIcon } from '@primer/octicons-react';
import type { WebCatalogueResult } from '../../../../shared/web-catalogue';
import './settings-web-catalogue.scss';

type Source = WebCatalogueResult & { name: string; updated: string; input: string };
const key = 'nexo.web-catalogue.v1';
function restore(): Source[] {
  try { const data = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(data) ? data.filter(s=>s && typeof s.input==='string' && Array.isArray(s.items)) : []; } catch { return []; }
}
export function SettingsWebCatalogue() {
  const [sources,setSources] = useState<Source[]>(restore);
  const [url,setUrl] = useState('');
  const [name,setName] = useState('');
  const [query,setQuery] = useState('');
  const [lang,setLang] = useState(false);
  const [selected,setSelected] = useState('');
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState('');
  const [error,setError] = useState(false);
  function save(next: Source[]) { setSources(next); try { localStorage.setItem(key,JSON.stringify(next)); } catch { setError(true); setStatus('No se pudo guardar el catálogo en disco.'); } }
  async function sync(input: string, label: string) {
    if (busy) return;
    setBusy(true); setError(false); setStatus('Consultando la fuente…');
    try {
      const data = await window.electron.readWebCatalogue(input.trim());
      const source = {...data,name:label.trim() || new URL(data.url).hostname,updated:new Date().toISOString(),input:input.trim()};
      const next = [...sources.filter(s=>s.input!==source.input),source];
      setStatus(`${source.items.length} publicaciones · ${source.format}`);
      save(next); setSelected(source.input); setUrl(''); setName('');
    } catch(e) { setError(true); setStatus(e instanceof Error ? e.message : String(e)); }
    finally {setBusy(false);}
  }
  const items = sources.filter(s=>!selected || s.input===selected).flatMap(s=>s.items.map(item=>({...item,source:s.name}))).filter(item=>(!lang || item.language!=='Sin confirmar') && `${item.title} ${item.source}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <section className="nexo-web-catalogue">
    <div className="nexo-web-catalogue__heading"><GlobeIcon size={24}/><h2>Catálogo web · NEXO</h2><Badge>Local</Badge></div>
    <p>Importá publicaciones de páginas públicas, RSS o JSON Feed. Las fuentes originales de Hydra siguen disponibles arriba. Esta sección solo consulta metadatos; no extrae enlaces de descarga ni ejecuta contenido web.</p>
    <form className="nexo-web-catalogue__form" onSubmit={e=>{e.preventDefault();void sync(url,name);}}>
      <TextField label="Nombre (opcional)" value={name} onChange={e=>setName(e.target.value)} maxLength={80}/>
      <TextField label="URL pública HTTPS" placeholder="https://sitio.example/feed/" value={url} onChange={e=>setUrl(e.target.value)} required maxLength={2048}/>
      <Button type="submit" disabled={busy || !url.trim() || sources.length>=20}><SyncIcon/>{busy?'Consultando…':'Importar fuente'}</Button>
    </form>
    {status && <p role="status" className={error?'nexo-web-catalogue__error':''}>{status}</p>}
    <div className="nexo-web-catalogue__sources">{sources.map(s=><div className="nexo-web-catalogue__source" key={s.input}>
      <div><strong>{s.name}</strong><small>{s.format} · {s.items.length} publicaciones · {new Date(s.updated).toLocaleString()}</small></div>
      <Button size="small" theme="outline" disabled={busy} onClick={()=>void sync(s.input,s.name)}><SyncIcon/>Actualizar</Button>
      <Button size="small" theme="danger" disabled={busy} aria-label={`Eliminar ${s.name}`} onClick={()=>{save(sources.filter(x=>x.input!==s.input));if(selected===s.input)setSelected('');}}><TrashIcon/></Button>
    </div>)}</div>
    <div className="nexo-web-catalogue__filters">
      <TextField label="Buscar publicaciones" value={query} onChange={e=>setQuery(e.target.value)}/>
      <label>Fuente <select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Todas</option>{sources.map(s=><option key={s.input} value={s.input}>{s.name}</option>)}</select></label>
      <label><input type="checkbox" checked={lang} onChange={e=>setLang(e.target.checked)}/> Solo menciones de español</label>
    </div>
    <small>{items.length} resultados. El idioma de una publicación no confirma el idioma del juego.</small>
    <div className="nexo-web-catalogue__results">{items.map((item,i)=><div className="nexo-web-catalogue__result" key={`${item.url}-${i}`}><div><strong>{item.title}</strong><small>{item.source} · {item.language}</small></div><Button size="small" theme="outline" onClick={()=>void window.electron.openExternal(item.url)}>Ver publicación</Button></div>)}</div>
    {!items.length && <p>No hay resultados. Agregá una fuente o modificá los filtros.</p>}
  </section>;
}
