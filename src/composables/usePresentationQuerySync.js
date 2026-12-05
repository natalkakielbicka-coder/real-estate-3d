import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isApartmentSelectable } from '@/utils/isApartmentSelectable'
import {
  buildPresentationQuery,
  parsePresentationQuery,
  withoutPresentationSelection,
} from '@/utils/presentationQuery'

export const usePresentationQuerySync = ({
  threeScene,
  selectedFloor,
  selectedApartment,
  onClose,
  onApartmentSelect,
  onApartmentBack,
}) => {
  const router = useRouter()
  const route = useRoute()

  const presentationSelection = computed(() => parsePresentationQuery(route.query))
  let selectionFromRoute = null

  const applyQuerySelection = (query) => {
    const { floorNumber, apartmentId } = parsePresentationQuery(query)

    if (floorNumber === null) {
      if (Object.hasOwn(query, 'floor') || Object.hasOwn(query, 'apartment')) {
        router.replace({ query: withoutPresentationSelection(query), hash: route.hash })
      }

      onClose()
      return
    }

    if (selectedFloor.value?.floorNumber !== floorNumber) {
      threeScene.value?.selectFloorByNumber(floorNumber)
    }

    if (selectedFloor.value?.floorNumber !== floorNumber) {
      onClose()
      router.replace({ query: withoutPresentationSelection(query), hash: route.hash })
      return
    }

    const apartment = selectedFloor.value.apartments.find(
      (item) => item.id === apartmentId && isApartmentSelectable(item),
    )

    if (apartmentId && !apartment) {
      router.replace({
        hash: route.hash,
        query: {
          ...withoutPresentationSelection(query),
          ...buildPresentationQuery({ floor: selectedFloor.value }),
        },
      })
    }

    if (apartment && apartment.id !== selectedApartment.value?.id) {
      onApartmentSelect(apartment)
    } else if (!apartment && selectedApartment.value) {
      onApartmentBack()
    }
  }

  const openFromQuery = (query) => {
    const previousFloor = selectedFloor.value
    const previousApartment = selectedApartment.value

    applyQuerySelection(query)

    const floor = selectedFloor.value
    const apartment = selectedApartment.value

    if (floor !== previousFloor || apartment !== previousApartment) {
      selectionFromRoute = { floor, apartment }
    }
  }

  onMounted(() => {
    openFromQuery(route.query)
  })

  watch(
    [
      () => presentationSelection.value.floorNumber,
      () => presentationSelection.value.apartmentId,
      () => Object.hasOwn(route.query, 'floor'),
      () => Object.hasOwn(route.query, 'apartment'),
    ],
    () => openFromQuery(route.query),
  )

  watch([selectedFloor, selectedApartment], ([floor, apartment], [, previousApartment]) => {
    const appliedSelection = selectionFromRoute
    selectionFromRoute = null

    if (appliedSelection?.floor === floor && appliedSelection?.apartment === apartment) {
      return
    }

    if (!floor && presentationSelection.value.floorNumber === null) {
      return
    }

    const selectionQuery = buildPresentationQuery({ floor, apartment })
    const nextFloor = floor ? String(selectionQuery.floor) : undefined

    if (route.query.floor === nextFloor && route.query.apartment === selectionQuery.apartment) {
      return
    }

    const query = {
      ...withoutPresentationSelection(route.query),
      ...selectionQuery,
    }

    if (floor && apartment && previousApartment) {
      router.replace({ query, hash: route.hash })
    } else {
      router.push({ query, hash: route.hash })
    }
  })
}
