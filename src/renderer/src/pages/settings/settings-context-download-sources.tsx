import { SettingsWebCatalogue } from "./settings-web-catalogue";
import { SettingsDownloadSources } from "./settings-download-sources";

export function SettingsContextDownloadSources() {
  return (
    <div className="settings-context-panel">
      <SettingsDownloadSources />
      <SettingsWebCatalogue />
    </div>
  );
}
