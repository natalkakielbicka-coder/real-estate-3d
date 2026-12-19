<script setup>
import { onBeforeUnmount, onMounted, ref, useId, watch, computed, nextTick } from 'vue'
import { buildings } from '../../data/buildings'
import {
  getRoomsLabel,
  formatFloorLabel,
  formatPrice,
  getApartmentsCountLabel,
  formatPricePerSquareMeter,
} from '../../utils/apartmentFormatters'
import { getAllApartments } from '../../utils/getAllApartments'
import { sortApartmentsByPricePerSquareMeter } from '../../utils/sortApartmentsByPricePerSquareMeter'
import { isApartmentSelectable } from '../../utils/isApartmentSelectable'
import { useApartmentSearch } from '../../composables/useApartmentSearch'
import { apartmentStatuses } from '../../constants/apartmentStatuses'

const props = defineProps({
  recentlyViewedIds: {
    type: Array,
    default: () => [],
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

const allApartments = getAllApartments(buildings)
const apartmentsById = new Map(allApartments.map((apartment) => [apartment.id, apartment]))

const recentlyViewedApartments = computed(() =>
  props.recentlyViewedIds.map((id) => apartmentsById.get(id)).filter(Boolean),
)

const emit = defineEmits([
  'select-apartment',
  'filter-results',
  'clear-filter-results',
  'clear-recently-viewed',
  'toggle-compare',
])

const isOpen = ref(false)
const showResults = ref(false)
const searchRef = ref(null)
const searchTriggerRef = ref(null)
const searchSubmitRef = ref(null)
const searchPanelId = useId()
const rangeErrorId = `${searchPanelId}-range-error`

const roomOptions = [1, 2, 3, 4]
const statusOptions = [
  {
    value: 'available',
    label: 'Dostępne',
  },
  {
    value: 'reserved',
    label: 'Zarezerwowane',
  },
]

const {
  selectedRooms,
  selectedStatuses,
  balcony,
  minArea,
  maxArea,
  minPrice,
  maxPrice,
  filteredApartments: apartmentsMatchingFilters,
  rangeError,
  areaRangeError,
  priceRangeError,
  toggleRoom,
  toggleStatus,
  resetFilters: resetSearchFilters,
} = useApartmentSearch(allApartments)

const resultSort = ref('default')

const favoritesOnly = ref(false)

const availableResultCount = computed(
  () => filteredApartments.value.filter((apartment) => apartment.status === 'available').length,
)

const filteredApartments = computed(() => {
  const apartments = apartmentsMatchingFilters.value

  if (!favoritesOnly.value) return apartments

  return apartments.filter((apartment) => props.favoriteIds.includes(apartment.id))
})

const sortedApartments = computed(() => {
  const apartments = filteredApartments.value

  if (resultSort.value === 'price-asc') {
    return [...apartments].sort((a, b) => a.price - b.price)
  }

  if (resultSort.value === 'price-desc') {
    return [...apartments].sort((a, b) => b.price - a.price)
  }

  if (resultSort.value === 'price-per-meter-asc') {
    return sortApartmentsByPricePerSquareMeter([...apartments])
  }

  if (resultSort.value === 'price-per-meter-desc') {
    return sortApartmentsByPricePerSquareMeter([...apartments], 'desc')
  }

  if (resultSort.value === 'floor-asc') {
    return [...apartments].sort((a, b) => a.floorNumber - b.floorNumber)
  }

  if (resultSort.value === 'area-asc') {
    return [...apartments].sort((a, b) => a.area - b.area)
  }

  if (resultSort.value === 'area-desc') {
    return [...apartments].sort((a, b) => b.area - a.area)
  }

  return apartments
})

const activeFilterCount = computed(() => {
  const hasValue = (value) => value !== '' && value != null

  return [
    selectedRooms.value.length > 0,
    selectedStatuses.value.length > 0,
    balcony.value !== 'any',
    favoritesOnly.value,
    hasValue(minArea.value) || hasValue(maxArea.value),
    hasValue(minPrice.value) || hasValue(maxPrice.value),
  ].filter(Boolean).length
})

const formatRangeSummary = (label, min, max, format) => {
  const limits = [
    min !== '' && min != null ? `od ${format(min)}` : '',
    max !== '' && max != null ? `do ${format(max)}` : '',
  ].filter(Boolean)

  return limits.length ? `${label} ${limits.join(' ')}` : ''
}

const formatRoomFilterLabel = (rooms) => (rooms === 4 ? '4+ pokoje' : getRoomsLabel(rooms))

const removeRoomFilter = async (rooms) => {
  toggleRoom(rooms)
  handleSubmit()

  await nextTick()
  if (isOpen.value) searchSubmitRef.value?.focus()
}

const removeStatusFilter = async (status) => {
  toggleStatus(status)
  handleSubmit()

  await nextTick()
  if (isOpen.value) searchSubmitRef.value?.focus()
}

const activeStatusOptions = computed(() =>
  statusOptions.filter(({ value }) => selectedStatuses.value.includes(value)),
)

const activeFilterSummary = computed(() =>
  [
    formatRangeSummary('Powierzchnia', minArea.value, maxArea.value, (area) => `${area} m²`),
    formatRangeSummary('Cena', minPrice.value, maxPrice.value, formatPrice),
  ].filter(Boolean),
)

watch(rangeError, (error) => {
  if (error) {
    showResults.value = false
    emit('clear-filter-results')
  }
})

const handleSubmit = () => {
  if (rangeError.value) {
    showResults.value = false
    return
  }

  showResults.value = true

  emit(
    'filter-results',
    filteredApartments.value.map((apartment) => apartment.id),
  )
}

const searchResultsRef = ref(null)

const submitSearchFromKeyboard = async () => {
  handleSubmit()
  await nextTick()

  searchResultsRef.value?.querySelector('button:not(:disabled)')?.focus()
}

const handleApartmentSelect = (apartment) => {
  emit('select-apartment', apartment)

  isOpen.value = false
  showResults.value = false
}

const resetFilters = async () => {
  resetSearchFilters()
  favoritesOnly.value = false
  resultSort.value = 'default'

  showResults.value = false

  emit('clear-filter-results')

  await nextTick()
  searchSubmitRef.value?.focus()
}

const clearPriceFilter = async () => {
  minPrice.value = ''
  maxPrice.value = ''

  if (showResults.value) handleSubmit()

  await nextTick()
  if (isOpen.value) searchSubmitRef.value?.focus()
}

const clearAreaFilter = async () => {
  minArea.value = ''
  maxArea.value = ''

  if (showResults.value) handleSubmit()

  await nextTick()
  if (isOpen.value) searchSubmitRef.value?.focus()
}

const clearBalconyFilter = async () => {
  balcony.value = 'any'

  if (showResults.value) handleSubmit()

  await nextTick()
  if (isOpen.value) searchSubmitRef.value?.focus()
}

const clearFavoritesFilter = async () => {
  favoritesOnly.value = false
  handleSubmit()

  await nextTick()
  if (isOpen.value) searchSubmitRef.value?.focus()
}

const openFavoriteSearch = async () => {
  resetSearchFilters()
  resultSort.value = 'default'
  favoritesOnly.value = true
  isOpen.value = true
  handleSubmit()

  await nextTick()
  if (isOpen.value) searchSubmitRef.value?.focus()
}

const recentHistoryCleared = ref(false)

watch(isOpen, (open) => {
  if (!open) recentHistoryCleared.value = false
})

const handleClearRecentlyViewed = () => {
  emit('clear-recently-viewed')
  recentHistoryCleared.value = true
  searchTriggerRef.value?.focus()
}

const closeSearchAndRestoreFocus = () => {
  isOpen.value = false
  searchTriggerRef.value?.focus()
}

const handleKeydown = (event) => {
  if (!isOpen.value || event.key !== 'Escape' || event.defaultPrevented) return
  if (!searchRef.value?.contains(document.activeElement)) return

  event.preventDefault()
  closeSearchAndRestoreFocus()
}

const handleClickOutside = (event) => {
  if (!searchRef.value?.contains(event.target)) {
    isOpen.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  document.addEventListener('pointerdown', handleClickOutside)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  document.removeEventListener('pointerdown', handleClickOutside)
})
</script>

<template>
  <div ref="searchRef" class="apartment-search">
    <button
      ref="searchTriggerRef"
      type="button"
      class="apartment-search__trigger"
      :class="{ 'apartment-search__trigger--active': isOpen }"
      :aria-expanded="isOpen"
      :aria-controls="searchPanelId"
      @click="isOpen = !isOpen"
    >
      Znajdź mieszkanie

      <span>
        {{ isOpen ? '×' : '⌕' }}
      </span>
    </button>

    <button
      v-if="!isOpen && favoriteIds.length"
      type="button"
      class="apartment-search__trigger apartment-search__favorites-shortcut"
      :aria-controls="searchPanelId"
      @click="openFavoriteSearch"
    >
      Ulubione ({{ favoriteIds.length }})
    </button>

    <Transition name="search-panel">
      <div v-show="isOpen" :id="searchPanelId" class="apartment-search__panel">
        <div class="apartment-search__heading">
          <div>
            <span>Wyszukiwarka</span>
            <strong>Znajdź mieszkanie</strong>
          </div>

          <button
            type="button"
            class="apartment-search__close floor-panel__close-focus"
            aria-label="Zamknij wyszukiwarkę"
            @click="closeSearchAndRestoreFocus"
          >
            ×
          </button>
        </div>

        <div class="apartment-search__section">
          <span class="apartment-search__label"> Liczba pokoi </span>

          <div class="apartment-search__options">
            <button
              v-for="rooms in roomOptions"
              :key="rooms"
              type="button"
              :class="{
                'apartment-search__option--active': selectedRooms.includes(rooms),
              }"
              :aria-pressed="selectedRooms.includes(rooms)"
              @click="toggleRoom(rooms)"
            >
              {{ rooms === 4 ? '4+' : rooms }}
            </button>
          </div>
        </div>

        <div class="apartment-search__section">
          <span class="apartment-search__label"> Powierzchnia </span>

          <div class="apartment-search__range">
            <label>
              <span>Od</span>

              <div>
                <input
                  v-model="minArea"
                  type="number"
                  min="0"
                  placeholder="30"
                  aria-label="Powierzchnia od"
                  :aria-invalid="areaRangeError ? true : undefined"
                  :aria-describedby="areaRangeError ? rangeErrorId : undefined"
                  @keydown.enter.prevent="submitSearchFromKeyboard"
                />

                <span>m²</span>
              </div>
            </label>

            <label>
              <span>Do</span>

              <div>
                <input
                  v-model="maxArea"
                  type="number"
                  min="0"
                  placeholder="80"
                  aria-label="Powierzchnia do"
                  :aria-invalid="areaRangeError ? true : undefined"
                  :aria-describedby="areaRangeError ? rangeErrorId : undefined"
                  @keydown.enter.prevent="submitSearchFromKeyboard"
                />

                <span>m²</span>
              </div>
            </label>
          </div>
        </div>

        <div class="apartment-search__section">
          <span class="apartment-search__label"> Cena </span>

          <div class="apartment-search__range">
            <label>
              <span>Od</span>

              <div>
                <input
                  v-model="minPrice"
                  type="number"
                  min="0"
                  step="10000"
                  placeholder="400000"
                  aria-label="Cena od"
                  :aria-invalid="!areaRangeError && priceRangeError ? true : undefined"
                  :aria-describedby="!areaRangeError && priceRangeError ? rangeErrorId : undefined"
                  @keydown.enter.prevent="submitSearchFromKeyboard"
                />

                <span>zł</span>
              </div>
            </label>

            <label>
              <span>Do</span>

              <div>
                <input
                  v-model="maxPrice"
                  type="number"
                  min="0"
                  step="10000"
                  placeholder="800000"
                  aria-label="Cena do"
                  :aria-invalid="!areaRangeError && priceRangeError ? true : undefined"
                  :aria-describedby="!areaRangeError && priceRangeError ? rangeErrorId : undefined"
                  @keydown.enter.prevent="submitSearchFromKeyboard"
                />

                <span>zł</span>
              </div>
            </label>
          </div>
        </div>

        <div class="apartment-search__section">
          <span class="apartment-search__label"> Status </span>

          <div class="apartment-search__options apartment-search__options--wide">
            <button
              v-for="status in statusOptions"
              :key="status.value"
              type="button"
              :class="{
                'apartment-search__option--active': selectedStatuses.includes(status.value),
              }"
              :aria-pressed="selectedStatuses.includes(status.value)"
              @click="toggleStatus(status.value)"
            >
              {{ status.label }}
            </button>
          </div>
        </div>

        <div class="apartment-search__section">
          <label class="apartment-search__sort">
            Balkon
            <select v-model="balcony">
              <option value="any">Dowolnie</option>
              <option value="with-balcony">Z balkonem</option>
              <option value="without-balcony">Bez balkonu</option>
            </select>
          </label>
        </div>

        <div class="apartment-search__section">
          <label>
            <input v-model="favoritesOnly" type="checkbox" />
            Tylko ulubione
          </label>
        </div>

        <div class="apartment-search__results" aria-live="polite" aria-atomic="true">
          <span>Znaleziono</span>

          <strong>
            {{ rangeError ? '—' : getApartmentsCountLabel(filteredApartments.length) }}
          </strong>
        </div>

        <p v-if="rangeError" :id="rangeErrorId" class="apartment-search__error" role="alert">
          {{ rangeError }}
        </p>

        <p v-if="activeFilterCount" class="apartment-search__meta">
          Aktywne filtry: {{ activeFilterCount }}
        </p>

        <button
          type="button"
          class="apartment-search__reset"
          :disabled="activeFilterCount === 0 && !showResults"
          @click="resetFilters"
        >
          Wyczyść filtry
        </button>

        <button
          v-if="minPrice !== '' || maxPrice !== ''"
          type="button"
          class="apartment-search__reset"
          @click="clearPriceFilter"
        >
          Usuń filtr ceny
        </button>

        <button
          v-if="minArea !== '' || maxArea !== ''"
          type="button"
          class="apartment-search__reset"
          @click="clearAreaFilter"
        >
          Usuń filtr powierzchni
        </button>

        <button
          v-if="balcony !== 'any'"
          type="button"
          class="apartment-search__reset"
          @click="clearBalconyFilter"
        >
          Usuń filtr balkonu
        </button>

        <button
          ref="searchSubmitRef"
          type="button"
          class="apartment-search__submit"
          :disabled="Boolean(rangeError)"
          @click="handleSubmit"
        >
          Pokaż mieszkania
          <span aria-hidden="true">{{ rangeError ? '→' : filteredApartments.length }}</span>
        </button>

        <div
          v-if="!showResults && recentlyViewedApartments.length"
          class="apartment-search__apartments"
        >
          <div class="apartment-search__recent-header">
            <h3 class="apartment-search__apartments-title">
              Ostatnio oglądane ({{ recentlyViewedApartments.length }})
            </h3>

            <button
              type="button"
              class="apartment-search__recent-clear"
              @click="handleClearRecentlyViewed"
            >
              Wyczyść historię
            </button>
          </div>

          <div role="status">
            <p v-if="recentHistoryCleared" class="apartment-search__meta">
              Wyczyszczono historię oglądania.
            </p>
          </div>

          <ul class="apartment-search__recent-list">
            <li v-for="apartment in recentlyViewedApartments" :key="apartment.id">
              <button
                type="button"
                class="apartment-search__recent-button"
                :disabled="!isApartmentSelectable(apartment)"
                @click="handleApartmentSelect(apartment)"
              >
                <strong>
                  <span>{{ apartment.number }}</span>
                  <span
                    v-if="favoriteIds.includes(apartment.id)"
                    role="img"
                    aria-label="W ulubionych"
                  >
                    ♥
                  </span>
                </strong>
                <span class="apartment-search__recent-floor">
                  {{ formatFloorLabel(apartment.floorNumber) }}
                </span>
                <span class="apartment-search__recent-price">
                  {{ formatPrice(apartment.price) }}
                </span>

                <span
                  v-if="apartmentStatuses[apartment.status]"
                  class="apartment-search__recent-status"
                >
                  <span
                    class="apartment-search__recent-status-dot"
                    :style="{ backgroundColor: apartmentStatuses[apartment.status].cssColor }"
                    aria-hidden="true"
                  ></span>
                  {{ apartmentStatuses[apartment.status].label }}
                </span>
              </button>
            </li>
          </ul>
        </div>

        <div v-if="showResults && !rangeError" class="apartment-search__apartments">
          <span v-if="filteredApartments.length" class="apartment-search__apartments-title">
            Pasujące mieszkania
          </span>

          <label v-if="filteredApartments.length > 1" class="apartment-search__sort">
            Sortuj wyniki
            <select v-model="resultSort" :disabled="sortedApartments.length < 2">
              <option value="default">Domyślnie</option>
              <option value="floor-asc">Od najniższego piętra</option>
              <option value="price-asc">Najniższa cena</option>
              <option value="price-desc">Najwyższa cena</option>
              <option value="price-per-meter-asc">Najniższa cena za m²</option>
              <option value="price-per-meter-desc">Najwyższa cena za m²</option>
              <option value="area-asc">Najmniejsza powierzchnia</option>
              <option value="area-desc">Największa powierzchnia</option>
            </select>
          </label>

          <p class="apartment-search__result-count" role="status" aria-atomic="true">
            <template v-if="showResults">
              Liczba wyników: <strong>{{ sortedApartments.length }}</strong>
            </template>
          </p>

          <p v-if="filteredApartments.length" class="apartment-search__available-count">
            Dostępne: <strong>{{ availableResultCount }}</strong> z {{ filteredApartments.length }}
          </p>

          <ul
            v-if="
              selectedRooms.length ||
              activeStatusOptions.length ||
              balcony !== 'any' ||
              favoritesOnly ||
              activeFilterSummary.length
            "
            class="apartment-search__filter-summary"
            aria-label="Aktywne filtry"
          >
            <li v-for="rooms in selectedRooms" :key="`rooms-${rooms}`">
              <button
                type="button"
                :aria-label="`Usuń filtr: ${formatRoomFilterLabel(rooms)}`"
                @click="removeRoomFilter(rooms)"
              >
                {{ formatRoomFilterLabel(rooms) }} <span aria-hidden="true">×</span>
              </button>
            </li>

            <li v-for="{ value, label } in activeStatusOptions" :key="`status-${value}`">
              <button
                type="button"
                :aria-label="`Usuń filtr: ${label}`"
                @click="removeStatusFilter(value)"
              >
                {{ label }} <span aria-hidden="true">×</span>
              </button>
            </li>

            <li v-if="balcony !== 'any'">
              <button type="button" aria-label="Usuń filtr balkonu" @click="clearBalconyFilter">
                {{ balcony === 'with-balcony' ? 'Z balkonem' : 'Bez balkonu' }}
                <span aria-hidden="true">×</span>
              </button>
            </li>

            <li v-if="favoritesOnly">
              <button
                type="button"
                aria-label="Usuń filtr Tylko ulubione"
                @click="clearFavoritesFilter"
              >
                Tylko ulubione <span aria-hidden="true">×</span>
              </button>
            </li>

            <li v-for="label in activeFilterSummary" :key="label">
              {{ label }}
            </li>
          </ul>

          <div v-if="filteredApartments.length" class="apartment-search__apartments-list">
            <div
              v-for="apartment in sortedApartments"
              :key="apartment.id"
              class="apartment-search__result-row"
            >
              <button
                type="button"
                class="apartment-search__apartment"
                :disabled="!isApartmentSelectable(apartment)"
                @click="handleApartmentSelect(apartment)"
              >
                <div>
                  <div class="apartment-search__result-heading">
                    <strong>{{ apartment.number }}</strong>

                    <span
                      v-if="favoriteIds.includes(apartment.id)"
                      class="apartment-search__favorite-marker"
                      role="img"
                      aria-label="W ulubionych"
                    >
                      ♥
                    </span>
                  </div>

                  <span class="apartment-search__meta">
                    {{ getRoomsLabel(apartment.rooms) }} · {{ apartment.area }} m²

                    <span class="apartment-search__price">
                      {{ formatPrice(apartment.price) }}
                    </span>

                    <span class="apartment-search__price-per-meter">
                      {{ formatPricePerSquareMeter(apartment.price, apartment.area) }}
                    </span>
                  </span>
                </div>

                <span class="apartment-search__result-labels">
                  <span class="apartment-search__floor">
                    {{ formatFloorLabel(apartment.floorNumber) }}
                  </span>

                  <span
                    v-if="typeof apartment.balcony === 'boolean'"
                    class="apartment-search__balcony"
                  >
                    {{ apartment.balcony ? 'Balkon' : 'Bez balkonu' }}
                  </span>

                  <span
                    v-if="apartmentStatuses[apartment.status]"
                    class="apartment-search__recent-status"
                  >
                    <span
                      class="apartment-search__recent-status-dot"
                      :style="{ backgroundColor: apartmentStatuses[apartment.status].cssColor }"
                      aria-hidden="true"
                    ></span>
                    {{ apartmentStatuses[apartment.status].label }}
                  </span>
                </span>
              </button>

              <button
                v-if="isApartmentSelectable(apartment)"
                type="button"
                class="apartment-search__compare"
                :aria-pressed="comparedApartmentIds.includes(apartment.id)"
                :aria-label="`Porównaj mieszkanie ${apartment.number}`"
                :disabled="isComparisonFull && !comparedApartmentIds.includes(apartment.id)"
                @click="emit('toggle-compare', apartment.id)"
              >
                {{ comparedApartmentIds.includes(apartment.id) ? 'W porównaniu' : 'Porównaj' }}
              </button>
            </div>
          </div>

          <div v-else class="apartment-search__empty">
            <template v-if="favoritesOnly && favoriteIds.length === 0">
              <p>Nie masz jeszcze ulubionych mieszkań.</p>

              <button
                type="button"
                class="apartment-search__empty-reset"
                @click="clearFavoritesFilter"
              >
                Szukaj we wszystkich mieszkaniach
              </button>
            </template>

            <template v-else>
              <p>Brak mieszkań spełniających wybrane kryteria.</p>

              <button type="button" class="apartment-search__empty-reset" @click="resetFilters">
                Wyczyść filtry i wróć do wyszukiwania
              </button>
            </template>
          </div>

          <button type="button" class="apartment-search__empty-reset" @click="resetFilters">
            Wyczyść filtry
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.apartment-search {
  position: relative;
  z-index: 50;
}

.apartment-search__trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  margin-top: 7px;
  padding: 0.5rem 0.875rem;
  border: 1px solid var(--presentation-primary);
  border-radius: 0.625rem;
  background: var(--presentation-primary);
  color: var(--presentation-surface);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.apartment-search__favorites-shortcut {
  margin-inline-start: 0.5rem;
}

.apartment-search__trigger:hover {
  background: var(--presentation-ink);
}

.apartment-search__trigger--active,
.apartment-search__trigger--active:hover {
  background: var(--presentation-accent);
  color: var(--presentation-ink);
}

.apartment-search__trigger:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

.apartment-search__trigger span {
  font-size: 1rem;
}

.apartment-search__panel {
  position: absolute;
  top: calc(100% + 10px);
  left: 0;
  z-index: 100;
  width: 310px;
  padding: 1.25rem;
  border: 1px solid color-mix(in srgb, var(--presentation-primary) 20%, var(--presentation-tint));
  border-radius: 0.875rem;
  background: var(--presentation-surface);
  box-shadow: 0 1.25rem 3rem rgb(68 35 79 / 18%);
}

.apartment-search__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.125rem;
  padding-bottom: 0.875rem;
  border-bottom: 1px solid var(--presentation-tint);
}

