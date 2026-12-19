<script setup>
import { nextTick, onBeforeUnmount, ref, watch, useId, computed, onMounted } from 'vue'
import ThreeScene from '../components/three/ThreeScene.vue'
import PresentationPanel from '../components/presentation/PresentationPanel.vue'
import PresentationHeader from '../components/presentation/PresentationHeader.vue'
import PresentationIntro from '@/components/presentation/PresentationIntro.vue'
import PresentationSceneToolbar from '../components/presentation/PresentationSceneToolbar.vue'
import ApartmentFloorPlan from '@/components/floor-plan/ApartmentFloorPlan.vue'
import { usePresentationState } from '@/composables/usePresentationState'
import { usePresentationQuerySync } from '@/composables/usePresentationQuerySync'
import { useFavorites } from '@/composables/useFavorites'
import { useRecentlyViewedApartments } from '@/composables/useRecentlyViewedApartments'
import { useApartmentComparison } from '@/composables/useApartmentComparison'
import {
  formatFloorLabel,
  formatPrice,
  formatPricePerSquareMeter,
  getRoomsLabel,
} from '@/utils/apartmentFormatters'
import { apartmentStatusLabels } from '@/constants/apartmentStatuses'
import { getBalconyLabel } from '@/utils/getBalconyLabel'
import { getApartmentPricePerSquareMeter } from '@/utils/getApartmentPricePerSquareMeter'
import { isApartmentSelectable } from '@/utils/isApartmentSelectable'
import { buildApartmentComparisonUrl } from '@/utils/buildApartmentComparisonUrl'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const threeScene = ref(null)
const isFloorPlanOpen = ref(false)

const floorPlanDialog = ref(null)
const floorPlanTitleId = `floor-plan-title-${useId()}`
const floorPlanCloseButton = ref(null)

const { favoriteIds, toggleFavorite, removeFavorite } = useFavorites()
const {
  comparedApartmentIds,
  comparedApartments: savedComparedApartments,
  readSharedComparison,
  isComparisonFull,
  toggleApartmentComparison,
  clearApartmentComparison,
  saveSharedComparison,
} = useApartmentComparison()

const comparisonSort = ref('selection')

const sharedComparison = ref(null)

const handleSaveSharedComparison = async () => {
  if (!sharedComparison.value) return

  saveSharedComparison(sharedComparison.value.apartmentIds)
  sharedComparison.value = null
  comparisonCopyMessage.value = 'Zapisano porównanie.'

  await nextTick()

  const dialog = comparisonDialog.value
  if (dialog?.open) {
    dialog.querySelector('.apartment-comparison__close')?.focus()
  }
}

const comparedApartments = computed(
  () => sharedComparison.value?.apartments ?? savedComparedApartments.value,
)

const orderedComparedApartments = computed(() => {
  const apartments = comparedApartments.value

  if (comparisonSort.value === 'price') {
    return [...apartments].sort((first, second) => first.price - second.price)
  }

  if (comparisonSort.value === 'price-per-square-meter') {
    return [...apartments].sort((first, second) => {
      const firstPrice = getApartmentPricePerSquareMeter(first)
      const secondPrice = getApartmentPricePerSquareMeter(second)

      if (firstPrice === secondPrice) return 0
      if (firstPrice === null) return 1
      if (secondPrice === null) return -1

      return Math.round(firstPrice) - Math.round(secondPrice)
    })
  }

  if (comparisonSort.value === 'area') {
    return [...apartments].sort((first, second) => second.area - first.area)
  }

  return apartments
})

const getLowestPrice = (prices) =>
  Math.min(...prices.filter(Number.isFinite).map((price) => Math.round(price)))

const isLowestPrice = (price, lowestPrice) =>
  Number.isFinite(price) && Math.round(price) === lowestPrice

const lowestTotalPrice = computed(() =>
  getLowestPrice(comparedApartments.value.map((apartment) => apartment.price)),
)

const lowestPricePerSquareMeter = computed(() =>
  getLowestPrice(comparedApartments.value.map(getApartmentPricePerSquareMeter)),
)

const showOnlyComparisonDifferences = ref(false)

const shouldShowComparisonRow = (getValue) => {
  if (!showOnlyComparisonDifferences.value) return true

  return new Set(comparedApartments.value.map(getValue)).size > 1
}

