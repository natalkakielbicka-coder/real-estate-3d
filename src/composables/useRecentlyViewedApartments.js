import { ref } from 'vue'

const storageKey = 'recentlyViewedApartments'
const maxEntries = 5

const isValidId = (id) => typeof id === 'string' && id.trim() !== ''

const loadRecentlyViewedIds = () => {
  try {
    const storedIds = JSON.parse(localStorage.getItem(storageKey))

    return Array.isArray(storedIds)
      ? [...new Set(storedIds.filter(isValidId))].slice(0, maxEntries)
      : []
  } catch {
    return []
  }
}

export const useRecentlyViewedApartments = () => {
  const recentlyViewedIds = ref(loadRecentlyViewedIds())

  const rememberApartment = (apartmentId) => {
    if (!isValidId(apartmentId) || recentlyViewedIds.value[0] === apartmentId) return

    recentlyViewedIds.value = [
      apartmentId,
      ...recentlyViewedIds.value.filter((id) => id !== apartmentId),
    ].slice(0, maxEntries)

    try {
      localStorage.setItem(storageKey, JSON.stringify(recentlyViewedIds.value))
    } catch {
      // The list remains available in memory if storage is blocked.
    }
  }

  const clearRecentlyViewed = () => {
    recentlyViewedIds.value = []

    try {
      localStorage.removeItem(storageKey)
    } catch {
      // The list remains cleared in memory if storage is blocked.
    }
  }

  return { recentlyViewedIds, rememberApartment, clearRecentlyViewed }
}
