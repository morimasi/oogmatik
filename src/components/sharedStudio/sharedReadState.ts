/**
 * Paylaşılan içeriklerde okundu durumu kullanıcı bazında localStorage'da tutulur.
 * Profil "Benimle Paylaşılanlar" paneli ile Paylaşım Stüdyosu aynı anahtarı kullanır,
 * böylece bir yerde okunan içerik diğerinde de okunmuş görünür.
 */
export type SharedReadType = 'module' | 'worksheet' | 'assessment';

export const sharedReadStorageKey = (userId: string): string => `bdmind_shared_read_${userId}`;

export const sharedReadEntryKey = (type: SharedReadType, id: string): string => `${type}:${id}`;

export const loadSharedReadState = (userId?: string): Record<string, string> => {
  if (!userId || typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(sharedReadStorageKey(userId));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>)
        .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    );
  } catch {
    return {};
  }
};

export const saveSharedReadState = (userId: string, state: Record<string, string>): void => {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(sharedReadStorageKey(userId), JSON.stringify(state));
  } catch {
    // Depolama dolu veya kapalıysa okundu durumu yalnız oturumda kalır.
  }
};

export const isSharedRead = (
  state: Record<string, string>,
  type: SharedReadType,
  id: string
): boolean => typeof state[sharedReadEntryKey(type, id)] === 'string';

export const withSharedRead = (
  state: Record<string, string>,
  type: SharedReadType,
  id: string,
  readAt: string
): Record<string, string> => ({
  ...state,
  [sharedReadEntryKey(type, id)]: readAt,
});
