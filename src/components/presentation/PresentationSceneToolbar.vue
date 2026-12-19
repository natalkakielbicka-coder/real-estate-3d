<script setup>
import PresentationFloorSelector from './PresentationFloorSelector.vue'
import PresentationApartmentSearch from './PresentationApartmentSearch.vue'
import StatusLegend from './StatusLegend.vue'

defineProps({
  selectedFloor: {
    type: Object,
    default: null,
  },
  recentlyViewedIds: {
    type: Array,
    default: () => [],
  },
  comparisonCount: {
    type: Number,
    default: 0,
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

defineEmits([
  'select-floor',
  'select-apartment',
  'filter-results',
  'clear-filter-results',
  'open-comparison',
  'clear-comparison',
  'clear-recently-viewed',
  'toggle-compare',
])
</script>

<template>
  <div class="scene-toolbar">
    <div class="scene-toolbar__left">
      <div class="scene-toolbar__mode">
        <span class="scene-toolbar__icon">◇</span>

        <div>
          <strong>Interaktywny model</strong>
          <span>Wybierz kondygnację lub kliknij budynek</span>
        </div>
      </div>

      <PresentationFloorSelector
        :selected-floor="selectedFloor"
        @select-floor="$emit('select-floor', $event)"
      />
    </div>

    <div class="scene-toolbar__right">
      <PresentationApartmentSearch
        :recently-viewed-ids="recentlyViewedIds"
        :favorite-ids="favoriteIds"
        :compared-apartment-ids="comparedApartmentIds"
        :is-comparison-full="isComparisonFull"
        @clear-recently-viewed="$emit('clear-recently-viewed')"
        @select-apartment="$emit('select-apartment', $event)"
        @filter-results="$emit('filter-results', $event)"
        @clear-filter-results="$emit('clear-filter-results')"
        @toggle-compare="$emit('toggle-compare', $event)"
      />

      <div class="scene-toolbar__comparison">
        <button
          type="button"
          class="scene-toolbar__compare"
          :disabled="comparisonCount < 2"
          aria-haspopup="dialog"
          @click="$emit('open-comparison', $event)"
        >
          Porównaj
          <span class="scene-toolbar__compare-count">{{ comparisonCount }}</span>
        </button>

        <button
          v-if="comparisonCount > 0"
          type="button"
          class="scene-toolbar__comparison-clear"
          aria-label="Wyczyść porównanie"
          @click="$emit('clear-comparison', $event)"
        >
          Wyczyść
        </button>

        <p v-if="comparisonCount === 1" class="scene-toolbar__comparison-hint">
          Dodaj jeszcze jedno mieszkanie, aby rozpocząć porównanie.
        </p>

        <span class="scene-toolbar__comparison-status" role="status">
          Wybrane mieszkania do porównania: {{ comparisonCount }}.
          <template v-if="comparisonCount === 1">Dodaj jeszcze jedno mieszkanie.</template>
        </span>
      </div>

      <StatusLegend />
    </div>
  </div>
</template>
<style scoped>
.scene-toolbar {
  position: relative;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  min-height: 56px;
  padding: 0.625rem 1rem;
  border-bottom: 1px solid var(--presentation-tint);
  background: var(--presentation-surface);
}

.scene-toolbar__left,
.scene-toolbar__right {
  display: flex;
  align-items: center;
}

.scene-toolbar__left {
  gap: 20px;
  min-width: 0;
}

.scene-toolbar__right {
  gap: 16px;
  flex-shrink: 0;
}

.scene-toolbar__mode {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-shrink: 0;
}

.scene-toolbar__mode > div {
  display: grid;
  gap: 1px;
}

.scene-toolbar__mode strong {
  color: var(--presentation-primary);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.2;
}

.scene-toolbar__mode span:last-child {
  color: var(--presentation-ink);
  font-size: 0.625rem;
  line-height: 1.2;
  white-space: nowrap;
}

.scene-toolbar__icon {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 7px;
  background: var(--presentation-accent);
  color: var(--presentation-primary);
  font-size: 13px;
}

.scene-toolbar__comparison {
  position: relative;
  flex-shrink: 0;
}

.scene-toolbar__compare {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: 2.75rem;
  padding: 0.375rem 0.625rem;
  border: 1px solid #b99bb3;
  border-radius: 0.625rem;
  background: var(--presentation-surface);
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}

.scene-toolbar__compare-count {
  min-width: 1.25rem;
  padding: 0.125rem 0.25rem;
  border-radius: 999px;
  background: var(--presentation-accent);
  color: var(--presentation-ink);
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.scene-toolbar__comparison-hint {
  max-width: 12rem;
  margin: 0.375rem 0 0;
  color: var(--presentation-ink);
  font-size: 0.6875rem;
  line-height: 1.4;
}

.scene-toolbar__comparison-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.scene-toolbar__comparison-clear {
  min-height: 2.75rem;
  margin-inline-start: 0.375rem;
  padding: 0.375rem;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.75rem;
  text-decoration: underline;
  text-underline-offset: 0.1875rem;
  cursor: pointer;
}

.scene-toolbar__comparison-clear:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 2px;
}

@media (max-width: 1199px) {
  .scene-toolbar__left {
    gap: 14px;
  }

  .scene-toolbar__right {
    gap: 12px;
  }

  .scene-toolbar__mode span:last-child {
    display: none;
  }
}

@media (max-width: 991px) {
  .scene-toolbar {
    flex-direction: column;
    gap: 10px;
  }

  .scene-toolbar__left,
  .scene-toolbar__right {
    width: 100%;
    justify-content: space-between;
  }

  .scene-toolbar__right {
    padding-top: 8px;
    border-top: 1px solid var(--presentation-tint);
  }
}

@media (max-width: 767px) {
  .scene-toolbar {
    gap: 10px;
    min-height: auto;
    padding: 10px 12px;
  }

  .scene-toolbar__mode {
    display: none;
  }

  .scene-toolbar__left {
    overflow-x: auto;
  }
}

@media (max-width: 479px) {
  .scene-toolbar__right {
    flex-wrap: wrap;
  }
}
</style>
