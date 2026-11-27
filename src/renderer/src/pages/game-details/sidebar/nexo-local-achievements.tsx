import { useEffect, useState } from "react";
import type { GameShop } from "@types";
import type { NexoAchievementResult } from "../../../../../shared/nexo-achievement-result";
import { Button } from "@renderer/components/button/button";
import { SidebarSection } from "../sidebar-section/sidebar-section";
import { TrophyIcon, QuestionIcon, SyncIcon } from "@primer/octicons-react";
import "./nexo-local-achievements.scss";

interface Props { shop: GameShop; objectId: string; isRunning: boolean; }

export function NexoLocalAchievements({ shop, objectId, isRunning }: Props) {
  const [data, setData] = useState<NexoAchievementResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [showHidden, setShowHidden] = useState(true);
  useEffect(() => {
    let current = true;
    setLoading(true); setError("");
    window.electron.getNexoLocalAchievements(objectId, shop).then((result) => {
      if (current) setData(result);
    }).catch((err) => { if (current) setError(String(err?.message ?? err)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [shop, objectId, isRunning, refresh]);
  const rows = data?.rows ?? [];
  const unlocked = rows.filter((row) => row.unlocked).length;
  const known = data && data.catalogue !== "unavailable";
  const supported = shop === "steam" || shop === "launchbox";
  return <SidebarSection title="Logros locales · NEXO">
    <div className="nexo-achievements">
      <p className="nexo-achievements__muted">migue · Perfil local</p>
      {supported ? <>
        {loading && !data ? <p role="status">Buscando catálogo y registros…</p> : <>
          <div className="nexo-achievements__summary"><TrophyIcon size={20}/><div><strong>{unlocked}</strong> desbloqueos detectados<br/><small>{known ? `${rows.length} identificados en total` : "Total del juego sin confirmar"}</small></div></div>
          {data?.rdr2Progress && <section className="nexo-achievements__save" aria-label="Progreso de la partida RDR2">
            <strong>Progreso de la partida</strong>
            {data.rdr2Progress.latest ? <>
              <strong className="nexo-achievements__save-percent">{data.rdr2Progress.latest.percent.toLocaleString("es-UY", { minimumFractionDigits: 1 })}%</strong>
              <progress max={100} value={data.rdr2Progress.latest.percent} aria-label="Progreso general de RDR2"/>
              <span>{data.rdr2Progress.latest.title}</span>
              <small>{data.rdr2Progress.latest.automatic ? "Autoguardado" : "Guardado"} · {new Date(data.rdr2Progress.latest.modifiedAt).toLocaleString("es-UY")}</small>
              <small>{data.rdr2Progress.savesFound} partidas leídas · {data.rdr2Progress.latest.slot}</small>
              <small className="nexo-achievements__muted">Progreso general, independiente de los logros.</small>
            </> : <small>No se encontraron cabeceras compatibles. {data.rdr2Progress.unreadable} archivos no interpretados.</small>}
          </section>}
          {known && rows.length > 0 && <progress max={rows.length} value={unlocked} aria-label="Desbloqueos detectados"/>}
          {!loading && data && !rows.length && <p className="nexo-achievements__notice">No hay datos suficientes para mostrar los logros. No significa que no existan.</p>}
          {known && <small className="nexo-achievements__muted">Los logros sin evidencia local se muestran como sin confirmar.</small>}
        </>}
        <Button theme="outline" size="small" disabled={loading} onClick={() => setRefresh((n) => n + 1)}><SyncIcon size={14}/>{loading ? "Buscando…" : "Actualizar logros"}</Button>
        {error && <p className="nexo-achievements__notice" role="alert">Error de lectura: {error}</p>}
        {rows.some((row) => row.hidden && !row.unlocked) && <label className="nexo-achievements__spoilers"><input type="checkbox" checked={showHidden} onChange={(event) => setShowHidden(event.target.checked)}/> Mostrar logros ocultos (spoilers)</label>}
        {rows.length > 0 && <ul className="nexo-achievements__list">
          {(expanded ? rows : rows.slice(0, 5)).map((item) => {
            const hidden = !showHidden && item.hidden && !item.unlocked;
            const unnamed = item.displayName.toUpperCase() === item.name.toUpperCase();
            const icon = item.unlocked ? item.icon : item.icongray;
            return <li key={item.name}>
              <div className="nexo-achievements__icon">{!hidden && /^https:\/\//i.test(icon) ? <img src={icon} alt="" loading="lazy"/> : item.unlocked ? <TrophyIcon size={20}/> : <QuestionIcon size={20}/>}</div>
              <div className="nexo-achievements__row"><strong>{hidden ? "Logro oculto" : unnamed ? "Título no disponible" : item.displayName}</strong>
                {!hidden && unnamed && <small>ID: {item.name}</small>}
                {!hidden && item.description && <small>{item.description}</small>}
                <small className={item.unlocked ? "nexo-achievements__unlocked" : "nexo-achievements__muted"}>{item.unlocked ? "Desbloqueado" : "Sin confirmar"}{item.unlocked && item.unlockTime ? ` · ${new Date(item.unlockTime).toLocaleDateString("es-UY")}` : ""}</small></div>
            </li>;
          })}
        </ul>}
        {rows.length > 5 && <Button theme="outline" size="small" onClick={() => setExpanded((v) => !v)}>{expanded ? "Ver menos" : `Ver todos (${rows.length})`}</Button>}
        {data && <details className="nexo-achievements__diagnostic" open={!rows.length ? true : undefined}>
          <summary>Diagnóstico de detección</summary>
          <p>Plataforma: {shop} · ID: {objectId}</p>
          <p>Juego en biblioteca: {data.gameFound ? "Sí" : "No"}</p>
          <p>Ejecutable configurado: {data.executableConfigured ? "Sí" : "No"}</p>
          <p>Archivos compatibles: {data.filesFound}{data.scanFailed ? " (error durante búsqueda)" : ""}{shop === "launchbox" ? " (sin contar trofeos RPCS3)" : ""}</p>
          {shop === "steam" && <p>Caché de Steam: {data.steamCacheEnabled ? "Activada" : "Desactivada; habilitala en Contenido y jugabilidad si usás Steam"}</p>}
          <p>Catálogo: {data.catalogue === "cache" ? "Caché local" : data.catalogue === "hydra" ? "Hydra" : data.catalogue === "steam-schema" ? "Steam (títulos localizados)" : data.catalogue === "steam-public" ? "Steam público (identificadores)" : "No disponible"}</p>
          {data.detail && <p>{data.detail}</p>}
          {shop === "steam" && !data.filesFound && <p>Comprobá la ruta del EXE y que el juego genere registros compatibles.</p>}
        </details>}
      </> : <p className="nexo-achievements__notice">Este juego ({shop}) no tiene lector local compatible. No se puede verificar su progreso.</p>}
    </div>
  </SidebarSection>;
}
