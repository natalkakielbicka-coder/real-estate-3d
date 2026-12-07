<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { apartmentStatuses, apartmentStatusLabels } from '../../constants/apartmentStatuses'
import { countApartmentsByStatus } from '../../utils/countApartmentsByStatus'
import { isApartmentSelectable } from '@/utils/isApartmentSelectable'
import {
  getAdjacentApartments,
  sortApartmentsByStatus,
  sortApartmentsByPriceAsc,
  sortApartmentsByPriceDesc,
  sortApartmentsByArea,
} from '../../utils/apartmentList'

import { getBalconyLabel } from '@/utils/getBalconyLabel'
import { getAverageApartmentPrice } from '@/utils/getAverageApartmentPrice'
import { countApartmentsWithBalcony } from '@/utils/countApartmentsWithBalcony'
import { filterApartmentsByPrice } from '@/utils/filterApartmentsByPrice'
import { filterApartmentsByBalcony } from '@/utils/filterApartmentsByBalcony'
import {
  getRoomsLabel,
  formatPrice,
  formatFloorLabel,
  formatPricePerSquareMeter,
} from '../../utils/apartmentFormatters'
import { getMaxPriceError } from '@/utils/getMaxPriceError'
import { getMinimumApartmentPrice } from '@/utils/getMinimumApartmentPrice'
import { getMaximumApartmentPrice } from '@/utils/getMaximumApartmentPrice'
import { filterFavoriteApartments } from '@/utils/filterFavoriteApartments'
import { sortApartmentsByPricePerSquareMeter } from '@/utils/sortApartmentsByPricePerSquareMeter'
import { getAverageApartmentArea } from '@/utils/getAverageApartmentArea'
import { getAvailableApartments } from '@/utils/getAvailableApartments'

const props = defineProps({
  selectedFloor: {
    type: Object,
    required: true,
  },
  selectedApartment: {
    type: Object,
    default: null,
  },
  transitionDirection: {
    type: String,
    default: 'forward',
  },
  favoriteIds: {
    type: Array,
    default: () => [],
  },
  comparedApartmentIds: {
    type: Array,
    default: () => [],
  },
  isComparisonFull: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'close',
  'apartment-selected',
  'apartment-back',
  'apartment-hover',
  'apartment-hover-end',
  'open-floor-plan',
  'toggle-favorite',
  'remove-favorite',
  'toggle-comparison',
])

const maxPrice = ref(null)
const maxPriceInput = ref(null)
const onlyWithBalcony = ref(false)
const onlyFavorites = ref(false)
const sortBy = ref('status')

const maxPriceError = computed(() => getMaxPriceError(maxPrice.value))

const maxPriceInputError = computed(() => getMaxPriceError(maxPriceInput.value))

const hasActiveFilters = computed(() => {
  const hasPriceFilter = !maxPriceError.value && maxPrice.value !== null && maxPrice.value > 0

  return hasPriceFilter || onlyWithBalcony.value || onlyFavorites.value
})

const resetFilters = () => {
  clearTimeout(priceFilterTimeout)
  maxPriceInput.value = null
  maxPrice.value = null
  onlyWithBalcony.value = false
  sortBy.value = 'status'
  onlyFavorites.value = false
}

const filteredApartments = computed(() => {
  let apartments = props.selectedFloor.apartments

  if (!maxPriceError.value && maxPrice.value !== null && maxPrice.value > 0) {
    apartments = filterApartmentsByPrice(apartments, maxPrice.value)
  }

  if (onlyWithBalcony.value) {
    apartments = filterApartmentsByBalcony(apartments)
  }

  if (onlyFavorites.value) {
    apartments = filterFavoriteApartments(apartments, props.favoriteIds)
  }

  return apartments
})

const filteredApartmentsCount = computed(() => filteredApartments.value.length)

const sortedApartments = computed(() => {
  let apartments = filteredApartments.value

  switch (sortBy.value) {
    case 'priceAsc':
      apartments = sortApartmentsByPriceAsc(apartments)
      break
    case 'priceDesc':
      apartments = sortApartmentsByPriceDesc(apartments)
      break
    case 'area':
      apartments = sortApartmentsByArea(apartments)
      break
    case 'pricePerMeter':
      apartments = sortApartmentsByPricePerSquareMeter(apartments)
      break
    default:
      apartments = sortApartmentsByStatus(apartments)
  }

  return apartments
})

const adjacentApartments = computed(() =>
  getAdjacentApartments(
    props.selectedFloor.apartments.filter(isApartmentSelectable),
    props.selectedApartment?.id,
  ),
)

const previousApartment = computed(() => adjacentApartments.value.previous)
const nextApartment = computed(() => adjacentApartments.value.next)

const floorLabel = computed(() => formatFloorLabel(props.selectedFloor.floorNumber))

const statusCounts = computed(() => countApartmentsByStatus(props.selectedFloor.apartments))

