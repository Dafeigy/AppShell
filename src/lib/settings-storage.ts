
export type AppSettings = {
  schemaVersion: 1
  darkMode: boolean
  font: "Geist" | "系统默认" | "Arial"
  fontSize: number
  accent: string
  windowOpacity: number
  modelProvider: "OpenAI 兼容" | "OpenAI" | "自定义服务"
  modelName: string
  baseUrl: string
  modelConfigured: boolean
}

const STORAGE_KEY = "appshell-settings-v1"
const LEGACY_OPACITY_KEY = "appshell-window-opacity"

export const defaultAppSettings: AppSettings = {
  schemaVersion: 1,
  darkMode: false,
  font: "Geist",
  fontSize: 14,
  accent: "#e87846",
  windowOpacity: 100,
  modelProvider: "OpenAI 兼容",
  modelName: "gpt-4.1-mini",
  baseUrl: "https://api.openai.com/v1",
  modelConfigured: false,
}

let currentSettings = defaultAppSettings
let pendingWrites: Promise<void> = Promise.resolve()

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function normalizeSettings(value: unknown): AppSettings {
  if (!isRecord(value)) return defaultAppSettings

  return {
    schemaVersion: 1,
    darkMode: typeof value.darkMode === "boolean" ? value.darkMode : defaultAppSettings.darkMode,
    font: value.font === "Geist" || value.font === "系统默认" || value.font === "Arial" ? value.font : defaultAppSettings.font,
    fontSize: typeof value.fontSize === "number" && Number.isInteger(value.fontSize) && value.fontSize >= 12 && value.fontSize <= 20 ? value.fontSize : defaultAppSettings.fontSize,
    accent: typeof value.accent === "string" && /^#[\da-f]{6}$/i.test(value.accent) ? value.accent : defaultAppSettings.accent,
    windowOpacity: typeof value.windowOpacity === "number" && Number.isInteger(value.windowOpacity) && value.windowOpacity >= 40 && value.windowOpacity <= 100 ? value.windowOpacity : defaultAppSettings.windowOpacity,
    modelProvider: value.modelProvider === "OpenAI 兼容" || value.modelProvider === "OpenAI" || value.modelProvider === "自定义服务" ? value.modelProvider : defaultAppSettings.modelProvider,
    modelName: typeof value.modelName === "string" && value.modelName.length <= 120 ? value.modelName : defaultAppSettings.modelName,
    baseUrl: typeof value.baseUrl === "string" && value.baseUrl.length <= 2048 ? value.baseUrl : defaultAppSettings.baseUrl,
    modelConfigured: typeof value.modelConfigured === "boolean" ? value.modelConfigured : defaultAppSettings.modelConfigured,
  }
}

function readBrowserSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw !== null) return normalizeSettings(JSON.parse(raw))

    // Migrate the opacity value written by versions that stored it separately.
    const legacyOpacity = Number(localStorage.getItem(LEGACY_OPACITY_KEY))
    const migrated = Number.isInteger(legacyOpacity) && legacyOpacity >= 40 && legacyOpacity <= 100
      ? { ...defaultAppSettings, windowOpacity: legacyOpacity }
      : defaultAppSettings
    localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated))
    localStorage.removeItem(LEGACY_OPACITY_KEY)
    return migrated
  } catch {
    return defaultAppSettings
  }
}

function legacyOpacitySettings(): AppSettings | null {
  try {
    const legacyOpacity = Number(localStorage.getItem(LEGACY_OPACITY_KEY))
    if (!Number.isInteger(legacyOpacity) || legacyOpacity < 40 || legacyOpacity > 100) return null
    localStorage.removeItem(LEGACY_OPACITY_KEY)
    return { ...defaultAppSettings, windowOpacity: legacyOpacity }
  } catch {
    return null
  }
}

export async function initializeAppSettings(): Promise<AppSettings> {
  if (!isTauri()) {
    currentSettings = readBrowserSettings()
    return currentSettings
  }

  try {
    const saved = await invoke<unknown | null>("load_app_settings")
    currentSettings = saved === null ? legacyOpacitySettings() ?? defaultAppSettings : normalizeSettings(saved)
    if (saved === null && currentSettings !== defaultAppSettings) {
      await invoke<void>("save_app_settings", { settings: currentSettings })
    }
  } catch (error) {
    console.error("读取本地设置失败：", error)
    currentSettings = defaultAppSettings
  }
  return currentSettings
}

export function readAppSettings(): AppSettings {
  return currentSettings
}

export function updateAppSettings(patch: Partial<AppSettings>): void {
  currentSettings = normalizeSettings({ ...currentSettings, ...patch })

  if (isTauri()) {
    const snapshot = currentSettings
    pendingWrites = pendingWrites
      .then(() => invoke<void>("save_app_settings", { settings: snapshot }))
      .catch((error) => console.error("保存本地设置失败：", error))
    return
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentSettings))
    localStorage.removeItem(LEGACY_OPACITY_KEY)
  } catch {
    // Keep the app usable when browser storage is unavailable or full.
  }
}
import { invoke, isTauri } from "@tauri-apps/api/core"

