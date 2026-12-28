// What is kept in chrome.storage, and the messages sent to the background.

export type Settings = { enabled: boolean; allowed: string[] }
export const DEFAULT_SETTINGS: Settings = { enabled: true, allowed: [] }

export const getSettings = () =>
  chrome.storage.local.get(DEFAULT_SETTINGS) as unknown as Promise<Settings>

type Changes = { [key: string]: chrome.storage.StorageChange }

// The running total is stored next to the settings, so ignore its updates.
export const settingsChanged = (changes: Changes, area: string) =>
  area === "local" && ("enabled" in changes || "allowed" in changes)

export type BlockedOnTab = { count: number; urls: string[] }

export type Gesture = { links: string[]; anyTab: boolean; site: string; at: number }

// Kept in storage.session, so it survives the background being put to sleep.
export type SessionState = {
  gestures: Record<number, Gesture>
  blocked: Record<number, BlockedOnTab>
}

export type Message =
  | { type: "blocked"; url: string }
  | { type: "gesture"; links: string[]; anyTab: boolean }
