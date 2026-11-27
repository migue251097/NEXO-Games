export const TREE_URL = "https://api.github.com/repos/hydralauncher/hydra-themes/git/trees/main?recursive=1";
const RAW = "https://raw.githubusercontent.com/hydralauncher/hydra-themes/";
export interface StoreTheme { name: string; folder: string; css: string; preview?: string; }
interface TreeItem { path: string; type: string; }
export function parseThemeTree(data: unknown): StoreTheme[] {
  const tree = data as { sha?: string; truncated?: boolean; tree?: TreeItem[] };
  if (!tree || !Array.isArray(tree.tree) || !/^[a-f0-9]{40}$/i.test(tree.sha || "")) throw new Error("GitHub devolvió un catálogo incompatible.");
  if (tree.truncated) throw new Error("GitHub devolvió un catálogo incompleto. Usá la tienda web o importá un CSS.");
  const paths = tree.tree.filter(i => i.type === "blob" && typeof i.path === "string").map(i => i.path);
  const previews = new Map<string, string>();
  for (const path of paths) {
    const m = /^themes\/([^/]+)\/screenshot\.(png|webp|jpe?g|avif)$/i.exec(path);
    if (m && !previews.has(m[1])) previews.set(m[1], path);
  }
  const raw = (path: string) => RAW + tree.sha + "/" + path.split("/").map(encodeURIComponent).join("/");
  return paths.flatMap(path => {
    const m = /^themes\/([^/]+)\/theme\.css$/i.exec(path);
    if (!m || m[1] === "." || m[1] === "..") return [];
    const folder = m[1];
    const preview = previews.get(folder);
    return [{name: folder.replace(/-[a-z0-9_]{8}$/i, "").trim() || folder, folder, css: raw(path), preview: preview ? raw(preview) : undefined}];
  }).sort((a,b) => a.name.localeCompare(b.name, "es"));
}
export function validateCss(css: string): string {
  if (!css.trim() || css.length > 2_000_000 || /^\s*(?:<!doctype|<html|<\?xml)/i.test(css)) throw new Error("El archivo CSS está vacío, es demasiado grande o no es válido.");
  return css;
}
// Imported styles are stored as editable CSS; preserve common relative asset paths.
export function rebaseCss(css: string, source: string): string {
  const absolute = (value: string) => {
    const v = value.trim();
    if (!v || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(v)) return value;
    try { return new URL(v, source).href; } catch { return value; }
  };
  return css.replace(/url\(\s*(?:"([^"\n]*)"|'([^'\n]*)'|([^)'"\n]*))\s*\)/gi, (all, a, b, c) => {
    const value = a ?? b ?? c ?? "";
    const resolved = absolute(value);
    return resolved === value ? all : `url("${resolved.replace(/"/g, "%22")}")`;
  }).replace(/(@import\s+)(["'])([^"'\n]+)\2/gi, (all, prefix, quote, value) => {
    const resolved = absolute(value);
    return resolved === value ? all : `${prefix}${quote}${resolved}${quote}`;
  });
}