.apartment-search__heading > div {
  display: grid;
  gap: 0.25rem;
}

.apartment-search__heading span {
  color: var(--presentation-primary);
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.apartment-search__heading strong {
  color: var(--presentation-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.375rem;
  font-weight: 400;
  line-height: 1.15;
}

.apartment-search__close {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--presentation-accent);
  color: var(--presentation-ink);
  font: inherit;
  font-size: 1.125rem;
  cursor: pointer;
}

.apartment-search__close:hover {
  background: var(--presentation-tint);
}

.apartment-search__close:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

.apartment-search__section + .apartment-search__section {
  margin-top: 18px;
}

.apartment-search__label {
  display: block;
  margin-bottom: 8px;
  color: #83877e;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.apartment-search__options {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.apartment-search__options--wide {
  grid-template-columns: repeat(2, 1fr);
}

.apartment-search__options button {
  min-height: 2.375rem;
  border: 1px solid #cdbbc9;
  border-radius: 0.5rem;
  background: var(--presentation-surface);
  color: var(--presentation-ink);
  font: inherit;
  font-size: 0.75rem;
  cursor: pointer;
}

.apartment-search__options button:hover {
  border-color: var(--presentation-primary);
  background: var(--presentation-tint);
}

.apartment-search__options button[aria-pressed='true'] {
  border-color: var(--presentation-primary);
  background: var(--presentation-accent);
  color: var(--presentation-ink);
  font-weight: 600;
}

.apartment-search__submit {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-top: 22px;
  padding: 12px 14px;
  border: 0;
  border-radius: 9px;
  background: var(--presentation-primary);
  color: var(--presentation-surface);
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

.apartment-search__submit span {
  font-size: 16px;
}

.search-panel-enter-active,
.search-panel-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.25s ease;
}

.search-panel-enter-from,
.search-panel-leave-to {
  transform: translateY(-8px);
  opacity: 0;
}

.apartment-search__results {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.375rem 0.75rem;
  margin-top: 1rem;
  padding: 0.625rem 0.75rem;
  border-radius: 0.625rem;
  background: var(--presentation-tint);
  color: var(--presentation-ink);
  font-size: 0.75rem;
}

.apartment-search__results span {
  color: #8b8f86;
  font-size: 9px;
}

.apartment-search__results strong {
  color: var(--presentation-primary);
  font-size: 0.9375rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.apartment-search__apartments {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid #ebe7df;
}

.apartment-search__apartments-list {
  gap: 0.5rem;
  display: flex;
  flex-direction: column;
}

.apartment-search__result-row {
  display: grid;
  gap: 0.375rem;
  min-width: 0;
}

.apartment-search__compare {
  justify-self: end;
  min-height: 2.25rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--presentation-primary);
  border-radius: 0.5rem;
  background: var(--presentation-surface);
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.apartment-search__compare:hover:not(:disabled) {
  background: var(--presentation-tint);
}

.apartment-search__compare[aria-pressed='true'] {
  background: var(--presentation-accent);
  color: var(--presentation-ink);
}

.apartment-search__compare:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.apartment-search__compare:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.apartment-search__apartments-title {
  display: block;
  margin-bottom: 10px;
  color: #83877e;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.apartment-search__recent-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.375rem 0.75rem;
  margin-bottom: 0.625rem;
}

.apartment-search__recent-header .apartment-search__apartments-title {
  margin: 0;
}

.apartment-search__recent-clear {
  padding: 0.25rem 0;
  border: 0;
  background: transparent;
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  text-decoration: underline;
  text-underline-offset: 0.1875rem;
  cursor: pointer;
}

.apartment-search__recent-clear:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.apartment-search__recent-list {
  display: grid;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.apartment-search__recent-button {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.375rem 0.75rem;
  width: 100%;
  min-height: 2.25rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid transparent;
  border-radius: 0.5rem;
  background: var(--presentation-tint);
  color: var(--presentation-ink);
  font: inherit;
  font-size: 0.75rem;
  text-align: left;
  cursor: pointer;
}

.apartment-search__recent-button:hover:not(:disabled) {
  border-color: var(--presentation-primary);
  background: var(--presentation-surface);
}

.apartment-search__recent-button:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.apartment-search__recent-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.apartment-search__recent-status {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.1875rem 0.5rem;
  border-radius: 999px;
  background: var(--presentation-surface);
  color: var(--presentation-ink);
  font-size: 0.6875rem;
  font-weight: 600;
}

.apartment-search__recent-status-dot {
  flex: 0 0 0.5rem;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
}

.apartment-search__recent-button:disabled .apartment-search__recent-status {
  font-weight: 700;
}

.apartment-search__recent-list strong {
  color: var(--presentation-primary);
}

.apartment-search__apartment {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #e3d4df;
  border-radius: 0.625rem;
  background: var(--presentation-surface);
  color: var(--presentation-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.apartment-search__apartment:hover:not(:disabled) {
  border-color: var(--presentation-primary);
  background: var(--presentation-tint);
}

.apartment-search__apartment:focus-visible {
  border-color: var(--presentation-primary);
  background: var(--presentation-tint);
  outline: 2px solid var(--presentation-primary);
  outline-offset: -2px;
}

.apartment-search__apartment:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.apartment-search__apartment strong {
  display: block;
  margin-bottom: 0.25rem;
  color: var(--presentation-primary);
  font-size: 0.9375rem;
}

.apartment-search__result-heading {
  display: flex;
  align-items: baseline;
  gap: 0.375rem;
}

.apartment-search__favorite-marker {
  color: var(--presentation-primary);
  font-size: 0.875rem;
  line-height: 1;
}

.floor-panel__favorite[aria-pressed='true'] {
  color: var(--presentation-primary);
}

.apartment-search__meta {
  display: block;
  font-size: 0.75rem;
  line-height: 1.4;
}

.apartment-search__price {
  display: block;
  margin-top: 0.25rem;
  color: var(--presentation-primary);
  font-size: 0.875rem;
  font-weight: 700;
}

.apartment-search__floor {
  flex-shrink: 0;
  padding: 0.1875rem 0.5rem;
  border-radius: 999px;
  background: var(--presentation-tint);
  color: var(--presentation-primary);
  font-size: 0.6875rem;
  font-weight: 600;
  white-space: nowrap;
}

.apartment-search__balcony {
  box-sizing: border-box;
  max-width: 100%;
  padding: 0.1875rem 0.5rem;
  border-radius: 999px;
  background: var(--presentation-tint);
  color: var(--presentation-ink);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.apartment-search__range {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.apartment-search__range label {
  display: grid;
  gap: 5px;
}

.apartment-search__range label > span,
.apartment-search__range label > div > span {
  color: var(--presentation-ink);
  font-size: 0.6875rem;
}

.apartment-search__range label > div {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  min-height: 2.375rem;
  padding: 0 0.625rem;
  border: 1px solid #cdbbc9;
  border-radius: 0.5rem;
  background: var(--presentation-surface);
}

.apartment-search__range label > div:focus-within {
  border-color: var(--presentation-primary);
  outline: 2px solid var(--presentation-primary);
  outline-offset: 1px;
}

.apartment-search__range input {
  min-width: 0;
  width: 100%;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--presentation-ink);
  font: inherit;
  font-size: 0.75rem;
}

.apartment-search__range label > div > span {
  flex-shrink: 0;
}

.apartment-search__meta {
  display: block;
  color: #8a8e85;
  font-size: 9px;
  line-height: 1.3;
}

.apartment-search__reset {
  display: block;
  margin-top: 10px;
  margin-left: auto;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--presentation-primary);
  font: inherit;
  font-size: 9px;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.apartment-search__reset:hover:not(:disabled) {
  color: var(--presentation-ink);
}

.apartment-search__reset:disabled {
  opacity: 0.5;
  cursor: default;
}

.apartment-search__error {
  margin: 1rem 0 0;
  padding: 0.75rem 0.875rem;
  border: 1px solid #e9b7b7;
  border-radius: 0.5rem;
  background: #fff3f3;
  color: #a33a3a;
  font-size: 0.75rem;
  line-height: 1.5;
}

.apartment-search__submit:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.apartment-search__options button:focus-visible,
.apartment-search__submit:focus-visible,
.apartment-search__reset:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.apartment-search__sort {
  display: grid;
  gap: 0.375rem;
  margin-bottom: 0.75rem;
  color: var(--presentation-primary);
  font-size: 0.75rem;
  font-weight: 600;
}

.apartment-search__sort select {
  width: 100%;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid #b99bb3;
  border-radius: 0.5rem;
  background: var(--presentation-surface);
  color: var(--presentation-ink);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}

.apartment-search__sort select:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

.apartment-search__result-labels {
  display: grid;
  justify-items: end;
  gap: 0.375rem;
}

.apartment-search__price-per-meter {
  display: block;
  margin-top: 0.125rem;
  color: #65556a;
  font-size: 0.6875rem;
}

.apartment-search__price,
.apartment-search__price-per-meter,
.apartment-search__recent-price {
  font-variant-numeric: tabular-nums;
}

.apartment-search__result-count {
  margin: 0 0 0.5rem;
  font-size: 0.875rem;
}

.apartment-search__result-count:empty {
  margin: 0;
}

.apartment-search__available-count {
  margin: 0 0 0.75rem;
  color: var(--presentation-ink);
  font-size: 0.75rem;
  line-height: 1.4;
}

.apartment-search__available-count strong {
  color: var(--presentation-primary);
  font-variant-numeric: tabular-nums;
}

.apartment-search__empty {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid #e4d8f1;
  border-radius: 0.75rem;
  background: #f7f2fc;
  color: #44295d;
}

.apartment-search__empty p {
  margin: 0;
}

.apartment-search__empty-reset {
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  border: 1px solid currentColor;
  border-radius: 0.5rem;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.apartment-search__empty-reset:hover {
  background: #ede3f7;
}

.apartment-search__empty-reset:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}

.floor-panel__close-focus:focus-visible {
  outline: 2px solid var(--presentation-primary, #5f3478);
  outline-offset: 3px;
}

.apartment-search__filter-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin: 0 0 0.75rem;
  padding: 0;
  list-style: none;
}

.apartment-search__filter-summary li {
  box-sizing: border-box;
  max-width: 100%;
  padding: 0.25rem 0.5rem;
  border-radius: 0.5rem;
  background: var(--presentation-tint);
  color: var(--presentation-ink);
  font-size: 0.75rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.apartment-search__filter-summary li:has(> button) {
  padding: 0;
  background: transparent;
}

.apartment-search__filter-summary button {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: 2.25rem;
  max-width: 100%;
  padding: 0.25rem 0.625rem;
  border: 1px solid var(--presentation-primary);
  border-radius: 0.5rem;
  background: var(--presentation-tint);
  color: var(--presentation-ink);
  font: inherit;
  cursor: pointer;
}

.apartment-search__filter-summary button:hover {
  background: var(--presentation-accent);
}

.apartment-search__filter-summary button:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

@media (max-width: 767px) {
  .apartment-search {
    position: static;
  }

  .apartment-search__panel {
    top: calc(100% + 8px);
    right: 12px;
    left: 12px;
    width: auto;
  }
}

@media (max-height: 800px) {
  .apartment-search__panel {
    box-sizing: border-box;
    max-height: 55vh;
    max-height: 55dvh;
    overflow-y: auto;
  }

  .apartment-search__apartments-list {
    max-height: none;
    overflow-y: visible;
  }
}

@media (max-width: 479px) {
  .apartment-search__recent-button {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: center;
    gap: 0.375rem 0.5rem;
    padding: 0.625rem;
  }

  .apartment-search__recent-button strong {
    font-size: 0.875rem;
  }

  .apartment-search__recent-floor {
    justify-self: end;
    text-align: right;
  }

  .apartment-search__recent-price {
    color: var(--presentation-primary);
    font-weight: 700;
  }

  .apartment-search__recent-status {
    justify-self: end;
    max-width: 100%;
    padding-inline: 0.375rem;
    overflow-wrap: anywhere;
  }

  .apartment-search__sort {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.25rem;
  }

  .apartment-search__sort select {
    max-width: 100%;
    font-size: 1rem;
  }

  .apartment-search__results {
    gap: 0.25rem 0.5rem;
    padding-inline: 0.625rem;
  }

  .apartment-search__apartment {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
  }

  .apartment-search__result-labels {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }

  .apartment-search__submit {
    gap: 0.5rem;
    text-align: start;
  }

  .apartment-search__submit > span {
    flex-shrink: 0;
    min-width: 1.75rem;
    padding: 0.125rem 0.375rem;
    border-radius: 999px;
    background: var(--presentation-surface);
    color: var(--presentation-primary);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
}
</style>
