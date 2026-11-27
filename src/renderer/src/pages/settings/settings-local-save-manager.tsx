import { useState } from "react";
import { Button } from "@renderer/components";

export function SettingsLocalSaveManager() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  const openManager = async () => {
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      await window.electron.openLocalSaveManager();
      setMessage("Solicitud de apertura enviada. Buscá la ventana de Ludusavi.");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="settings-context-panel__group">
      <h3>Copias de seguridad locales · NEXO</h3>
      <p>
        Guardá y restaurá partidas sin cuenta ni suscripción con Ludusavi.
        Elegí la carpeta de destino y los juegos desde su ventana.
      </p>
      <p>Cerrá los juegos antes de copiar o restaurar partidas.</p>
      <div>
        <Button theme="outline" disabled={busy} onClick={() => void openManager()}>
          {busy ? "Abriendo…" : "Abrir gestor de partidas"}
        </Button>
      </div>
      {message && <p role={failed ? "alert" : "status"}>{message}</p>}
    </div>
  );
}
