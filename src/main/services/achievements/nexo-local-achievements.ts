import type { SteamAchievement, UnlockedAchievement, UserAchievement } from "@types";

// Local unlocks are read-only evidence; catalogue entries never imply an unlock.
export function buildLocalAchievementList(
  definitions: SteamAchievement[], unlocks: UnlockedAchievement[]
): UserAchievement[] {
  const byName = new Map<string, UnlockedAchievement>();
  for (const item of unlocks) {
    if (typeof item.name !== "string" || !item.name.trim()) continue;
    const key = item.name.trim().toUpperCase();
    const old = byName.get(key);
    const time = Number.isFinite(item.unlockTime) && item.unlockTime > 0 ? item.unlockTime : 0;
    if (!old || (time > 0 && (!old.unlockTime || time < old.unlockTime))) {
      byName.set(key, { ...item, unlockTime: time });
    }
  }
  const rows = new Map<string, UserAchievement>();
  for (const item of definitions) {
    if (!item || typeof item.name !== "string" || !item.name.trim()) continue;
    const key = item.name.trim().toUpperCase();
    const unlock = byName.get(key);
    rows.set(key, { ...item, displayName: item.displayName || item.name,
      icon: item.icon || "", icongray: item.icongray || item.icon || "",
      hidden: Boolean(item.hidden), unlocked: Boolean(unlock),
      unlockTime: unlock?.unlockTime || null });
  }
  for (const [key, unlock] of byName) {
    if (rows.has(key)) continue;
    rows.set(key, { name: unlock.name, displayName: unlock.name,
      icon: "", icongray: "", hidden: false, unlocked: true,
      unlockTime: unlock.unlockTime || null });
  }
  return [...rows.values()].sort((a,b) => Number(b.unlocked) - Number(a.unlocked)
    || (b.unlockTime ?? 0) - (a.unlockTime ?? 0)
    || a.displayName.localeCompare(b.displayName));
}
