<script setup>
import { apartmentStatuses } from '../../constants/apartmentStatuses'

const legendItems = Object.entries(apartmentStatuses).map(([status, config]) => ({
  status,
  label: config.label,
  color: config.cssColor,
}))
</script>

<template>
  <ul class="status-legend" aria-label="Legenda statusów mieszkań">
    <li
      v-for="item in legendItems"
      :key="item.status"
      class="status-legend__item"
      :data-status="item.status"
    >
      <i class="status-legend__dot" :style="{ background: item.color }" aria-hidden="true"></i>
      {{ item.label }}
    </li>
  </ul>
</template>

<style scoped>
.status-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.status-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.25rem 0.5rem;
  border-radius: 999px;
  background: var(--presentation-tint);
  color: var(--presentation-ink);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;
}

.status-legend__dot {
  width: 0.5rem;
  height: 0.5rem;
  flex-shrink: 0;
  border-radius: 50%;
}

@media (max-width: 767px) {
  .status-legend {
    gap: 0.25rem;
  }

  .status-legend__item {
    padding: 0.1875rem 0.375rem;
    font-size: 0.6875rem;
  }
}
</style>
