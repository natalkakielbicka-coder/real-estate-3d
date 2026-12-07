import { ref } from 'vue'

const storageKey = 'comparedApartments'
const maxComparedApartments = 3

const isValidApartmentId = (id) => typeof id === 'string' && id.trim() !== ''

const loadComparedApartmentIds = () => {
  try {
    const storedIds = JSON.parse(localStorage.getItem(storageKey))

    if (!Array.isArray(storedIds)) return []

    return [...new Set(storedIds.filter(isValidApartmentId))].slice(0, maxComparedApartments)
  } catch {
    return []
  }
}

export const useApartmentComparison = () => {
  const comparedApartmentIds = ref(loadComparedApartmentIds())

  const saveComparedApartmentIds = (ids) => {
    comparedApartmentIds.value = ids

    try {
      localStorage.setItem(storageKey, JSON.stringify(ids))
    } catch {
      // Keep the selection in memory if storage is unavailable.
    }
  }

  const toggleApartmentComparison = (apartmentId) => {
    if (!isValidApartmentId(apartmentId)) return

    const currentIds = comparedApartmentIds.value

    if (currentIds.includes(apartmentId)) {
      saveComparedApartmentIds(currentIds.filter((id) => id !== apartmentId))
      return
    }

    if (currentIds.length >= maxComparedApartments) return

    saveComparedApartmentIds([...currentIds, apartmentId])
  }

  return { comparedApartmentIds, toggleApartmentComparison }
}