const comparisonDialog = ref(null)
const comparisonTitleId = `apartment-comparison-title-${useId()}`

const comparisonCopyMessage = ref('')
const manualComparisonLink = ref('')
const isCopyingComparisonLink = ref(false)

const comparisonLinkKey = computed(() =>
  JSON.stringify(orderedComparedApartments.value.map((apartment) => apartment.id)),
)

watch(comparisonLinkKey, () => {
  comparisonCopyMessage.value = ''
  manualComparisonLink.value = ''
})

const copyComparisonLink = async () => {
  if (isCopyingComparisonLink.value) return

  const apartmentIds = orderedComparedApartments.value.map((apartment) => apartment.id)
  const link = buildApartmentComparisonUrl(window.location.href, apartmentIds)

  comparisonCopyMessage.value = ''
  manualComparisonLink.value = ''
  isCopyingComparisonLink.value = true
  const linkKey = comparisonLinkKey.value

  try {
    await navigator.clipboard.writeText(link)
    if (linkKey !== comparisonLinkKey.value) return
    comparisonCopyMessage.value = 'Skopiowano link do porównania.'
  } catch {
    if (linkKey !== comparisonLinkKey.value) return
    manualComparisonLink.value = link
    comparisonCopyMessage.value = 'Schowek jest niedostępny. Skopiuj link z pola poniżej.'
  } finally {
    isCopyingComparisonLink.value = false
  }
}

let comparisonOpener = null

const openApartmentComparison = (event) => {
  const dialog = comparisonDialog.value
  if (!dialog || dialog.open || comparedApartmentIds.value.length < 2) return

  comparisonOpener = event.currentTarget
  comparisonCopyMessage.value = ''
  manualComparisonLink.value = ''
  dialog.showModal()
}

const closeApartmentComparison = () => {
  comparisonDialog.value?.close()
}

onMounted(() => {
  const preview = readSharedComparison(window.location.href)
  const dialog = comparisonDialog.value

  if (!dialog || dialog.open || !preview.hasComparison) return

  sharedComparison.value = preview
  comparisonSort.value = 'selection'
  showOnlyComparisonDifferences.value = false
  dialog.showModal()
})

const restoreComparisonFocus = async () => {
  const opener = comparisonOpener
  comparisonOpener = null
  sharedComparison.value = null

  if (Object.hasOwn(route.query, 'compare')) {
    const query = { ...route.query }
    delete query.compare
    void router.replace({ query, hash: route.hash })
  }

  await nextTick()

  const dialog = comparisonDialog.value
  if (!dialog || dialog.open) return

  if (!opener?.isConnected) {
    dialog.closest('.presentation')?.querySelector('.apartment-search__trigger')?.focus()
    return
  }

  if (!opener.disabled) {
    opener.focus()
    return
  }

  opener.closest('.scene-toolbar')?.querySelector('.apartment-search__trigger')?.focus()
}

const handleClearApartmentComparison = () => {
  clearApartmentComparison()
  closeApartmentComparison()
}

const clearComparisonFromToolbar = (event) => {
  const toolbar = event.currentTarget.closest('.scene-toolbar')

  clearApartmentComparison()
  toolbar?.querySelector('.apartment-search__trigger')?.focus()
}

const removeApartmentFromComparison = async (apartmentId, columnIndex) => {
  if (!comparedApartmentIds.value.includes(apartmentId)) return

  toggleApartmentComparison(apartmentId)

  if (comparedApartmentIds.value.length < 2) {
    closeApartmentComparison()
    return
  }

  await nextTick()

  const dialog = comparisonDialog.value
  if (!dialog?.open) return

  const removeButtons = dialog.querySelectorAll('.apartment-comparison__remove')
  const nextButton = removeButtons[columnIndex] ?? removeButtons[columnIndex - 1]
  nextButton?.focus()
}

let previousFocusedElement = null
let previousBodyOverflow = ''

const {
  selectedFloor,
  selectedApartment,
  panelTransitionDirection,
  handleFloorSelected,
  handleSceneApartmentSelected,
  handlePanelApartmentSelected,
  handleApartmentBack,
  handlePanelClose,
  handleResetView,
  handleApartmentHover,
  handleApartmentHoverEnd,
  handleFloorSelectorSelect,
  handleSearchApartmentSelect,
  handleSearchResults,
  handleSearchClear,
} = usePresentationState({ threeScene })

