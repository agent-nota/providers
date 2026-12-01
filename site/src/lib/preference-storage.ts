// 本地存储可能在隐私模式或配额受限时抛错；统一读写入口让调用方只关心偏好值。
export function readPreference(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePreference(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 无法持久化时静默降级，偏好仍在当前会话生效。
  }
}

export function removePreference(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // 无法清除时静默降级，偏好仍在当前会话生效。
  }
}
