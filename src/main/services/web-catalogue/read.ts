import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { JSDOM } from 'jsdom';
import { normalizeWebItems, publicIPv4, webCatalogueUrl, type WebCatalogueResult } from '../../../shared/web-catalogue';

const maxBytes = 2 * 1024 * 1024;
const deadlineMs = 15000;
// Use the operating system resolver (including Windows DNS Client).
// Connect only to validated IPv4 addresses to preserve the existing SSRF guard.
async function resolveSystemIPv4(hostname: string, signal: AbortSignal): Promise<string[]> {
  if (signal.aborted) throw new Error('Tiempo de espera DNS agotado.');
  let onAbort: () => void = () => {};
  try {
    const results = await Promise.race([
      lookup(hostname, { family: 4, all: true }),
      new Promise<never>((_, reject) => {
        onAbort = () => reject(new Error('Tiempo de espera DNS agotado.'));
        signal.addEventListener('abort', onAbort, { once: true });
      }),
    ]);
    return [...new Set(results.map(result => result.address))];
  } catch (error) {
    if (signal.aborted) throw new Error('Tiempo de espera DNS agotado.');
    const code = (error as NodeJS.ErrnoException).code ?? 'DNS';
    throw new Error(`No se pudo resolver ${hostname} mediante el DNS del sistema (${code}). Comprobá la conexión y la dirección.`);
  } finally {
    signal.removeEventListener('abort', onAbort);
  }
}
async function readPublicPage(input: string, signal: AbortSignal, redirects = 0): Promise<{body:string; url:string; contentType:string}> {
  const url = webCatalogueUrl(input);
  if (!url) throw new Error('Introducí una dirección HTTPS pública, sin credenciales ni puertos personalizados.');
  const target = new URL(url);
  const addresses = await resolveSystemIPv4(target.hostname, signal);
  if (!addresses.length || addresses.some(address => !publicIPv4(address))) throw new Error('Dirección de red privada o no permitida.');
  if (signal.aborted) throw new Error('Tiempo de espera agotado.');
  const response = await new Promise<{body:string; location?:string; contentType:string}>((resolve, reject) => {
    const req = request({hostname: addresses[0], servername: target.hostname, port:443, path: target.pathname + target.search, method:'GET', agent:false, signal, headers:{Host:target.host, 'User-Agent':'NEXO-Catalogue/0.2', Accept:'application/json, application/rss+xml, application/atom+xml, text/html, application/xml, text/xml', 'Accept-Encoding':'identity'}}, res => {
      const status = res.statusCode ?? 0;
      if ([301,302,303,307,308].includes(status)) { res.destroy(); if (!res.headers.location) reject(new Error('Redirección sin destino.')); else resolve({body:'',location:res.headers.location,contentType:''}); return; }
      if (status < 200 || status >= 300) { res.destroy(); reject(new Error(`HTTP ${status}. La página puede bloquear clientes automatizados.`)); return; }
      const contentType = String(res.headers['content-type'] ?? '').toLowerCase();
      if (!/json|xml|html|text\/plain/.test(contentType)) { res.destroy(); reject(new Error('Formato de respuesta no admitido.')); return; }
      const chunks: Buffer[] = []; let bytes = 0;
      res.on('data',(chunk: Buffer) => { bytes += chunk.length; if (bytes > maxBytes) { req.destroy(new Error('La respuesta supera 2 MB.')); return; } chunks.push(chunk); });
      res.on('error',reject); res.on('aborted',()=>reject(new Error('Respuesta interrumpida.')));
      res.on('end',()=>resolve({body:Buffer.concat(chunks).toString('utf8'),contentType}));
    });
    req.on('error',reject); req.end();
  });
  if (response.location) {
    if (redirects >= 3) throw new Error('Demasiadas redirecciones.');
    const next = webCatalogueUrl(response.location,url);
    if (!next) throw new Error('Redirección no permitida.');
    return readPublicPage(next,signal,redirects+1);
  }
  return {body:response.body,url,contentType:response.contentType};
}

export async function readWebCatalogue(input: string): Promise<WebCatalogueResult> {
  const signal = AbortSignal.timeout(deadlineMs);
  const {body,url,contentType} = await readPublicPage(input,signal);
  let format = 'HTML';
  let rows: {title:unknown;url:unknown;language?:unknown}[] = [];
  if (contentType.includes('json') || /^[\s\uFEFF]*[\[{]/.test(body)) {
    const data = JSON.parse(body);
    const entries = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : Array.isArray(data?.posts) ? data.posts : [];
    format = 'JSON / WordPress';
    // Only public publication metadata; do not consume executable or download URLs.
    const dom = new JSDOM('');
    try {
      const text = (value: unknown) => {
        if (typeof value !== 'string') return '';
        const template = dom.window.document.createElement('template'); template.innerHTML = value.slice(0, 4000); return template.content.textContent ?? '';
      };
      rows = entries.slice(0,500).filter((entry:unknown)=>entry && typeof entry === 'object').map((entry: any)=>({title:text(entry.title?.rendered ?? entry.title),url:entry.link ?? entry.url,language:entry.language ?? entry.lang}));
    } finally { dom.window.close(); }
  } else {
    const xml = contentType.includes('xml') || /^\s*(?:<\?xml|<rss|<feed)/i.test(body);
    const dom = new JSDOM(body,{contentType:xml?'text/xml':'text/html'});
    try {
      const document = dom.window.document;
      if (xml) {
        format = 'RSS / Atom';
        rows = Array.from(document.querySelectorAll('item, entry')).slice(0,500).map(item=>({title:item.querySelector('title')?.textContent,url:item.querySelector('link[rel="alternate"]')?.getAttribute('href') ?? item.querySelector('link')?.getAttribute('href') ?? item.querySelector('link')?.textContent,language:item.querySelector('language')?.textContent ?? item.getAttribute('xml:lang')}));
      } else {
        rows = Array.from(document.querySelectorAll('article h1 a, article h2 a, article h3 a, h2.entry-title a, h3.entry-title a, a[rel="bookmark"], main h2 a, main h3 a')).slice(0,500).map(a=>({title:a.textContent,url:a.getAttribute('href'),language:a.getAttribute('hreflang')}));
      }
    } finally {dom.window.close();}
  }
  const items = normalizeWebItems(rows,url);
  if (!items.length) throw new Error('No se encontraron publicaciones compatibles. Probá con la URL de un RSS, JSON Feed o una página de listado.');
  return {format,url,items};
}
