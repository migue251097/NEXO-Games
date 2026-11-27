import type { UserAchievement } from "@types";
export interface NexoAchievementResult {
  rows: UserAchievement[];
  catalogue: "hydra" | "cache" | "steam-public" | "steam-schema" | "unavailable";
  filesFound: number;
  scanFailed: boolean;
  executableConfigured: boolean;
  steamCacheEnabled: boolean;
  gameFound: boolean;
  supported: boolean;
  detail: string;
  rdr2Progress?: { latest: Rdr2SaveProgress | null; savesFound: number; unreadable: number };
}

export interface Rdr2SaveProgress {
  slot: string;
  title: string;
  percent: number;
  savedAt: string;
  modifiedAt: number;
  automatic: boolean;
}