const linkCopied = ref(false)
const linkCopyFailed = ref(false)
const isCopyingLink = ref(false)
const manualCopyLink = ref('')
let copyFeedbackTimeout
let activeCopyRequest

const copyApartmentLink = async () => {
  const { selectedFloor, selectedApartment } = props
  if (isCopyingLink.value || !selectedFloor || !selectedApartment) return

  const url = new URL(window.location.href)
  url.searchParams.set('floor', String(selectedFloor.floorNumber))
  url.searchParams.set('apartment', selectedApartment.id)
  const link = url.href
  const request = Symbol()

  activeCopyRequest = request
  isCopyingLink.value = true
  clearTimeout(copyFeedbackTimeout)
  linkCopied.value = false
  linkCopyFailed.value = false
  manualCopyLink.value = ''

  try {
    await navigator.clipboard.writeText(link)
    if (activeCopyRequest !== request) return

    linkCopied.value = true
  } catch {
    if (activeCopyRequest !== request) return

    linkCopyFailed.value = true
    manualCopyLink.value = link
  }

  activeCopyRequest = undefined
  isCopyingLink.value = false

  copyFeedbackTimeout = setTimeout(() => {
    linkCopied.value = false
    linkCopyFailed.value = false
  }, 2000)
}

watch(
  () => props.selectedApartment?.id,
  () => {
    activeCopyRequest = undefined
    clearTimeout(copyFeedbackTimeout)
    isCopyingLink.value = false
    linkCopied.value = false
    linkCopyFailed.value = false
    manualCopyLink.value = ''
  },
  { flush: 'sync' },
)

onBeforeUnmount(() => {
  clearTimeout(copyFeedbackTimeout)
  clearTimeout(priceFilterTimeout)
})

const averagePrice = computed(() => getAverageApartmentPrice(props.selectedFloor.apartments))

const averageArea = computed(() => getAverageApartmentArea(props.selectedFloor.apartments))

const totalApartmentsCount = computed(() => props.selectedFloor.apartments.length)

const availableApartmentsCount = computed(
  () => getAvailableApartments(props.selectedFloor.apartments).length,
)

const availabilityPercentage = computed(() => {
  const total = totalApartmentsCount.value
  const available = availableApartmentsCount.value

  if (total === 0) {
    return 0
  }

  return (available / total) * 100
})

const minimumPrice = computed(() => getMinimumApartmentPrice(props.selectedFloor.apartments))

const maximumPrice = computed(() => getMaximumApartmentPrice(props.selectedFloor.apartments))

const balconyCount = computed(() => countApartmentsWithBalcony(props.selectedFloor.apartments))

const clearPriceFilter = () => {
  clearTimeout(priceFilterTimeout)
  maxPriceInput.value = null
  maxPrice.value = null
}

const favoritesCount = computed(() => props.favoriteIds.length)

const hasFavoritesOnFloor = computed(() =>
  props.selectedFloor.apartments.some((apartment) => props.favoriteIds.includes(apartment.id)),
)

let priceFilterTimeout

const applyMaxPriceImmediately = () => {
  if (maxPriceInputError.value) return

  clearTimeout(priceFilterTimeout)
  maxPrice.value = maxPriceInput.value
}

watch(maxPriceInput, (value) => {
  clearTimeout(priceFilterTimeout)

  priceFilterTimeout = setTimeout(() => {
    maxPrice.value = value
  }, 600)
})
</script>