const openApartmentFromComparison = (apartment) => {
  if (!isApartmentSelectable(apartment)) return

  closeApartmentComparison()
  handleSearchApartmentSelect(apartment)
}

const { recentlyViewedIds, rememberApartment, clearRecentlyViewed } = useRecentlyViewedApartments()

watch(
  () => selectedApartment.value?.id,
  (apartmentId) => {
    if (apartmentId) rememberApartment(apartmentId)
  },
  { immediate: true },
)

const openFloorPlan = async () => {
  if (!selectedApartment.value || isFloorPlanOpen.value) {
    return
  }

  previousFocusedElement = document.activeElement
  previousBodyOverflow = document.body.style.overflow

  isFloorPlanOpen.value = true
  document.body.style.overflow = 'hidden'

  await nextTick()

  const focusTarget = floorPlanCloseButton.value ?? floorPlanDialog.value
  focusTarget?.focus()
}

const closeFloorPlan = () => {
  if (!isFloorPlanOpen.value) return

  isFloorPlanOpen.value = false
  document.body.style.overflow = previousBodyOverflow

  const elementToFocus = previousFocusedElement
  previousFocusedElement = null

  nextTick(() => {
    if (elementToFocus?.isConnected) {
      elementToFocus.focus()
    }
  })
}

const handleFloorPlanKeydown = (event) => {
  if (!isFloorPlanOpen.value) return

  if (event.key === 'Escape') {
    event.preventDefault()
    closeFloorPlan()
    return
  }

  if (event.key !== 'Tab') return

  const dialog = floorPlanDialog.value

  if (!dialog) return

  const focusableElements = Array.from(
    dialog.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.getClientRects().length > 0)

  if (!focusableElements.length) {
    event.preventDefault()
    dialog.focus()
    return
  }

  const first = focusableElements[0]
  const last = focusableElements[focusableElements.length - 1]
  const active = document.activeElement

  if (event.shiftKey && (active === first || active === dialog)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || active === dialog)) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => selectedApartment.value?.id,
  () => {
    closeFloorPlan()
  },
)

onBeforeUnmount(() => {
  if (isFloorPlanOpen.value) {
    document.body.style.overflow = previousBodyOverflow
  }
})

usePresentationQuerySync({
  threeScene,
  selectedFloor,
  selectedApartment,
  onClose: handlePanelClose,
  onApartmentSelect: handlePanelApartmentSelected,
  onApartmentBack: handleApartmentBack,
})
</script>

