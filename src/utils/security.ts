/**
 * SafeGround Enterprise Web Security & Storage Utilities
 * Provides resilient XSS sanitization, safe localStorage wrappers with quota handling,
 * and input validation.
 */

/**
 * Sanitizes user-provided string input to prevent XSS injection.
 */
export function sanitizeInput(input: string): string {
  if (!input || typeof input !== 'string') return ''
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim()
}

/**
 * Safe localStorage wrapper that handles quota exceptions, private browsing restrictions,
 * and JSON parse failures gracefully.
 */
export const safeStorage = {
  get<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key)
      if (item === null) return defaultValue
      return JSON.parse(item) as T
    } catch (e) {
      console.warn(`[SafeGround Security] Error reading key "${key}" from localStorage:`, e)
      return defaultValue
    }
  },

  set<T>(key: string, value: T): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch (e) {
      console.warn(`[SafeGround Security] Error saving key "${key}" to localStorage:`, e)
      return false
    }
  },

  remove(key: string): boolean {
    try {
      localStorage.removeItem(key)
      return true
    } catch (e) {
      console.warn(`[SafeGround Security] Error removing key "${key}" from localStorage:`, e)
      return false
    }
  },
}
