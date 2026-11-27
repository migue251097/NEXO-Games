export type WebCatalogueItem = { title: string; url: string; language: string };
export type WebCatalogueResult = { format: string; url: string; items: WebCatalogueItem[] };

export function webCatalogueUrl(value: unknown, base?: string): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value, base);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !url.hostname.includes('.') || /^\d+(\.\d+){3}$/.test(url.hostname)) return null;
    url.hash = '';
    return url.href;
  } catch { return null; }
}

export function publicIPv4(value: string): boolean {
  const parts = value.split('.');
  if (parts.length !== 4 || parts.some(p => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return false;
  const [a,b,c] = parts.map(Number);
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && [0,168].includes(b)) || (a === 192 && b === 88 && c === 99) || (a === 198 && [18,19].includes(b)) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113));
}

export function languageHint(text: string): string {
  if (/\b(?:es[-_]419|es[-_]mx|latam|latinoam[eé]ricano|espa[nñ]ol latino)\b/i.test(text)) return 'Latino (mención)';
  if (/\b(?:es[-_]es|castellano|espa[nñ]ol de espa[nñ]a)\b/i.test(text)) return 'Castellano (mención)';
  if (/^es(?:\s|$)/i.test(text) || /\b(?:espa[nñ]ol|spanish)\b/i.test(text)) return 'Español (mención)';
  return 'Sin confirmar';
}

export function normalizeWebItems(rows: {title: unknown; url: unknown; language?: unknown}[], base: string): WebCatalogueItem[] {
  const result: WebCatalogueItem[] = [];
  const seen = new Set<string>();
  for (const row of rows.slice(0, 500)) {
    const url = webCatalogueUrl(row.url, base);
    const title = typeof row.title === 'string' ? row.title.replace(/\s+/g,' ').trim().slice(0,250) : '';
    if (!url || !title || seen.has(url) || new URL(url).origin !== new URL(base).origin) continue;
    seen.add(url);
    result.push({title, url, language: languageHint(`${typeof row.language === 'string' ? row.language : ''} ${title}`)});
    if (result.length >= 150) break;
  }
  return result;
}