<template>
  <aside class="floor-panel">
    <button
      type="button"
      class="floor-panel__close"
      aria-label="Zamknij panel"
      @click="emit('close')"
    >
      ×
    </button>

    <div role="status">
      <p v-if="isComparisonFull" class="floor-panel__comparison-limit">
        Możesz porównać maksymalnie 3 mieszkania. Usuń jedno, aby dodać kolejne.
      </p>
    </div>

    <Transition
      :name="transitionDirection === 'backward' ? 'panel-content-back' : 'panel-content-forward'"
    >
      <!-- MIESZKANIE -->
      <div v-if="selectedApartment" :key="selectedApartment.id" class="floor-panel__content">
        <button type="button" class="floor-panel__back" @click="emit('apartment-back')">
          ← Wróć do piętra
        </button>

        <button
          type="button"
          class="floor-panel__favorite"
          :aria-pressed="favoriteIds.includes(selectedApartment.id)"
          :class="{ 'floor-panel__favorite--active': favoriteIds.includes(selectedApartment.id) }"
          @click="emit('toggle-favorite', selectedApartment.id)"
        >
          <span v-if="favoriteIds.includes(selectedApartment.id)">♥</span>
          <span v-else>♡</span>
          <span v-if="favoriteIds.includes(selectedApartment.id)">Usuń z ulubionych</span>
          <span v-else>Dodaj do ulubionych</span>
        </button>

        <div class="floor-panel__breadcrumb">
          <span>{{ selectedFloor.buildingName }}</span>
          <i>/</i>
          <span>{{ floorLabel }}</span>
        </div>

        <div class="floor-panel__heading">
          <div>
            <span class="floor-panel__label">Mieszkanie</span>

            <strong class="floor-panel__title">
              {{ selectedApartment.number }}
            </strong>
          </div>

          <span
            class="apartment-details__status"
            :class="`apartment-row__status--${selectedApartment.status}`"
          >
            <i></i>
            {{ apartmentStatusLabels[selectedApartment.status] }}
          </span>
        </div>

        <div class="apartment-details">
          <div class="apartment-details__item">
            <span>Powierzchnia</span>
            <strong>{{ selectedApartment.area }} m²</strong>
          </div>

          <div class="apartment-details__item">
            <span>Pokoje</span>
            <strong>
              {{ getRoomsLabel(selectedApartment.rooms) }}
            </strong>
          </div>

          <div class="apartment-details__item">
            <span>Piętro</span>
            <strong>{{ floorLabel }}</strong>
          </div>

          <div class="apartment-details__item">
            <span>Budynek</span>
            <strong>{{ selectedFloor.buildingName }}</strong>
          </div>

          <div class="apartment-details__item apartment-details__item--price">
            <span>Cena</span>
            <strong>{{ formatPrice(selectedApartment.price) }}</strong>
          </div>

          <div class="apartment-details__item">
            <span>Cena za m²</span>
            <strong>
              {{ formatPricePerSquareMeter(selectedApartment.price, selectedApartment.area) }}
            </strong>
          </div>
        </div>

        <div class="apartment-details__navigation">
          <button
            type="button"
            class="apartment-details__navigation-button"
            :disabled="!previousApartment"
            @click="emit('apartment-selected', previousApartment)"
          >
            ← Poprzednie
          </button>

          <button
            type="button"
            class="apartment-details__navigation-button"
            :disabled="!nextApartment"
            @click="emit('apartment-selected', nextApartment)"
          >
            Następne →
          </button>
        </div>

        <button
          type="button"
          class="apartment-details__compare"
          :aria-pressed="comparedApartmentIds.includes(selectedApartment.id)"
          :disabled="isComparisonFull && !comparedApartmentIds.includes(selectedApartment.id)"
          @click="emit('toggle-comparison', selectedApartment.id)"
        >
          {{ comparedApartmentIds.includes(selectedApartment.id) ? 'W porównaniu' : 'Porównaj' }}
        </button>

        <button
          v-if="selectedApartment.floorPlanType"
          type="button"
          class="apartment-details__floor-plan"
          @click="emit('open-floor-plan')"
        >
          <span>▦</span>
          Zobacz rzut 2D
          <span>→</span>
        </button>

        <p class="apartment-details__share-status" role="status">
          <template v-if="linkCopied">Skopiowano link do mieszkania.</template>
          <template v-else-if="linkCopyFailed">
            Nie udało się skopiować linku. Możesz go skopiować ręcznie z pola poniżej.
          </template>
        </p>

        <button
          type="button"
          class="apartment-details__share"
          :disabled="isCopyingLink"
          @click="copyApartmentLink"
        >
          {{
            linkCopied
              ? 'Skopiowano link ✓'
              : linkCopyFailed
                ? 'Nie udało się skopiować'
                : 'Kopiuj link do mieszkania'
          }}
        </button>

        <label v-if="manualCopyLink" class="apartment-details__share-fallback">
          <span>Skopiuj link ręcznie</span>
          <input type="text" :value="manualCopyLink" readonly @focus="$event.target.select()" />
        </label>
      </div>

      <!-- PIĘTRO -->
      <div
        v-else
        :key="`floor-${selectedFloor.buildingId}-${selectedFloor.floorNumber}`"
        class="floor-panel__content"
      >
        <div class="floor-panel__breadcrumb">
          <span>{{ selectedFloor.buildingName }}</span>
          <i>/</i>
          <span>Prezentacja 3D</span>
        </div>

        <div class="floor-panel__heading">
          <div>
            <span class="floor-panel__label">Wybrana kondygnacja</span>

            <strong class="floor-panel__title">
              {{ floorLabel }}
            </strong>
          </div>
        </div>

        <p class="floor-panel__description">
          Wybierz mieszkanie z listy, aby zobaczyć jego szczegóły.
        </p>

        <div class="floor-panel__availability">
          <div class="floor-panel__availability-header">
            <span>Dostępność</span>

            <strong> {{ availableApartmentsCount }} z {{ totalApartmentsCount }} </strong>
          </div>

          <div class="floor-panel__availability-track">
            <span
              class="floor-panel__availability-progress"
              :style="{ width: `${availabilityPercentage}%` }"
            ></span>
          </div>

          <ul class="floor-panel__status-counts">
            <li
              v-for="(config, status) in apartmentStatuses"
              :key="status"
              class="floor-panel__status-count"
              :data-status="status"
            >
              <i :style="{ background: config.cssColor }" aria-hidden="true"></i>
              {{ config.label }}
              <strong>{{ statusCounts[status] }}</strong>
            </li>
          </ul>
        </div>

        <div class="floor-panel__details">
          <div class="floor-panel__detail">
            <span>Budynek</span>
            <strong>{{ selectedFloor.buildingName }}</strong>
          </div>

          <div class="floor-panel__detail">
            <span>Mieszkania</span>
            <strong>{{ totalApartmentsCount }}</strong>
          </div>

          <div class="floor-panel__detail">
            <span>Dostępne mieszkania</span>
            <strong> {{ availableApartmentsCount }} z {{ totalApartmentsCount }} </strong>
          </div>

          <div class="floor-panel__detail">
            <span>Piętro</span>
            <strong>
              {{ floorLabel }}
            </strong>
          </div>

          <div class="floor-panel__detail">
            <span>Średnia cena</span>
            <strong>
              {{ formatPrice(averagePrice) }}
            </strong>
          </div>

          <div class="floor-panel__detail">
            <span>Średnia powierzchnia</span>
            <strong>{{ averageArea.toFixed(1) }} m²</strong>
          </div>

          <div class="floor-panel__detail">
            <span>Najniższa cena</span>
            <strong>{{ formatPrice(minimumPrice) }}</strong>
          </div>

          <div class="floor-panel__detail">
            <span>Najwyższa cena</span>
            <strong>{{ formatPrice(maximumPrice) }}</strong>
          </div>

          <div class="floor-panel__detail">
            <span>Mieszkania z balkonem</span>
            <strong>
              {{ balconyCount }}
            </strong>
          </div>
        </div>

        <div class="floor-panel__apartments">
          <div class="floor-panel__apartments-heading">
            <span class="floor-panel__apartments-title"> Mieszkania na kondygnacji </span>

            <span class="floor-panel__apartments-count">
              {{ filteredApartmentsCount }} z {{ totalApartmentsCount }}
            </span>
          </div>

          <div v-if="hasActiveFilters" class="floor-panel__active-filters">
            <button
              v-if="maxPrice > 0 && !maxPriceError"
              type="button"
              class="floor-panel__filter-tag"
              aria-label="Usuń filtr ceny maksymalnej"
              @click="clearPriceFilter"
            >
              Cena do {{ formatPrice(maxPrice) }}
              <span aria-hidden="true">×</span>
            </button>

            <button
              v-if="onlyWithBalcony"
              type="button"
              class="floor-panel__filter-tag"
              aria-label="Usuń filtr balkonu"
              @click="onlyWithBalcony = false"
            >
              Tylko z balkonem
              <span aria-hidden="true">×</span>
            </button>
          </div>

          <div class="floor-panel__price-filter">
            <label for="max-price">Cena maksymalna</label>
            <input
              id="max-price"
              v-model.number="maxPriceInput"
              type="number"
              min="0"
              step="10000"
              placeholder="Wpisz maksymalną cenę"
              :aria-invalid="Boolean(maxPriceInputError)"
              :aria-describedby="maxPriceInputError ? 'max-price-error' : undefined"
              @keydown.enter.prevent="applyMaxPriceImmediately"
            />

            <p
              v-if="maxPriceInputError"
              id="max-price-error"
              class="floor-panel__price-error"
              role="alert"
            >
              {{ maxPriceInputError }}
            </p>
          </div>

          <label class="floor-panel__checkbox">
            <input v-model="onlyWithBalcony" type="checkbox" />
            <span>Tylko mieszkania z balkonem</span>
          </label>

          <label class="floor-panel__checkbox">
            <input v-model="onlyFavorites" type="checkbox" />
            <span>Tylko ulubione</span>
          </label>

          <div class="floor-panel__favorites-count" role="status">
            <span aria-hidden="true">♥</span>
            <span>Ulubione: {{ favoritesCount }}</span>
          </div>

          <div class="floor-panel__sort">
            <label for="apartment-sort">Sortuj mieszkania</label>

            <select
              id="apartment-sort"
              v-model="sortBy"
              aria-describedby="apartment-sort-description"
            >
              <option value="status">Według statusu</option>
              <option value="priceAsc">Cena: od najniższej</option>
              <option value="priceDesc">Cena: od najwyższej</option>
              <option value="pricePerMeter">Cena za m²: od najniższej</option>
              <option value="area">Powierzchnia: od najmniejszej</option>
            </select>

            <p id="apartment-sort-description" class="floor-panel__sort-description">
              Zmień kolejność wyświetlania mieszkań na wybranym piętrze.
            </p>
          </div>

          <button
            v-if="sortBy !== 'status'"
            type="button"
            class="floor-panel__reset"
            @click="sortBy = 'status'"
          >
            Resetuj sortowanie
          </button>

          <button type="button" class="floor-panel__reset" @click="resetFilters">
            Wyczyść filtry
          </button>

          <div v-if="filteredApartmentsCount === 0" class="floor-panel__empty" role="status">
            <template v-if="onlyFavorites && !hasFavoritesOnFloor">
              <strong>Brak ulubionych mieszkań</strong>

              <p>
                Nie masz jeszcze ulubionych mieszkań na tym piętrze. Wyłącz filtr „Tylko ulubione” i
                kliknij serduszko przy wybranym mieszkaniu.
              </p>
            </template>

            <template v-else>
              <strong>Nie znaleziono mieszkań</strong>

              <p>
                Żadne mieszkanie nie spełnia wybranych kryteriów. Zmień filtry lub wyczyść je, aby
                zobaczyć wszystkie mieszkania.
              </p>
            </template>
          </div>

          <div v-else class="floor-panel__apartments-list">
            <div v-for="apartment in sortedApartments" :key="apartment.id" class="apartment-row">
              <button
                type="button"
                class="apartment-row__select"
                :disabled="!isApartmentSelectable(apartment)"
                @click="emit('apartment-selected', apartment)"
                @mouseenter="emit('apartment-hover', apartment)"
                @mouseleave="emit('apartment-hover-end')"
              >
                <div class="apartment-row__main">
                  <strong>{{ apartment.number }}</strong>

                  <span>
                    {{ getRoomsLabel(apartment.rooms) }}
                    ·
                    {{ apartment.area }} m² ·
                    {{ getBalconyLabel(apartment.balcony) }}
                  </span>

                  <span class="apartment-row__price">
                    {{ formatPrice(apartment.price) }}
                  </span>

                  <span class="apartment-row__price-per-meter">
                    {{ formatPricePerSquareMeter(apartment.price, apartment.area) }}
                  </span>
                </div>

                <span
                  class="apartment-row__status"
                  :class="`apartment-row__status--${apartment.status}`"
                >
                  {{ apartmentStatusLabels[apartment.status] }}
                </span>
              </button>

              <button
                type="button"
                class="apartment-row__favorite"
                :class="{
                  'apartment-row__favorite--active': favoriteIds.includes(apartment.id),
                }"
                :aria-pressed="favoriteIds.includes(apartment.id)"
                :aria-label="
                  favoriteIds.includes(apartment.id)
                    ? `Usuń mieszkanie ${apartment.number} z ulubionych`
                    : `Dodaj mieszkanie ${apartment.number} do ulubionych`
                "
                @click="emit('toggle-favorite', apartment.id)"
              >
                <span aria-hidden="true">
                  {{ favoriteIds.includes(apartment.id) ? '♥' : '♡' }}
                </span>
              </button>

              <button
                type="button"
                class="apartment-row__compare"
                :aria-pressed="comparedApartmentIds.includes(apartment.id)"
                :disabled="isComparisonFull && !comparedApartmentIds.includes(apartment.id)"
                @click="emit('toggle-comparison', apartment.id)"
              >
                {{ comparedApartmentIds.includes(apartment.id) ? 'W porównaniu' : 'Porównaj' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </aside>
</template>

<style scoped>
.floor-panel {
  position: absolute;
  top: 304px;
  right: 40px;
  bottom: 36px;
  z-index: 30;
  width: 400px;
  padding: 28px 24px;
  overflow-x: hidden;
  overflow-y: auto;
  border-radius: 16px;
  border: 1px solid #e3d4df;
  background: var(--presentation-surface);
  box-shadow: 0 1.5rem 4rem rgb(68 35 79 / 18%);
}

.floor-panel__close {
  position: absolute;
  top: 18px;
  right: 18px;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 50%;
  background: var(--presentation-accent);
  color: var(--presentation-ink);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
}

.floor-panel__close:hover {
  border-color: var(--presentation-primary);
  background: var(--presentation-tint);
}

.floor-panel__close:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.floor-panel__back {
  display: inline-flex;
  align-items: center;
  margin: 0 0 28px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #7c8177;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}

.floor-panel__back:hover {
  color: #2f342c;
}

.floor-panel__content > .floor-panel__back {
  display: flex;
  width: fit-content;
  margin-bottom: 0.875rem;
}

.floor-panel__label {
  display: block;
  margin-bottom: 7px;
  color: #a18b67;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.floor-panel__title {
  display: block;
  color: #272a24;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 32px;
  font-weight: 400;
  line-height: 1.05;
}

.floor-panel__description {
  margin: 12px 0 0;
  color: #7b7f76;
  font-size: 13px;
  line-height: 1.6;
}

.floor-panel__breadcrumb {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 22px;
  padding-right: 48px;
  color: #92958d;
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.floor-panel__breadcrumb i {
  color: #c4bba9;
  font-style: normal;
}

.floor-panel__heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}

.floor-panel__heading > div {
  min-width: 0;
}

/* Dostępność mieszkań */

.floor-panel__availability {
  margin-top: 1.375rem;
  padding: 1rem;
  border: 1px solid #e3d4df;
  border-radius: 0.75rem;
  background: var(--presentation-tint);
}

.floor-panel__availability-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.625rem;
  color: var(--presentation-ink);
  font-size: 0.8125rem;
  font-weight: 600;
}

.floor-panel__availability-header strong {
  color: var(--presentation-primary);
  font-size: 1.125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.floor-panel__availability-track {
  height: 0.5rem;
  overflow: hidden;
  border-radius: 999px;
  background: #dbc7d8;
}

.floor-panel__availability-progress {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--presentation-primary);
}

.floor-panel__status-counts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.floor-panel__status-count {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #7b7f76;
  font-size: 10px;
}

.floor-panel__status-count i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.floor-panel__status-count strong {
  color: #353932;
  font-weight: 600;
}

/* Informacje o piętrze */

.floor-panel__details {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-top: 16px;
}

.floor-panel__detail {
  min-width: 0;
  padding: 12px;
  border: 1px solid #ebe7df;
  border-radius: 10px;
  background: #faf9f6;
}

.floor-panel__detail span {
  display: block;
  margin-bottom: 6px;
  color: #989b93;
  font-size: 8px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.floor-panel__detail strong {
  display: block;
  color: #353932;
  font-size: 13px;
  font-weight: 500;
}

/* Lista mieszkań */

.floor-panel__apartments {
  margin-top: 22px;
  padding-top: 20px;
  border-top: 1px solid #ebe7df;
}

.floor-panel__apartments-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.floor-panel__apartments-title {
  display: block;
  color: #747970;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.floor-panel__apartments-count {
  flex-shrink: 0;
  padding: 0.375rem 0.625rem;
  border-radius: 999px;
  background: #edf4eb;
  color: #557052;
  font-size: 0.75rem;
  font-weight: 600;
}

.floor-panel__apartments-list {
  display: grid;
  gap: 8px;
}

/* Karta pojedynczego mieszkania */

.apartment-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  border: 1px solid #e3d4df;
  border-radius: 0.75rem;
  background: var(--presentation-surface);
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

.apartment-row:hover {
  border-color: #b99bb3;
  background: var(--presentation-tint);
  box-shadow: 0 0.5rem 1.25rem rgb(68 35 79 / 8%);
}

.apartment-row__select {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-width: 0;
  padding: 0.75rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.apartment-row__select:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: -3px;
}

.apartment-row__select:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.apartment-row__main {
  min-width: 0;
}

.apartment-row__main strong {
  display: block;
  margin-bottom: 0.25rem;
  color: var(--presentation-primary);
  font-size: 0.9375rem;
  font-weight: 700;
}

.apartment-row__main :where(span) {
  display: block;
  color: var(--presentation-ink);
  font-size: 0.6875rem;
  line-height: 1.4;
}

.apartment-row__price {
  margin-top: 0.375rem;
  color: var(--presentation-primary);
  font-size: 0.875rem;
  font-weight: 700;
}

.apartment-row__price-per-meter {
  margin-top: 0.125rem;
  color: #65556a;
  font-size: 0.6875rem;
}

.apartment-row__status {
  flex-shrink: 0;
  padding: 5px 7px;
  border-radius: 999px;
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.apartment-row__status--available {
  color: #557052;
  background: #edf4eb;
}

.apartment-row__status--reserved {
  color: #927541;
  background: #f6f0e3;
}

.apartment-row__status--sold {
  color: #9b6464;
  background: #f7eaea;
}

.apartment-row__compare {
  grid-column: 1 / -1;
  min-height: 2.25rem;
  padding: 0.375rem 0.75rem;
  border: 0;
  border-top: 1px solid #e3d4df;
  background: var(--presentation-surface);
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.apartment-row__compare:hover {
  background: var(--presentation-tint);
}

.apartment-row__compare[aria-pressed='true'] {
  background: var(--presentation-accent);
  color: var(--presentation-ink);
}

.apartment-row__compare:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: -3px;
}

/* Serduszko przy mieszkaniu */

.apartment-row__favorite {
  display: flex;
  flex: 0 0 38px;
  align-items: center;
  justify-content: center;
  align-self: center;
  width: 38px;
  height: 38px;
  margin-right: 6px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #9a9f96;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.apartment-row__favorite span {
  display: block;
  font-size: 22px;
  line-height: 1;
}

.apartment-row__favorite:hover {
  background: #f4e9e9;
  color: #ad6464;
  transform: scale(1.05);
}

.apartment-row__favorite--active {
  color: #b65d5d;
}

.apartment-row__favorite--active:hover {
  background: #f7e5e5;
  color: #964545;
}

.apartment-row__favorite:focus-visible {
  outline: 2px solid #799274;
  outline-offset: 2px;
}

/* Szczegóły mieszkania */

.apartment-details__status {
  display: inline-block;
  margin-top: 14px;
  padding: 6px 9px;
  border-radius: 999px;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.apartment-details__status i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.apartment-details {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-top: 24px;
  background: transparent;
}

.apartment-details__item {
  padding: 1rem;
  border: 1px solid #e3d4df;
  border-radius: 0.75rem;
  background: var(--presentation-surface);
}

.apartment-details__item span {
  display: block;
  margin-bottom: 0.375rem;
  color: var(--presentation-ink);
  font-size: 0.6875rem;
  font-weight: 600;
}

.apartment-details__item strong {
  display: block;
  color: var(--presentation-primary);
  font-size: 1rem;
  font-weight: 600;
}

.apartment-details__item--price {
  border-color: var(--presentation-accent);
  background: var(--presentation-accent);
}

.apartment-details__item--price strong {
  font-size: 1.125rem;
  font-weight: 700;
}

.apartment-details__navigation {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-top: 18px;
}

.apartment-details__navigation-button,
.apartment-details__share {
  min-height: 2.5rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid #b99bb3;
  border-radius: 0.625rem;
  background: var(--presentation-surface);
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.apartment-details__share {
  width: 100%;
  margin-top: 0.5rem;
}

.apartment-details__navigation-button:hover:not(:disabled),
.apartment-details__share:hover:not(:disabled) {
  border-color: var(--presentation-primary);
  background: var(--presentation-tint);
}

.apartment-details__navigation-button:disabled,
.apartment-details__share:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.apartment-details__floor-plan {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  width: 100%;
  margin-top: 1.5rem;
  padding: 1rem 1.25rem;
  border: 0;
  border-radius: 0.75rem;
  background: var(--presentation-primary);
  color: var(--presentation-surface);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.apartment-details__floor-plan:hover {
  background: var(--presentation-ink);
}

.apartment-details__navigation-button:focus-visible,
.apartment-details__floor-plan:focus-visible,
.apartment-details__share:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

.apartment-details__compare {
  width: 100%;
  min-height: 2.5rem;
  margin-top: 0.75rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid #b99bb3;
  border-radius: 0.625rem;
  background: var(--presentation-surface);
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

.apartment-details__compare:hover {
  background: var(--presentation-tint);
}

.apartment-details__compare[aria-pressed='true'] {
  border-color: var(--presentation-primary);
  background: var(--presentation-accent);
  color: var(--presentation-ink);
}

.apartment-details__compare:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

/* Ulubione w szczegółach mieszkania */

.floor-panel__favorite {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  width: fit-content;
  min-height: 32px;
  margin: 0 0 1.25rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid #e4e5df;
  border-radius: 999px;
  background: #faf9f6;
  color: #596357;
  font: inherit;
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease;
}

.floor-panel__favorite span:first-child {
  font-size: 1rem;
  line-height: 1;
  color: #788477;
}

.floor-panel__favorite:hover {
  background: #edf2eb;
  border-color: #b7c5b2;
  color: #34452f;
}

.floor-panel__favorite--active {
  background: #f9eded;
  border-color: #ebcece;
  color: #975555;
}

.floor-panel__favorite--active span:first-child {
  color: #ad6464;
}

.floor-panel__favorite--active:hover {
  background: #f5e3e3;
  border-color: #d9b3b3;
  color: #874747;
}

.floor-panel__favorite:focus-visible {
  outline: 2px solid #799274;
  outline-offset: 3px;
}

/* Filtry */

.floor-panel__price-filter {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
  padding: 0.875rem;
  border: 1px solid #ebe7df;
  border-radius: 0.75rem;
  background: #faf9f6;
}

.floor-panel__price-filter label {
  color: #747970;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.floor-panel__price-filter input {
  width: 100%;
  min-width: 0;
  padding: 0.75rem;
  border: 1px solid #dedad1;
  border-radius: 0.5rem;
  background: #fff;
  color: #30342d;
  font: inherit;
  font-size: 0.875rem;
  transition: border-color 0.2s ease;
}

.floor-panel__price-filter input:hover {
  border-color: #aeb7a5;
}

.floor-panel__price-filter input:focus-visible {
  outline: 2px solid #799274;
  outline-offset: 2px;
}

.floor-panel__price-filter input[aria-invalid='true'] {
  border-color: #b65d5d;
}

.floor-panel__price-error {
  margin: 0;
  color: #b65d5d;
  font-size: 0.75rem;
  line-height: 1.5;
}

.floor-panel__checkbox {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-top: 0.875rem;
  margin-bottom: 0.875rem;
  color: var(--presentation-ink);
  font-size: 0.75rem;
  cursor: pointer;
}

.floor-panel__checkbox input {
  width: 1rem;
  height: 1rem;
  margin: 0;
  accent-color: var(--presentation-primary);
  cursor: pointer;
}

.floor-panel__checkbox input:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

.floor-panel__sort {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.floor-panel__sort label {
  color: var(--presentation-primary);
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
}

.floor-panel__sort select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #b99bb3;
  border-radius: 0.5rem;
  background: var(--presentation-surface);
  color: var(--presentation-ink);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}

.floor-panel__sort select:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.floor-panel__sort-description {
  margin: 0;
  color: var(--presentation-ink);
  font-size: 0.6875rem;
  line-height: 1.5;
}

.floor-panel__reset {
  display: block;
  margin: 0 0 1rem auto;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.floor-panel__reset:hover {
  color: var(--presentation-ink);
  text-decoration: underline;
}

.floor-panel__reset:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

/* Aktywne filtry */

.floor-panel__active-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.floor-panel__filter-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.5rem 0.375rem 0.75rem;
  border: 1px solid #d8c1d2;
  border-radius: 999px;
  background: var(--presentation-tint);
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.floor-panel__filter-tag:hover {
  border-color: var(--presentation-primary);
  background: var(--presentation-surface);
}

.floor-panel__filter-tag span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.125rem;
  height: 1.125rem;
  border-radius: 50%;
  background: var(--presentation-accent);
  color: var(--presentation-ink);
  font-size: 0.875rem;
  line-height: 1;
}

.floor-panel__filter-tag:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

/* Brak wyników */

.floor-panel__empty {
  padding: 1.5rem;
  border: 1px dashed #d9ddd3;
  border-radius: 0.75rem;
  background: #fafbf8;
  text-align: center;
}

.floor-panel__empty strong {
  display: block;
  margin-bottom: 0.5rem;
  color: #34452f;
  font-size: 0.875rem;
}

.floor-panel__empty p {
  margin: 0;
  color: #747970;
  font-size: 0.75rem;
  line-height: 1.6;
}

/* Animacja przechodzenia między widokami */

.floor-panel__content {
  min-height: 100%;
}

.panel-content-forward-enter-active,
.panel-content-forward-leave-active,
.panel-content-back-enter-active,
.panel-content-back-leave-active {
  transition:
    transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.16s ease;
}

.panel-content-forward-enter-from {
  transform: translateX(32px);
  opacity: 0;
}

.panel-content-forward-leave-to {
  transform: translateX(-16px);
  opacity: 0;
}

.panel-content-back-enter-from {
  transform: translateX(-32px);
  opacity: 0;
}

.panel-content-back-leave-to {
  transform: translateX(16px);
  opacity: 0;
}

.panel-content-forward-leave-active,
.panel-content-back-leave-active {
  position: absolute;
  top: 28px;
  right: 24px;
  left: 24px;
  min-height: 0;
}

.floor-panel__favorites-count {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.625rem;
  border: 1px solid #ebcece;
  border-radius: 999px;
  background: #f9eded;
  color: #975555;
  font-size: 0.6875rem;
  font-weight: 600;
  margin-bottom: 1rem;
  white-space: nowrap;
}

.floor-panel__favorites-count > span:first-child {
  color: #b65d5d;
  font-size: 0.875rem;
  line-height: 1;
}

.apartment-details__share-status {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.apartment-details__share-fallback {
  display: grid;
  gap: 0.375rem;
  margin-top: 0.5rem;
}

.apartment-details__share-fallback input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 0.5rem;
  font: inherit;
}

.floor-panel__comparison-limit {
  margin: 0 3rem 1rem 0;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  background: var(--presentation-tint);
  color: var(--presentation-ink);
  font-size: 0.75rem;
  line-height: 1.4;
}

.apartment-row__compare:disabled,
.apartment-details__compare:disabled {
  background: var(--presentation-surface);
  opacity: 0.55;
  cursor: not-allowed;
}

/* Dostępność i responsywność */

@media (prefers-reduced-motion: reduce) {
  .panel-content-forward-enter-active,
  .panel-content-forward-leave-active,
  .panel-content-back-enter-active,
  .panel-content-back-leave-active,
  .floor-panel__favorite,
  .apartment-row,
  .apartment-row__favorite {
    transition: none;
  }

  .apartment-row__favorite:hover {
    transform: none;
  }
}

@media (max-width: 767px) {
  .floor-panel {
    top: auto;
    right: 20px;
    bottom: 24px;
    left: 20px;
    width: auto;
    max-height: 66vh;
    border-radius: 14px;
  }

  .floor-panel__details,
  .apartment-details {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 479px) {
  .floor-panel {
    right: 12px;
    bottom: 12px;
    left: 12px;
    padding: 1.25rem 1rem;
  }

  .apartment-row__select {
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 0.375rem;
    padding: 0.625rem 0.75rem;
  }

  .apartment-row__favorite {
    flex-basis: 2.75rem;
    width: 2.75rem;
    height: 2.75rem;
    margin-right: 0.25rem;
  }

  .apartment-row__status {
    font-size: 0.625rem;
  }
}
</style>