<template>
  <main class="presentation">
    <PresentationHeader />

    <PresentationIntro @reset="handleResetView" />

    <section class="presentation__stage">
      <PresentationSceneToolbar
        :selected-floor="selectedFloor"
        :comparison-count="comparedApartmentIds.length"
        :compared-apartment-ids="comparedApartmentIds"
        :is-comparison-full="isComparisonFull"
        :recently-viewed-ids="recentlyViewedIds"
        :favorite-ids="favoriteIds"
        @open-comparison="openApartmentComparison"
        @clear-comparison="clearComparisonFromToolbar"
        @clear-recently-viewed="clearRecentlyViewed"
        @select-floor="handleFloorSelectorSelect"
        @select-apartment="handleSearchApartmentSelect"
        @filter-results="handleSearchResults"
        @clear-filter-results="handleSearchClear"
        @toggle-compare="toggleApartmentComparison"
      />

      <div
        class="presentation__scene"
        :class="{
          'presentation__scene--panel-open': selectedFloor,
        }"
      >
        <ThreeScene
          ref="threeScene"
          @floor-selected="handleFloorSelected"
          @apartment-selected="handleSceneApartmentSelected"
        />
      </div>

      <Transition name="panel">
        <PresentationPanel
          v-if="selectedFloor"
          class="presentation__floor-panel"
          :selected-floor="selectedFloor"
          :selected-apartment="selectedApartment"
          :transition-direction="panelTransitionDirection"
          :favorite-ids="favoriteIds"
          :compared-apartment-ids="comparedApartmentIds"
          :is-comparison-full="isComparisonFull"
          @toggle-comparison="toggleApartmentComparison"
          @close="handlePanelClose"
          @apartment-selected="handlePanelApartmentSelected"
          @apartment-back="handleApartmentBack"
          @apartment-hover="handleApartmentHover"
          @apartment-hover-end="handleApartmentHoverEnd"
          @open-floor-plan="openFloorPlan"
          @toggle-favorite="toggleFavorite"
          @remove-favorite="removeFavorite"
        />
      </Transition>
    </section>

    <Transition name="floor-plan-modal">
      <div v-if="isFloorPlanOpen && selectedApartment" class="floor-plan-modal">
        <div class="floor-plan-modal__backdrop" @click="closeFloorPlan"></div>

        <section
          ref="floorPlanDialog"
          class="floor-plan-modal__dialog"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="floorPlanTitleId"
          tabindex="-1"
          @keydown="handleFloorPlanKeydown"
        >
          <div class="floor-plan-modal__header">
            <div>
              <span class="floor-plan-modal__eyebrow">Rzut mieszkania</span>

              <h2 :id="floorPlanTitleId">Mieszkanie {{ selectedApartment.number }}</h2>

              <p>Powierzchnia: {{ selectedApartment.area }} m²</p>
            </div>

            <button
              ref="floorPlanCloseButton"
              type="button"
              class="floor-plan-modal__close"
              aria-label="Zamknij rzut mieszkania"
              @click="closeFloorPlan"
            >
              ×
            </button>
          </div>

          <div class="floor-plan-modal__body">
            <ApartmentFloorPlan :apartment="selectedApartment" />
          </div>
        </section>
      </div>
    </Transition>

    <dialog
      ref="comparisonDialog"
      class="apartment-comparison"
      :aria-labelledby="comparisonTitleId"
      @close="restoreComparisonFocus"
    >
      <header class="apartment-comparison__header">
        <h2 :id="comparisonTitleId">Porównanie mieszkań</h2>

        <button type="button" class="apartment-comparison__close" @click="closeApartmentComparison">
          Zamknij porównanie
        </button>

        <label class="apartment-comparison__differences">
          <input v-model="showOnlyComparisonDifferences" type="checkbox" />
          Pokaż tylko różnice
        </label>

        <p v-if="sharedComparison" class="apartment-comparison__shared-note">
          Udostępnione porównanie. Twój zapisany wybór pozostaje bez zmian.
          <span v-if="sharedComparison?.missingApartmentIds?.length">
            Liczba mieszkań pominiętych z powodu braku w katalogu:
            {{ sharedComparison.missingApartmentIds.length }}.
          </span>

          <span v-if="sharedComparison?.omittedByLimit">
            Liczba mieszkań pominiętych z powodu limitu: {{ sharedComparison.omittedByLimit }}.
          </span>
        </p>

        <label class="apartment-comparison__sort">
          Kolejność kolumn
          <select v-model="comparisonSort">
            <option value="selection">Kolejność dodania</option>
            <option value="price">Najniższa cena</option>
            <option value="price-per-square-meter">Najniższa cena za m²</option>
            <option value="area">Największa powierzchnia</option>
          </select>
        </label>
      </header>

      <div
        class="apartment-comparison__scroll"
        role="region"
        aria-label="Tabela porównania mieszkań"
        tabindex="0"
      >
        <p v-if="comparedApartments.length < 2">
          W tym linku są mniej niż dwa mieszkania z aktualnego katalogu.
        </p>

        <table v-else class="apartment-comparison__table">
          <thead>
            <tr>
              <th scope="col">Mieszkanie</th>
              <th v-for="apartment in orderedComparedApartments" :key="apartment.id" scope="col">
                {{ apartment.number }}
              </th>
            </tr>
          </thead>

          <tbody>
            <tr v-if="shouldShowComparisonRow((apartment) => apartment.floorNumber)">
              <th scope="row">Piętro</th>
              <td v-for="apartment in orderedComparedApartments" :key="apartment.id">
                {{ formatFloorLabel(apartment.floorNumber) }}
              </td>
            </tr>

            <tr v-if="shouldShowComparisonRow((apartment) => formatPrice(apartment.price))">
              <th scope="row">Cena</th>
              <td v-for="apartment in orderedComparedApartments" :key="apartment.id">
                {{ formatPrice(apartment.price) }}

                <strong
                  v-if="isLowestPrice(apartment.price, lowestTotalPrice)"
                  class="apartment-comparison__lowest-price"
                >
                  Najniższa cena
                </strong>

                <small
                  v-else-if="Number.isFinite(apartment.price)"
                  class="apartment-comparison__price-difference"
                >
                  +{{ formatPrice(Math.round(apartment.price) - lowestTotalPrice) }}
                  względem najtańszego
                </small>
              </td>
            </tr>

            <tr
              v-if="
                shouldShowComparisonRow((apartment) =>
                  formatPricePerSquareMeter(apartment.price, apartment.area),
                )
              "
            >
              <th scope="row">Cena za m²</th>

              <td v-for="apartment in orderedComparedApartments" :key="apartment.id">
                {{ formatPricePerSquareMeter(apartment.price, apartment.area) }}

                <strong
                  v-if="
                    isLowestPrice(
                      getApartmentPricePerSquareMeter(apartment),
                      lowestPricePerSquareMeter,
                    )
                  "
                  class="apartment-comparison__lowest-price"
                >
                  Najniższa za m²
                </strong>

                <small
                  v-else-if="Number.isFinite(getApartmentPricePerSquareMeter(apartment))"
                  class="apartment-comparison__price-difference"
                >
                  +{{
                    formatPrice(
                      Math.round(getApartmentPricePerSquareMeter(apartment)) -
                        lowestPricePerSquareMeter,
                    )
                  }}/m² względem najniższej stawki
                </small>
              </td>
            </tr>

            <tr v-if="shouldShowComparisonRow((apartment) => apartment.area)">
              <th scope="row">Powierzchnia</th>
              <td v-for="apartment in orderedComparedApartments" :key="apartment.id">
                {{ apartment.area }} m²
              </td>
            </tr>

            <tr v-if="shouldShowComparisonRow((apartment) => apartment.rooms)">
              <th scope="row">Liczba pokoi</th>
              <td v-for="apartment in orderedComparedApartments" :key="apartment.id">
                {{ getRoomsLabel(apartment.rooms) }}
              </td>
            </tr>

            <tr v-if="shouldShowComparisonRow((apartment) => getBalconyLabel(apartment.balcony))">
              <th scope="row">Balkon</th>
              <td v-for="apartment in orderedComparedApartments" :key="apartment.id">
                {{ getBalconyLabel(apartment.balcony) }}
              </td>
            </tr>

            <tr
              v-if="
                shouldShowComparisonRow(
                  (apartment) => apartmentStatusLabels[apartment.status] ?? '—',
                )
              "
            >
              <th scope="row">Status</th>
              <td v-for="apartment in orderedComparedApartments" :key="apartment.id">
                {{ apartmentStatusLabels[apartment.status] ?? '—' }}
              </td>
            </tr>

            <tr>
              <th scope="row">Akcje</th>
              <td v-for="(apartment, index) in orderedComparedApartments" :key="apartment.id">
                <button
                  type="button"
                  class="apartment-comparison__open"
                  :aria-label="`Otwórz szczegóły mieszkania ${apartment.number}`"
                  :disabled="!isApartmentSelectable(apartment)"
                  @click="openApartmentFromComparison(apartment)"
                >
                  Otwórz szczegóły
                </button>

                <button
                  type="button"
                  class="apartment-comparison__remove"
                  :aria-label="`Usuń z porównania mieszkanie ${apartment.number}`"
                  @click="removeApartmentFromComparison(apartment.id, index)"
                >
                  Usuń z porównania
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="apartment-comparison__footer">
        <div class="apartment-comparison__footer-actions">
          <button
            v-if="comparedApartments.length >= 2"
            type="button"
            class="apartment-comparison__copy"
            :disabled="isCopyingComparisonLink"
            @click="copyComparisonLink"
          >
            Kopiuj link do porównania
          </button>

          <button
            type="button"
            class="apartment-comparison__clear"
            @click="handleClearApartmentComparison"
          >
            Wyczyść porównanie
          </button>

          <button
            v-if="sharedComparison && comparedApartments.length >= 2"
            type="button"
            :disabled="isCopyingComparisonLink"
            @click="handleSaveSharedComparison"
          >
            Zapisz to porównanie
          </button>
        </div>

        <div class="apartment-comparison__copy-status" role="status">
          {{ comparisonCopyMessage }}
        </div>

        <label v-if="manualComparisonLink" class="apartment-comparison__copy-fallback">
          Skopiuj link ręcznie
          <input
            type="text"
            :value="manualComparisonLink"
            readonly
            @focus="$event.target.select()"
          />
        </label>
      </div>
    </dialog>
  </main>
