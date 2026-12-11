import { computed, ref } from 'vue'
import { buildings } from '@/data/buildings'
import { getAllApartments } from '@/utils/getAllApartments'
import { parseApartmentComparisonUrl } from '@/utils/parseApartmentComparisonUrl'

const storageKey = 'comparedApartments'
const maxComparedApartments = 3

const apartmentsById = new Map(
  getAllApartments(buildings).map((apartment) => [apartment.id, apartment]),
)

const isValidApartmentId = (id) => apartmentsById.has(id)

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

  const isComparisonFull = computed(
    () => comparedApartmentIds.value.length >= maxComparedApartments,
  )

  const comparedApartments = computed(() =>
    comparedApartmentIds.value.map((id) => apartmentsById.get(id)).filter(Boolean),
  )

  const saveComparedApartmentIds = (ids) => {
    comparedApartmentIds.value = ids

    try {
      if (ids.length === 0) {
        localStorage.removeItem(storageKey)
      } else {
        localStorage.setItem(storageKey, JSON.stringify(ids))
      }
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

    if (isComparisonFull.value) return

    saveComparedApartmentIds([...currentIds, apartmentId])
  }

  const clearApartmentComparison = () => {
    saveComparedApartmentIds([])
  }

  const readSharedComparison = (url) => {
    const result = parseApartmentComparisonUrl(url, apartmentsById.keys(), maxComparedApartments)

    return {
      ...result,
      apartments: result.apartmentIds.map((id) => apartmentsById.get(id)),
    }
  }

  const saveSharedComparison = (apartmentIds) => {
    saveComparedApartmentIds(apartmentIds.slice(0, maxComparedApartments))
  }

  return {
    comparedApartmentIds,
    comparedApartments,
    isComparisonFull,
    toggleApartmentComparison,
    clearApartmentComparison,
    readSharedComparison,
    saveSharedComparison,
  }
}
