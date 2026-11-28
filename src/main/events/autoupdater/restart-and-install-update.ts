import { registerEvent } from "../register-event";
import { UpdateManager } from "@main/services/update-manager";

export const restartAndInstallUpdate = () => UpdateManager.installDownloadedUpdate();

const restartAndInstallUpdateEvent = async (
  _event: Electron.IpcMainInvokeEvent
) => restartAndInstallUpdate();

registerEvent("restartAndInstallUpdate", restartAndInstallUpdateEvent);
