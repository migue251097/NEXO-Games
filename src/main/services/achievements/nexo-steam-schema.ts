import type { SteamAchievement } from "@types";

const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";

export function steamAchievementDefinitions(data: unknown, appId: string): SteamAchievement[] {
  if (!/^\d{1,10}$/.test(appId)) return [];
  const root = data as { response?: { achievements?: unknown } } | null;
  const items = root?.response?.achievements;
  if (!Array.isArray(items)) return [];
  const result = new Map<string, SteamAchievement>();
  const iconUrl = (raw: unknown) => {
    const name = text(raw);
    return /^[a-f0-9]{40}\.(jpg|jpeg|png|webp)$/i.test(name)
      ? `https://shared.fastly.steamstatic.com/community_assets/images/apps/${appId}/${name}` : "";
  };
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const name = text(item.internal_name);
    const displayName = text(item.localized_name);
    if (!name || !displayName || name.toUpperCase() === displayName.toUpperCase()) continue;
    const icon = iconUrl(item.icon);
    result.set(name.toUpperCase(), { name, displayName, description: text(item.localized_desc), icon,
      icongray: iconUrl(item.icon_gray) || icon, hidden: item.hidden === true || item.hidden === 1 || item.hidden === "1" });
  }
  return [...result.values()];
}

export function mergeSteamAchievementDefinitions(base: SteamAchievement[], extra: SteamAchievement[]): SteamAchievement[] {
  const merged = new Map(base.map(row => [row.name.toUpperCase(), row]));
  for (const row of extra) {
    const previous = merged.get(row.name.toUpperCase());
    merged.set(row.name.toUpperCase(), { ...previous, ...row, description: row.description || previous?.description,
      icon: row.icon || previous?.icon || "", icongray: row.icongray || previous?.icongray || row.icon || "" });
  }
  return [...merged.values()];
}
