import { getCurrentScope, onScopeDispose, ref } from 'vue'
import { addFavoriteApartment } from '@/utils/addFavoriteApartment'
import { removeFavoriteApartment } from '@/utils/removeFavoriteApartment'
import { parseStoredFavorites } from '@/utils/parseStoredFavorites'

const storageKey = 'favoriteApartments'

export const useFavorites = () => {
  const favoriteIds = ref([])

  const saveFavorites = (ids) => {
    favoriteIds.value = ids

    try {
      localStorage.setItem(storageKey, JSON.stringify(ids))
    } catch {
      // Favorites remain available in memory until the page reloads.
    }
  }

  const addFavorite = (apartmentId) => {
    saveFavorites(addFavoriteApartment(favoriteIds.value, apartmentId))
  }

  const removeFavorite = (apartmentId) => {
    saveFavorites(removeFavoriteApartment(favoriteIds.value, apartmentId))
  }

  const toggleFavorite = (apartmentId) => {
    if (favoriteIds.value.includes(apartmentId)) {
      removeFavorite(apartmentId)
    } else {
      addFavorite(apartmentId)
    }
  }

  const loadFavorites = () => {
    try {
      favoriteIds.value = parseStoredFavorites(localStorage.getItem(storageKey))
    } catch {
      // Storage may be unavailable.
    }
  }

  const syncFavorites = (event) => {
    if (event.key !== storageKey && event.key !== null) return

    let storage
    try {
      storage = window.localStorage
    } catch {
      return
    }

    if (event.storageArea === storage) {
      favoriteIds.value = parseStoredFavorites(event.newValue)
    }
  }

  loadFavorites()

  if (typeof window !== 'undefined' && getCurrentScope()) {
    window.addEventListener('storage', syncFavorites)
    onScopeDispose(() => window.removeEventListener('storage', syncFavorites))
  }

  return {
    favoriteIds,
    addFavorite,
    removeFavorite,
    toggleFavorite,
  }
}
