import { app, shell } from "electron";
import path from "node:path";
import { access } from "node:fs/promises";
import { registerEvent } from "../register-event";

// Use the already-installed Ludusavi GUI, not Hydra's cloud API.
// No arguments: Ludusavi uses its standalone configuration and opens its GUI.
registerEvent("openLocalSaveManager", async (): Promise<void> => {
  const binary = path.join(
    app.isPackaged ? process.resourcesPath : app.getAppPath(),
    "ludusavi",
    process.platform === "win32" ? "ludusavi.exe" : "ludusavi"
  );
  try {
    await access(binary);
  } catch {
    throw new Error("No se encontró Ludusavi. Comprobá la carpeta ludusavi del launcher.");
  }
  const error = await shell.openPath(binary);
  if (error) throw new Error(`No se pudo abrir Ludusavi: ${error}`);
});