</template>

<style scoped>
.presentation {
  position: relative;
  width: 100%;
  display: grid;
  grid-template-rows: auto auto minmax(320px, 1fr);
  min-height: 100vh;
  min-height: 100dvh;
  overflow-x: clip;
  overflow-y: visible;
  background: var(--presentation-surface);
}

.presentation__scene {
  position: relative;
  z-index: 1;
  width: 100%;
  min-height: 0;
  overflow: hidden;
  border-radius: 0 0 18px 18px;
  transition: transform 0.45s ease;
}

.presentation__stage {
  position: relative;
  margin: 0 28px 24px;
  z-index: 13;
  overflow: visible;
  border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--presentation-primary) 18%, var(--presentation-tint));
  background: var(--presentation-surface);
  box-shadow: 0 1rem 2.5rem rgb(68 35 79 / 12%);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}

.presentation__scene--panel-open {
  transform: translateX(clamp(-180px, -12vw, -90px));
}

.panel-enter-active,
.panel-leave-active {
  transition:
    transform 0.45s ease,
    opacity 0.3s ease;
}

.panel-enter-from,
.panel-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

.panel-enter-to,
.panel-leave-from {
  transform: translateX(0);
  opacity: 1;
}

.floor-plan-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.floor-plan-modal__backdrop {
  position: absolute;
  inset: 0;
  background: rgb(44 33 48 / 65%);
  backdrop-filter: blur(6px);
}

