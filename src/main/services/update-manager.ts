import updater, { UpdateInfo } from "electron-updater";
import { logger, WindowManager } from "@main/services";
import { AppUpdaterEvent } from "@types";
import { app } from "electron";

const { autoUpdater } = updater;

export class UpdateManager {
  private static initialized = false;
  private static checking = false;
  private static available: UpdateInfo | null = null;
  private static downloaded = false;

  private static supported() {
    return app.isPackaged && process.platform === "win32" &&
      process.env.PORTABLE_EXECUTABLE_FILE == null;
  }

  private static sendEvent(event: AppUpdaterEvent) {
    const contents = WindowManager.mainWindow?.webContents;
    if (contents && !contents.isDestroyed()) contents.send("autoUpdaterEvent", event);
  }

  private static initialize() {
    if (this.initialized) return;
    autoUpdater.setFeedURL({ provider: "github", owner: "migue251097", repo: "NEXO-Games", private: false });
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = false;
    autoUpdater.allowPrerelease = false;
    autoUpdater.allowDowngrade = false;
    autoUpdater.on("error", (error) => logger.error("NEXO update error", error));
    autoUpdater.on("update-available", (info: UpdateInfo) => {
      this.available = info;
      this.downloaded = false;
      this.sendEvent({ type: "update-available", info });
    });
    autoUpdater.on("update-downloaded", () => {
      this.downloaded = true;
      this.sendEvent({ type: "update-downloaded" });
      logger.info("NEXO update ready for user confirmation");
    });
    this.initialized = true;
  }

  public static async checkForUpdates() {
    if (!this.supported()) return false;
    try {
      this.initialize();
      if (this.available) this.sendEvent({ type: "update-available", info: this.available });
      if (this.downloaded) this.sendEvent({ type: "update-downloaded" });
      if (!this.checking && !this.downloaded) {
        this.checking = true;
        void (async () => {
          try {
            const result = await autoUpdater.checkForUpdates();
            await result?.downloadPromise;
          } catch (error) {
            logger.error("NEXO could not check or download updates", error);
          } finally {
            this.checking = false;
          }
        })();
      }
      return true;
    } catch (error) {
      logger.error("NEXO update initialization failed", error);
      return false;
    }
  }

  public static installDownloadedUpdate() {
    if (!this.supported() || !this.downloaded) return;
    // Let the application's normal before-quit cleanup finish before installing.
    autoUpdater.autoInstallOnAppQuit = true;
    app.quit();
  }
}
