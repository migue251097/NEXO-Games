import { registerEvent } from '../register-event';
import { readWebCatalogue } from '@main/services/web-catalogue/read';
let active = false;
registerEvent('readWebCatalogue', async (_event, url: unknown) => {
  if (active) throw new Error('Ya hay una consulta en curso.');
  if (typeof url !== 'string') throw new Error('URL inválida.');
  active = true;
  try { return await readWebCatalogue(url); } finally { active = false; }
});
