import { ref } from 'vue'

const maxComparedApartments = 3

export const useApartmentComparison = () => {
  const comparedApartmentIds = ref([])

  const toggleApartmentComparison = (apartmentId) => {
    if (typeof apartmentId !== 'string' || apartmentId.trim() === '') return

    const currentIds = comparedApartmentIds.value

    if (currentIds.includes(apartmentId)) {
      comparedApartmentIds.value = currentIds.filter((id) => id !== apartmentId)
      return
    }

    if (currentIds.length >= maxComparedApartments) return

    comparedApartmentIds.value = [...currentIds, apartmentId]
  }

  return { comparedApartmentIds, toggleApartmentComparison }
}