.floor-plan-modal__dialog {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 1100px;
  max-height: 90vh;
  overflow-y: auto;
  padding: clamp(1.25rem, 3vw, 2.5rem);
  border: 1px solid #e3d4df;
  border-radius: 1.25rem;
  background: var(--presentation-surface);
  box-shadow: 0 1.5rem 5rem rgb(44 33 48 / 28%);
}

.floor-plan-modal__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--presentation-tint);
}

.floor-plan-modal__eyebrow {
  color: var(--presentation-primary);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.floor-plan-modal__header h2 {
  margin: 0.5rem 0;
  color: var(--presentation-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 400;
  line-height: 1.1;
}

.floor-plan-modal__header p {
  margin: 0;
  color: var(--presentation-ink);
}

.floor-plan-modal__close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 50%;
  background: var(--presentation-accent);
  color: var(--presentation-ink);
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.floor-plan-modal__close:hover {
  border-color: var(--presentation-primary);
  background: var(--presentation-tint);
}

.floor-plan-modal__close:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

.apartment-comparison__lowest-price {
  display: block;
  width: fit-content;
  margin-top: 0.375rem;
  padding: 0.1875rem 0.5rem;
  border-radius: 0.375rem;
  background: var(--presentation-accent);
  color: var(--presentation-ink);
  font-size: 0.6875rem;
  line-height: 1.3;
}

.apartment-comparison {
  width: min(48rem, calc(100% - 2rem));
  max-height: calc(100dvh - 2rem);
  padding: clamp(1rem, 3vw, 1.75rem);
  border: 1px solid #e3d4df;
  border-radius: 1rem;
  background: var(--presentation-surface);
  color: var(--presentation-ink);
  box-shadow: 0 1.5rem 4rem rgb(44 33 48 / 28%);
}

.apartment-comparison::backdrop {
  background: rgb(44 33 48 / 65%);
}

.apartment-comparison h2 {
  margin: 0 0 1rem;
  color: var(--presentation-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(1.5rem, 4vw, 2rem);
  font-weight: 400;
}

.apartment-comparison__table {
  width: 100%;
  margin-bottom: 1rem;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.apartment-comparison__table th,
.apartment-comparison__table td {
  padding: 0.625rem;
  border-bottom: 1px solid #e3d4df;
  text-align: left;
  vertical-align: top;
}

.apartment-comparison__table thead th {
  background: var(--presentation-tint);
  color: var(--presentation-primary);
}

.apartment-comparison__table tbody th {
  color: var(--presentation-primary);
  font-weight: 600;
}

.apartment-comparison button {
  min-height: 2.5rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid #b99bb3;
  border-radius: 0.5rem;
  background: var(--presentation-surface);
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.apartment-comparison button:hover:not(:disabled) {
  border-color: var(--presentation-primary);
  background: var(--presentation-tint);
}

.apartment-comparison button:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.apartment-comparison button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.apartment-comparison button.apartment-comparison__close {
  margin-inline-start: 0.5rem;
  border-color: var(--presentation-primary);
  background: var(--presentation-primary);
  color: var(--presentation-surface);
}

.apartment-comparison button.apartment-comparison__close:hover {
  background: var(--presentation-ink);
}

.apartment-comparison__open {
  margin-bottom: 0.375rem;
  margin-right: 0.5rem;
}

.apartment-comparison[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 0.75rem;
  overflow: hidden;
}

.apartment-comparison__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}

.apartment-comparison__header h2,
.apartment-comparison__header .apartment-comparison__close {
  margin: 0;
}

.apartment-comparison__scroll {
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

.apartment-comparison__scroll:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.apartment-comparison__scroll .apartment-comparison__table {
  margin-bottom: 0;
}

.apartment-comparison__clear {
  justify-self: start;
}

.presentation__stage > .presentation__floor-panel {
  grid-area: 2 / 1 / 3 / 2;
  top: 12px;
  right: 12px;
  bottom: 12px;
  max-height: none;
}

.apartment-comparison__differences {
  display: flex;
  flex-basis: 100%;
  align-items: center;
  gap: 0.5rem;
  color: var(--presentation-primary);
  font-size: 0.8125rem;
  cursor: pointer;
}

.apartment-comparison__differences input {
  margin: 0;
  accent-color: var(--presentation-primary);
}

.apartment-comparison__price-difference {
  display: block;
  margin-top: 0.375rem;
  color: var(--presentation-primary);
  font-size: 0.6875rem;
  line-height: 1.4;
}

.apartment-comparison__sort {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem 0.625rem;
  color: var(--presentation-primary);
  font-size: 0.8125rem;
}

.apartment-comparison__sort select {
  min-width: 0;
  max-width: 100%;
  padding: 0.375rem 0.5rem;
  border: 1px solid #b99bb3;
  border-radius: 0.5rem;
  background: var(--presentation-surface);
  color: var(--presentation-ink);
  font: inherit;
}

.apartment-comparison__sort select:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.apartment-comparison__footer-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.apartment-comparison__copy-status {
  color: var(--presentation-primary);
  font-size: 0.75rem;
}

.apartment-comparison__copy-status:not(:empty) {
  margin-top: 0.5rem;
}

.apartment-comparison__copy-fallback {
  display: grid;
  gap: 0.375rem;
  margin-top: 0.5rem;
  font-size: 0.75rem;
}

.apartment-comparison__copy-fallback input {
  width: 100%;
  min-width: 0;
  padding: 0.5rem;
  border: 1px solid #b99bb3;
  border-radius: 0.5rem;
  background: var(--presentation-surface);
  color: var(--presentation-ink);
  font: inherit;
}

.apartment-comparison__shared-note {
  flex-basis: 100%;
  margin: 0;
  color: var(--presentation-primary);
  font-size: 0.8125rem;
  line-height: 1.4;
}

@media (prefers-reduced-motion: reduce) {
  .floor-plan-modal-enter-active,
  .floor-plan-modal-leave-active {
    transition: none;
  }
}

@media (max-width: 767px) {
  .presentation__stage {
    margin: 0 12px 12px;
    border-radius: 14px;
  }

  .presentation__scene--panel-open {
    transform: none;
  }

  .floor-plan-modal {
    padding: 0.75rem;
  }

  .floor-plan-modal__dialog {
    max-height: 95vh;
    padding: 1rem;
  }

  .apartment-comparison__table {
    min-width: 30rem;
    border-collapse: separate;
    border-spacing: 0;
  }

  .apartment-comparison__table tr > th:first-child {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--presentation-tint);
  }

  .presentation__stage > .presentation__floor-panel {
    left: 12px;
    width: auto;
  }
}

@media (max-width: 479px) {
  .apartment-comparison__footer-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .apartment-comparison__footer-actions > button {
    min-width: 0;
    min-height: 2.75rem;
    padding-inline: 0.5rem;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .apartment-comparison__footer-actions > button:only-child {
    grid-column: 1 / -1;
  }
}
</style>
