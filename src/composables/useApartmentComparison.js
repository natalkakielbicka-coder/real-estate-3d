import { ref } from 'vue'

export const useApartmentComparison = () => {
  const comparedApartmentIds = ref([])

  return { comparedApartmentIds }
}
