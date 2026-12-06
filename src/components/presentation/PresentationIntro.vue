<script setup>
defineEmits(['reset'])
</script>

<template>
  <section class="presentation-intro">
    <div class="presentation-intro__content">
      <span class="presentation-intro__eyebrow">Odkryj swoją przestrzeń</span>
      <h1>Prezentacja 3D</h1>
      <p>
        Zobacz inwestycję z każdej strony i wybierz wymarzone mieszkanie na interaktywnym modelu
        osiedla.
      </p>
    </div>

    <div class="presentation-intro__aside">
      <span class="presentation-intro__accent">
        Więcej
        <br />
        niż mieszkanie
      </span>

      <button type="button" class="presentation-intro__reset" @click="$emit('reset')">
        <span>↻</span>
        Resetuj widok
      </button>
    </div>
  </section>
</template>

<style scoped>
.presentation-intro {
  position: relative;
  right: 0;
  left: 0;
  z-index: 12;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 48px;
  min-height: 220px;
  padding: 38px 48px 32px;
  border-bottom: 1px solid var(--presentation-tint);
  background: linear-gradient(
    110deg,
    var(--presentation-surface) 45%,
    var(--presentation-tint) 82%,
    var(--presentation-accent) 100%
  );
}

.presentation-intro__content {
  max-width: 680px;
}

.presentation-intro__eyebrow {
  display: block;
  margin-bottom: 12px;
  color: var(--presentation-primary);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.presentation-intro h1 {
  margin: 0;
  color: var(--presentation-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(2.25rem, 5vw, 4.4rem);
  font-weight: 400;
  line-height: 1.05;
  letter-spacing: -0.035em;
}

.presentation-intro p {
  max-width: 560px;
  margin: 20px 0 0;
  color: var(--presentation-ink);
  font-size: 1rem;
  line-height: 1.7;
}

.presentation-intro__aside {
  display: flex;
  align-items: flex-end;
  gap: 36px;
}

.presentation-intro__accent {
  color: var(--presentation-primary);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 25px;
  font-style: italic;
  line-height: 1.05;
  text-align: right;
  transform: rotate(-5deg);
}

.presentation-intro__reset {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 0.625rem 0.875rem;
  border: 1px solid var(--presentation-primary);
  border-radius: 0.625rem;
  background: var(--presentation-surface);
  color: var(--presentation-primary);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

.presentation-intro__reset span {
  font-size: 1rem;
}

.presentation-intro__reset:hover {
  background: var(--presentation-accent);
}

.presentation-intro__reset:focus-visible {
  outline: 2px solid var(--presentation-primary);
  outline-offset: 3px;
}

@media (max-width: 767px) {
  .presentation-intro {
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    min-height: 0;
    padding: 1.5rem 1rem;
  }

  .presentation-intro h1 {
    font-size: clamp(2rem, 8vw, 2.75rem);
  }

  .presentation-intro p {
    margin-top: 0.75rem;
    font-size: 0.9375rem;
    line-height: 1.5;
  }

  .presentation-intro__aside {
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .presentation-intro__accent {
    font-size: 1.125rem;
  }
}
</style>
