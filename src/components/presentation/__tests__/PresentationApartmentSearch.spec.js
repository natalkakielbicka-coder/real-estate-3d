import { afterEach, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import PresentationApartmentSearch from '../PresentationApartmentSearch.vue'

enableAutoUnmount(afterEach)

it('clears previous search results when the price range becomes invalid', async () => {
  const wrapper = mount(PresentationApartmentSearch)

  await wrapper.get('.apartment-search__trigger').trigger('click')

  const submit = wrapper.get('.apartment-search__submit')
  await submit.trigger('click')

  expect(wrapper.emitted('filter-results')).toHaveLength(1)
  expect(wrapper.find('.apartment-search__apartments').exists()).toBe(true)
  expect(wrapper.emitted('clear-filter-results')).toBeUndefined()

  await wrapper.get('input[placeholder="400000"]').setValue('800000')
  await wrapper.get('input[placeholder="800000"]').setValue('400000')

  expect(wrapper.get('[role="alert"]').text()).toContain('Minimalna cena')
  expect(submit.element.disabled).toBe(true)
  expect(wrapper.find('.apartment-search__apartments').exists()).toBe(false)
  expect(wrapper.emitted('clear-filter-results')).toHaveLength(1)

  await wrapper.get('input[placeholder="800000"]').setValue('900000')

  expect(submit.element.disabled).toBe(false)
  expect(wrapper.find('.apartment-search__apartments').exists()).toBe(false)
  expect(wrapper.emitted('filter-results')).toHaveLength(1)
})

it('exposes the search panel state and its relationship to the toggle', async () => {
  const wrapper = mount(PresentationApartmentSearch)
  const trigger = wrapper.get('.apartment-search__trigger')
  const panel = wrapper.get('.apartment-search__panel')

  const panelId = panel.attributes('id')
  expect(panelId).toBeTruthy()
  expect(trigger.attributes('aria-controls')).toBe(panelId)
  expect(trigger.attributes('aria-expanded')).toBe('false')
  expect(panel.element.style.display).toBe('none')

  await trigger.trigger('click')

  expect(trigger.attributes('aria-expanded')).toBe('true')
  expect(panel.element.style.display).not.toBe('none')

  await trigger.trigger('click')

  expect(trigger.attributes('aria-expanded')).toBe('false')
  expect(panel.element.style.display).toBe('none')
})

it('returns focus to the search toggle when Escape closes the panel', async () => {
  const wrapper = mount(PresentationApartmentSearch, { attachTo: document.body })
  const trigger = wrapper.get('.apartment-search__trigger')

  await trigger.trigger('click')

  const priceInput = wrapper.get('input[placeholder="400000"]')
  priceInput.element.focus()
  expect(document.activeElement).toBe(priceInput.element)

  await priceInput.trigger('keydown', { key: 'Escape' })

  expect(trigger.attributes('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(trigger.element)
})

it('returns focus to the search toggle when the close button is clicked', async () => {
  const wrapper = mount(PresentationApartmentSearch, { attachTo: document.body })
  const trigger = wrapper.get('.apartment-search__trigger')

  await trigger.trigger('click')

  const closeButton = wrapper.get('[aria-label="Zamknij wyszukiwarkę"]')
  closeButton.element.focus()

  expect(trigger.attributes('aria-expanded')).toBe('true')
  expect(document.activeElement).toBe(closeButton.element)

  await closeButton.trigger('click')

  expect(trigger.attributes('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(trigger.element)
})

it('updates the pressed state when toggling and clearing search filters', async () => {
  const wrapper = mount(PresentationApartmentSearch)
  await wrapper.get('.apartment-search__trigger').trigger('click')

  const room = wrapper.get('.apartment-search__options button')
  const status = wrapper.get('.apartment-search__options--wide button')

  expect(room.attributes('aria-pressed')).toBe('false')
  expect(status.attributes('aria-pressed')).toBe('false')

  await room.trigger('click')
  await status.trigger('click')

  expect(room.attributes('aria-pressed')).toBe('true')
  expect(status.attributes('aria-pressed')).toBe('true')

  await room.trigger('click')
  expect(room.attributes('aria-pressed')).toBe('false')
  expect(status.attributes('aria-pressed')).toBe('true')

  await room.trigger('click')
  await wrapper.get('.apartment-search__reset').trigger('click')

  expect(room.attributes('aria-pressed')).toBe('false')
  expect(status.attributes('aria-pressed')).toBe('false')
})

it.each(['30', '80', '400000', '800000'])(
  'submits a valid search with Enter in the field with placeholder %s',
  async (placeholder) => {
    const wrapper = mount(PresentationApartmentSearch)
    await wrapper.get('.apartment-search__trigger').trigger('click')

    const input = wrapper.get(`input[placeholder="${placeholder}"]`)
    await input.setValue(placeholder)

    expect(wrapper.emitted('filter-results')).toBeUndefined()

    await input.trigger('keydown', { key: 'Enter' })

    const results = wrapper.emitted('filter-results')
    expect(results).toHaveLength(1)
    expect(results[0][0]).toContain('A-0-1')
    expect(wrapper.find('.apartment-search__apartments').exists()).toBe(true)
  },
)

it('does not submit an invalid price range with Enter', async () => {
  const wrapper = mount(PresentationApartmentSearch)
  await wrapper.get('.apartment-search__trigger').trigger('click')

  const minPrice = wrapper.get('input[placeholder="400000"]')
  const maxPrice = wrapper.get('input[placeholder="800000"]')
  await minPrice.setValue('800000')
  await maxPrice.setValue('400000')

  await maxPrice.trigger('keydown', { key: 'Enter' })

  expect(wrapper.get('[role="alert"]').text()).toContain('Minimalna cena')
  expect(wrapper.emitted('filter-results')).toBeUndefined()
  expect(wrapper.find('.apartment-search__apartments').exists()).toBe(false)
})

it('preserves focus on an outside control when the search closes', async () => {
  const outsideButton = document.createElement('button')
  document.body.append(outsideButton)

  try {
    const wrapper = mount(PresentationApartmentSearch, { attachTo: document.body })
    const trigger = wrapper.get('.apartment-search__trigger')
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')

    outsideButton.focus()
    outsideButton.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    outsideButton.click()
    await wrapper.vm.$nextTick()

    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(outsideButton)
  } finally {
    outsideButton.remove()
  }
})

it('shows the formatted PLN price on the apartment search result', async () => {
  const wrapper = mount(PresentationApartmentSearch)
  await wrapper.get('.apartment-search__trigger').trigger('click')
  await wrapper.get('.apartment-search__submit').trigger('click')

  const firstResult = wrapper.get('.apartment-search__apartment')
  expect(firstResult.get('strong').text()).toBe('0.1')
  expect(firstResult.get('.apartment-search__meta').text()).toContain('475\u00a0000\u00a0zł')
})

it.each([
  ['30', 'Powierzchnia od'],
  ['80', 'Powierzchnia do'],
  ['400000', 'Cena od'],
  ['800000', 'Cena do'],
])('names the range input with placeholder %s as %s', async (placeholder, name) => {
  const wrapper = mount(PresentationApartmentSearch)
  await wrapper.get('.apartment-search__trigger').trigger('click')

  const input = wrapper.get(`input[type="number"][placeholder="${placeholder}"]`)

  expect(input.attributes('aria-label')).toBe(name)
})

it.each([
  ['Powierzchnia', 'Cena', '80', '30', '90', 'Minimalna powierzchnia'],
  ['Cena', 'Powierzchnia', '800000', '400000', '900000', 'Minimalna cena'],
])(
  'associates an invalid %s range with its error message',
  async (field, otherField, min, max, correctedMax, message) => {
    const wrapper = mount(PresentationApartmentSearch)
    await wrapper.get('.apartment-search__trigger').trigger('click')

    const minInput = wrapper.get(`input[aria-label="${field} od"]`)
    const maxInput = wrapper.get(`input[aria-label="${field} do"]`)

    await minInput.setValue(min)
    await maxInput.setValue(max)

    const alert = wrapper.get('[role="alert"]')
    const errorId = alert.attributes('id')
    expect(errorId).toBeTruthy()
    expect(alert.text()).toContain(message)

    for (const input of [minInput, maxInput]) {
      expect(input.attributes('aria-invalid')).toBe('true')
      expect(input.attributes('aria-describedby')).toBe(errorId)
    }

    for (const bound of ['od', 'do']) {
      const input = wrapper.get(`input[aria-label="${otherField} ${bound}"]`)
      expect(input.attributes('aria-invalid')).toBeUndefined()
      expect(input.attributes('aria-describedby')).toBeUndefined()
    }

    await maxInput.setValue(correctedMax)

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    for (const input of [minInput, maxInput]) {
      expect(input.attributes('aria-invalid')).toBeUndefined()
      expect(input.attributes('aria-describedby')).toBeUndefined()
    }
  },
)

it('submits only matching apartments on Enter with a complete area and price range', async () => {
  const wrapper = mount(PresentationApartmentSearch)
  await wrapper.get('.apartment-search__trigger').trigger('click')

  await wrapper.get('input[aria-label="Powierzchnia od"]').setValue('38')
  await wrapper.get('input[aria-label="Powierzchnia do"]').setValue('38')
  await wrapper.get('input[aria-label="Cena od"]').setValue('470000')
  const maxPrice = wrapper.get('input[aria-label="Cena do"]')
  await maxPrice.setValue('480000')

  expect(wrapper.emitted('filter-results')).toBeUndefined()

  await maxPrice.trigger('keydown', { key: 'Enter' })

  expect(wrapper.emitted('filter-results')).toEqual([[['A-0-1']]])
  expect(wrapper.get('.apartment-search__apartments').text()).toContain('0.1')
})

it('shows an empty search state and replaces it with matching apartments', async () => {
  const wrapper = mount(PresentationApartmentSearch)
  await wrapper.get('.apartment-search__trigger').trigger('click')

  await wrapper.get('input[aria-label="Powierzchnia do"]').setValue('1')
  const submit = wrapper.get('.apartment-search__submit')
  await submit.trigger('click')

  expect(wrapper.get('.apartment-search__empty > p').text()).toBe(
    'Brak mieszkań spełniających wybrane kryteria.',
  )
  expect(wrapper.find('.apartment-search__apartments-title').exists()).toBe(false)
  expect(wrapper.find('.apartment-search__apartment').exists()).toBe(false)

  await wrapper.get('.apartment-search__reset').trigger('click')
  await submit.trigger('click')

  expect(wrapper.find('.apartment-search__empty').exists()).toBe(false)
  expect(wrapper.get('.apartment-search__apartments-title').text()).toBe('Pasujące mieszkania')
  expect(wrapper.find('.apartment-search__apartment').exists()).toBe(true)
})

it('emits the selected apartment and closes the search panel', async () => {
  const wrapper = mount(PresentationApartmentSearch)
  const trigger = wrapper.get('.apartment-search__trigger')
  await trigger.trigger('click')
  await wrapper.get('.apartment-search__submit').trigger('click')

  const result = wrapper
    .findAll('.apartment-search__apartment')
    .find((button) => button.get('strong').text() === '0.3')
  expect(result).toBeDefined()

  await result.trigger('click')

  expect(wrapper.emitted('select-apartment')).toEqual([
    [expect.objectContaining({ id: 'A-0-3', number: '0.3', floorNumber: 0 })],
  ])
  expect(trigger.attributes('aria-expanded')).toBe('false')
  expect(wrapper.get('.apartment-search__panel').isVisible()).toBe(false)
  expect(wrapper.find('.apartment-search__apartments').exists()).toBe(false)
})

it('clears the area range and keeps the other search filters', async () => {
  const wrapper = mount(PresentationApartmentSearch)

  await wrapper.get('.apartment-search__trigger').trigger('click')

  const minArea = wrapper.get('input[aria-label="Powierzchnia od"]')
  const maxArea = wrapper.get('input[aria-label="Powierzchnia do"]')
  const minPrice = wrapper.get('input[aria-label="Cena od"]')
  const maxPrice = wrapper.get('input[aria-label="Cena do"]')
  const rooms = wrapper
    .findAll('.apartment-search__options button')
    .find((button) => button.text() === '3')
  const status = wrapper
    .findAll('.apartment-search__options button')
    .find((button) => button.text() === 'Dostępne')
  const resultNumbers = () =>
    wrapper.findAll('.apartment-search__apartment strong').map((number) => number.text())

  await rooms.trigger('click')
  await status.trigger('click')
  await minPrice.setValue('500000')
  await maxPrice.setValue('700000')
  await minArea.setValue('100')
  await maxArea.setValue('120')
  await wrapper.get('.apartment-search__submit').trigger('click')

  expect(resultNumbers()).not.toContain('0.3')

  const clearArea = wrapper
    .findAll('button')
    .find((button) => button.text() === 'Usuń filtr powierzchni')
  await clearArea.trigger('click')

  expect(minArea.element.value).toBe('')
  expect(maxArea.element.value).toBe('')
  expect(minPrice.element.value).toBe('500000')
  expect(maxPrice.element.value).toBe('700000')
  expect(rooms.attributes('aria-pressed')).toBe('true')
  expect(status.attributes('aria-pressed')).toBe('true')
  expect(resultNumbers()).toContain('0.3')
})

it('updates favorite search results when the favorite IDs change', async () => {
  const wrapper = mount(PresentationApartmentSearch, {
    props: { favoriteIds: ['A-0-1', 'A-0-3'] },
  })

  await wrapper.get('.apartment-search__trigger').trigger('click')
  await wrapper.get('input[type="checkbox"]').setValue(true)
  await wrapper.get('.apartment-search__submit').trigger('click')

  const resultNumbers = () =>
    wrapper.findAll('.apartment-search__apartment strong').map((number) => number.text())
  const resultCount = () => wrapper.get('.apartment-search__result-count strong').text()

  expect(resultNumbers()).toHaveLength(2)
  expect(resultNumbers()).toEqual(expect.arrayContaining(['0.1', '0.3']))
  expect(resultCount()).toBe('2')

  await wrapper.setProps({ favoriteIds: ['A-0-3'] })

  expect(resultNumbers()).toEqual(['0.3'])
  expect(resultCount()).toBe('1')

  await wrapper.setProps({ favoriteIds: [] })

  expect(resultNumbers()).toEqual([])
  expect(resultCount()).toBe('0')
  expect(wrapper.get('.apartment-search__empty > p').text()).toBe(
    'Nie masz jeszcze ulubionych mieszkań.',
  )
})

it('updates search results when a room filter tag is removed', async () => {
  const wrapper = mount(PresentationApartmentSearch, {
    props: { favoriteIds: ['A-0-1', 'A-0-3'] },
  })

  await wrapper.get('.apartment-search__trigger').trigger('click')

  const favorites = wrapper.get('input[type="checkbox"]')
  const rooms = wrapper
    .findAll('.apartment-search__options button')
    .find((button) => button.text() === '3')

  const resultNumbers = () =>
    wrapper.findAll('.apartment-search__apartment strong').map((number) => number.text())
  const resultCount = () => wrapper.get('.apartment-search__result-count strong').text()
  const removeRoomSelector = 'button[aria-label="Usuń filtr: 3 pokoje"]'

  await favorites.setValue(true)
  await rooms.trigger('click')
  await wrapper.get('.apartment-search__submit').trigger('click')

  expect(resultNumbers()).toEqual(['0.3'])
  expect(resultCount()).toBe('1')

  await wrapper.get(removeRoomSelector).trigger('click')

  expect(wrapper.find(removeRoomSelector).exists()).toBe(false)
  expect(rooms.attributes('aria-pressed')).toBe('false')
  expect(favorites.element.checked).toBe(true)
  expect(resultNumbers().sort()).toEqual(['0.1', '0.3'])
  expect(resultCount()).toBe('2')

  const filterEvents = wrapper.emitted('filter-results')
  expect(filterEvents).toHaveLength(2)
  expect([...filterEvents[1][0]].sort()).toEqual(['A-0-1', 'A-0-3'])
})

it('keeps the price limit when the balcony filter tag is removed', async () => {
  const wrapper = mount(PresentationApartmentSearch, {
    props: { favoriteIds: ['A-0-1', 'A-0-2', 'A-0-3'] },
  })

  await wrapper.get('.apartment-search__trigger').trigger('click')

  const maxPrice = wrapper.get('input[aria-label="Cena do"]')
  const balcony = wrapper.get('select option[value="with-balcony"]').element.closest('select')
  const balconySelect = wrapper.findAll('select').find((select) => select.element === balcony)
  const removeBalcony = 'button[aria-label="Usuń filtr balkonu"]'
  const resultNumbers = () =>
    wrapper
      .findAll('.apartment-search__apartment strong')
      .map((number) => number.text())
      .sort()

  await wrapper.get('input[type="checkbox"]').setValue(true)
  await maxPrice.setValue('600000')
  await balconySelect.setValue('with-balcony')
  await wrapper.get('.apartment-search__submit').trigger('click')

  expect(resultNumbers()).toEqual(['0.1'])

  await wrapper.get(removeBalcony).trigger('click')

  expect(wrapper.find(removeBalcony).exists()).toBe(false)
  expect(balconySelect.element.value).toBe('any')
  expect(maxPrice.element.value).toBe('600000')
  expect(resultNumbers()).toEqual(['0.1', '0.2'])
})

it('switches between ascending and descending price per square meter', async () => {
  const wrapper = mount(PresentationApartmentSearch, {
    props: { favoriteIds: ['A-0-1', 'A-0-2', 'A-0-3'] },
  })

  await wrapper.get('.apartment-search__trigger').trigger('click')
  await wrapper.get('input[type="checkbox"]').setValue(true)
  await wrapper.get('.apartment-search__submit').trigger('click')

  const sort = wrapper.get(
    '.apartment-search__sort select:has(option[value="price-per-meter-asc"])',
  )
  const resultNumbers = () =>
    wrapper.findAll('.apartment-search__apartment strong').map((number) => number.text())

  await sort.setValue('price-per-meter-desc')
  expect(resultNumbers()).toEqual(['0.3', '0.2', '0.1'])

  await sort.setValue('price-per-meter-asc')
  expect(resultNumbers()).toEqual(['0.1', '0.2', '0.3'])
})

it('shows balcony information on search result cards', async () => {
  const wrapper = mount(PresentationApartmentSearch)

  await wrapper.get('.apartment-search__trigger').trigger('click')
  await wrapper.get('.apartment-search__submit').trigger('click')

  const getBalconyLabel = (apartmentNumber) => {
    const card = wrapper
      .findAll('.apartment-search__apartment')
      .find((result) => result.get('strong').text() === apartmentNumber)

    expect(card, `Brakuje wyniku dla mieszkania ${apartmentNumber}`).toBeDefined()

    return card.get('.apartment-search__balcony').text()
  }

  expect(getBalconyLabel('0.3')).toBe('Balkon')
  expect(getBalconyLabel('0.2')).toBe('Bez balkonu')
})

it('adds an apartment to comparison from search without opening its details', async () => {
  const wrapper = mount(PresentationApartmentSearch)

  await wrapper.get('.apartment-search__trigger').trigger('click')
  await wrapper.get('.apartment-search__submit').trigger('click')

  const compare = wrapper.get('button[aria-label="Porównaj mieszkanie 0.3"]')

  expect(compare.attributes('aria-pressed')).toBe('false')
  await compare.trigger('click')

  expect(wrapper.emitted('toggle-compare')).toEqual([['A-0-3']])
  expect(wrapper.emitted('select-apartment')).toBeUndefined()
  expect(wrapper.get('.apartment-search__trigger').attributes('aria-expanded')).toBe('true')

  await wrapper.setProps({
    comparedApartmentIds: ['A-0-3'],
    isComparisonFull: true,
  })

  expect(compare.attributes('aria-pressed')).toBe('true')
  expect(compare.text()).toBe('W porównaniu')
  expect(compare.element.disabled).toBe(false)
  expect(wrapper.get('button[aria-label="Porównaj mieszkanie 0.1"]').element.disabled).toBe(true)
})
