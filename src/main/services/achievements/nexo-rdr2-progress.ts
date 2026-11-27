import { open, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { Rdr2SaveProgress } from "../../../shared/nexo-achievement-result";

// Read only the observed plain-text PC save header. Never infer achievements.
export function parseRdr2Header(bytes: Buffer, slot: string, modifiedAt: number): Rdr2SaveProgress | null {
  if (!/^SRDR\d{5}$/i.test(slot) || bytes.length < 8 || bytes.readUInt32BE(0) !== 4) return null;
  const end = Math.min(bytes.length - (bytes.length % 2), 512);
  let textEnd = 4;
  while (textEnd + 1 < end && bytes.readUInt16LE(textEnd) !== 0) textEnd += 2;
  const text = bytes.subarray(4, textEnd).toString("utf16le").trim();
  const match = /^(.+?)\s+\((\d{1,3}(?:[.,]\d+)?)%\)\s*-\s*(.+)$/.exec(text);
  if (!match) return null;
  const percent = Number(match[2].replace(",", "."));
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) return null;
  const automatic = /^\((?:Autoguardado|Autosave|Guardado autom[aá]tico)\)\s*/i.test(match[1]);
  const title = match[1].replace(/^\((?:Autoguardado|Autosave|Guardado autom[aá]tico)\)\s*/i, "").trim();
  if (!title || /[\u0000-\u001f\u007f]/.test(title + match[3])) return null;
  return { slot, title, percent, savedAt: match[3], modifiedAt, automatic };
}

export async function readRdr2Progress(roots: string[]) {
  const saves: Rdr2SaveProgress[] = [];
  let unreadable = 0;
  // Only the save roots and their immediate profile folders, no recursive disk scan.
  for (const root of new Set(roots)) {
    const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
    const folders = [root, ...entries.filter(e => e.isDirectory() && /^[a-f0-9]{8,32}$/i.test(e.name)).slice(0, 64).map(e => join(root, e.name))];
    for (const folder of folders) {
      const files = await readdir(folder, { withFileTypes: true }).catch(() => []);
      for (const entry of files.filter(e => e.isFile() && /^SRDR\d{5}$/i.test(e.name)).slice(0, 100)) {
        try {
          const handle = await open(join(folder, entry.name), "r");
          try {
            const stat = await handle.stat();
            const bytes = Buffer.alloc(512);
            const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
            const save = parseRdr2Header(bytes.subarray(0, bytesRead), entry.name, stat.mtimeMs);
            if (save) saves.push(save); else unreadable++;
          } finally { await handle.close(); }
        } catch { unreadable++; }
      }
    }
  }
  saves.sort((a,b) => b.modifiedAt - a.modifiedAt);
  return { latest: saves[0] ?? null, savesFound: saves.length, unreadable };
}
