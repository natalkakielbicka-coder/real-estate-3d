import { test, expect } from '@playwright/test'

test('renders the 3D scene canvas', async ({ page }) => {
  await page.goto('/')

  const scene = page.locator('.three-scene')
  const canvas = scene.locator('canvas')

  await expect(scene).toBeVisible()
  await expect(canvas).toBeVisible()
  await expect(canvas).toHaveCount(1)
})

test('hides and restores the floor tooltip when the pointer leaves and returns to the canvas', async ({
  page,
}) => {
  await page.goto('/')

  const scene = page.locator('.three-scene')
  const canvas = scene.locator('canvas')
  const tooltip = scene.locator('.scene-tooltip')

  await expect(canvas).toBeVisible()

  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error('The scene canvas has no bounding box')

  const hoverX = bounds.x + bounds.width / 2
  let hoverY

  for (const y of [0.5, 0.4, 0.6, 0.3, 0.7]) {
    const pointerY = bounds.y + bounds.height * y
    await page.mouse.move(hoverX, pointerY)

    if (await tooltip.isVisible()) {
      hoverY = pointerY
      break
    }
  }

  if (hoverY === undefined) throw new Error('The pointer did not hit a floor')

  await expect(tooltip).toContainText('dostępnych')

  await page.mouse.move(hoverX, bounds.y - 8)
  await expect(tooltip).toBeHidden()

  await page.mouse.move(hoverX, hoverY)
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toContainText('dostępnych')
})

test('opens the apartment floor plan with Enter', async ({ page }) => {
  await page.goto('/?floor=0&apartment=A-0-1')

  const openButton = page.getByRole('button', { name: /Zobacz rzut 2D/ })
  await openButton.focus()
  await expect(openButton).toBeFocused()
  await page.keyboard.press('Enter')

  const dialog = page.getByRole('dialog', { name: 'Mieszkanie 0.1' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Zamknij rzut mieszkania' })).toBeFocused()
})

test('closes the apartment floor plan with Escape and restores focus', async ({ page }) => {
  await page.goto('/?floor=0&apartment=A-0-1')

  const openButton = page.getByRole('button', { name: /Zobacz rzut 2D/ })
  await openButton.click()

  const dialog = page.getByRole('dialog', { name: 'Mieszkanie 0.1' })
  await expect(dialog.getByRole('button', { name: 'Zamknij rzut mieszkania' })).toBeFocused()

  await page.keyboard.press('Escape')

  await expect(dialog).toBeHidden()
  await expect(openButton).toBeFocused()
})

test('opens apartment details from search results', async ({ page }) => {
  await page.goto('/?utm_source=newsletter#model')

  const search = page.locator('.apartment-search')
  await search.getByRole('button', { name: /Znajdź mieszkanie/ }).click()
  await search.getByRole('button', { name: /Pokaż mieszkania/ }).click()
  await search.getByRole('button', { name: /^0\.3\s/ }).click()

  await expect(page.locator('.apartment-details')).toBeVisible()
  await expect(page.locator('.floor-panel__title')).toHaveText('0.3')

  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get('floor') === '0' &&
      url.searchParams.get('apartment') === 'A-0-3' &&
      url.searchParams.get('utm_source') === 'newsletter' &&
      url.hash === '#model',
  )
})

test('keeps a favorite selected when opening apartment details', async ({ page }) => {
  await page.goto('/?floor=0')

  await page.getByRole('button', { name: 'Dodaj mieszkanie 0.3 do ulubionych' }).click()
  await expect(
    page.getByRole('button', { name: 'Usuń mieszkanie 0.3 z ulubionych' }),
  ).toHaveAttribute('aria-pressed', 'true')

  await page
    .locator('.apartment-row__select')
    .filter({ has: page.getByText('0.3', { exact: true }) })
    .click()

  const apartmentPanel = page.locator('.floor-panel__content').filter({
    has: page.locator('.apartment-details'),
  })

  await expect(apartmentPanel.locator('.floor-panel__title')).toHaveText('0.3')
  await expect(apartmentPanel.locator('.floor-panel__favorite')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('opens a saved favorite from apartment search after reload', async ({ page }) => {
  await page.goto('/?floor=0&apartment=A-0-3')

  const favorite = page.locator('.floor-panel__favorite:visible')
  await expect(favorite).toHaveAttribute('aria-pressed', 'false')
  await favorite.click()
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/?floor=0')
  await expect(page).toHaveURL((url) => !url.searchParams.has('apartment'))

  const search = page.locator('.apartment-search')
  await search.getByRole('button', { name: /Znajdź mieszkanie/ }).click()
  await search.getByRole('checkbox', { name: 'Tylko ulubione' }).check()
  await search.getByRole('button', { name: /Pokaż mieszkania/ }).click()

  const results = search.locator('.apartment-search__apartment')
  await expect(results).toHaveCount(1)
  await expect(results).toHaveAccessibleName(/^0\.3\s/)
  await results.click()

  await expect(page).toHaveURL(
    (url) => url.searchParams.get('floor') === '0' && url.searchParams.get('apartment') === 'A-0-3',
  )
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
})

test('filters apartment search by balcony and opens a matching result', async ({ page }) => {
  await page.goto('/?floor=0')

  const search = page.locator('.apartment-search')
  await search.getByRole('button', { name: /Znajdź mieszkanie/ }).click()

  const balcony = search.getByRole('combobox', { name: 'Balkon', exact: true })
  const submit = search.getByRole('button', { name: /Pokaż mieszkania/ })
  const results = search.locator('.apartment-search__apartments-list')
  const withBalcony = results.getByRole('button', { name: /^0\.3\s/ })
  const withoutBalcony = results.getByRole('button', { name: /^0\.2\s/ })

  await balcony.selectOption('without-balcony')
  await submit.click()

  await expect(withoutBalcony).toBeVisible()
  await expect(withBalcony).toHaveCount(0)

  await balcony.selectOption('with-balcony')
  await submit.click()

  await expect(withBalcony).toBeVisible()
  await expect(withoutBalcony).toHaveCount(0)

  await withBalcony.click()
  await expect(page).toHaveURL(
    (url) => url.searchParams.get('floor') === '0' && url.searchParams.get('apartment') === 'A-0-3',
  )
})

test('restores an apartment favorite after reloading the page', async ({ page }) => {
  await page.goto('/?floor=0')

  const addFavorite = page.getByRole('button', { name: 'Dodaj mieszkanie 0.3 do ulubionych' })
  const removeFavorite = page.getByRole('button', { name: 'Usuń mieszkanie 0.3 z ulubionych' })

  await addFavorite.click()
  await expect(removeFavorite).toHaveAttribute('aria-pressed', 'true')

  await page.reload()

  await expect(removeFavorite).toBeVisible()
  await expect(removeFavorite).toHaveAttribute('aria-pressed', 'true')
})

test('keeps the scene below the intro at 1280 by 720', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')

  const intro = page.locator('.presentation-intro')
  const stage = page.locator('.presentation__stage')

  await expect(intro).toBeVisible()
  await expect(stage).toBeVisible()

  const introBounds = await intro.boundingBox()
  const stageBounds = await stage.boundingBox()

  if (!introBounds || !stageBounds) {
    throw new Error('Could not measure the presentation intro and scene')
  }

  expect(stageBounds.y).toBeGreaterThanOrEqual(introBounds.y + introBounds.height)

  const searchButton = stage.getByRole('button', { name: /Znajdź mieszkanie/ })
  await searchButton.click()
  await expect(searchButton).toHaveAttribute('aria-expanded', 'true')
})

test('fits the canvas below the toolbar on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  const stage = page.locator('.presentation__stage')
  const toolbar = stage.locator('.scene-toolbar')
  const canvas = stage.locator('canvas')

  await expect(toolbar).toBeVisible()
  await expect(canvas).toBeVisible()

  const stageBounds = await stage.boundingBox()
  const toolbarBounds = await toolbar.boundingBox()
  const canvasBounds = await canvas.boundingBox()

  if (!stageBounds || !toolbarBounds || !canvasBounds) {
    throw new Error('Could not measure the scene, toolbar, and canvas')
  }

  const toolbarBottom = toolbarBounds.y + toolbarBounds.height
  const canvasBottom = canvasBounds.y + canvasBounds.height
  const stageBottom = stageBounds.y + stageBounds.height

  expect(Math.abs(canvasBounds.y - toolbarBottom)).toBeLessThanOrEqual(1)
  expect(Math.abs(stageBottom - canvasBottom)).toBeLessThanOrEqual(2)
})

test('opens and submits apartment search on a narrow screen', async ({ page }) => {
  const viewport = { width: 390, height: 844 }
  await page.setViewportSize(viewport)
  await page.goto('/')

  const search = page.locator('.apartment-search')
  const openButton = search.getByRole('button', { name: /Znajdź mieszkanie/ })
  await openButton.click()
  await expect(openButton).toHaveAttribute('aria-expanded', 'true')

  const panel = search.locator('.apartment-search__panel')
  await expect(panel).toBeVisible()

  const bounds = await panel.boundingBox()
  if (!bounds) throw new Error('Could not measure the apartment search panel')

  expect(bounds.x).toBeGreaterThanOrEqual(0)
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width)

  await panel.getByRole('button', { name: /Pokaż mieszkania/ }).click()
  await expect(panel.locator('.apartment-search__apartments-list')).toBeVisible()
})

test('opens apartment details from scrollable search results on a short screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/')

  const search = page.locator('.apartment-search')
  await search.getByRole('button', { name: /Znajdź mieszkanie/ }).click()

  const panel = search.locator('.apartment-search__panel')
  await panel.getByRole('button', { name: /Pokaż mieszkania/ }).click()

  const result = panel.locator('.apartment-search__apartment').filter({
    has: page.getByText('0.3', { exact: true }),
  })
  await expect(result).toBeAttached()

  await panel.evaluate((element) => {
    element.scrollTop = 0
  })
  await result.scrollIntoViewIfNeeded()
  await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)

  await result.click()

  const detailsPanel = page.locator('.floor-panel__content').filter({
    has: page.locator('.apartment-details'),
  })
  await expect(detailsPanel.locator('.floor-panel__title')).toHaveText('0.3')
})

test('opens, closes, and reopens the ground floor panel on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  const toolbar = page.locator('.scene-toolbar')
  const groundFloor = toolbar.getByRole('button', { name: /^Parter:/ })
  const closePanel = page.getByRole('button', { name: 'Zamknij panel', exact: true })

  await groundFloor.click()
  await expect(groundFloor).toHaveAttribute('aria-pressed', 'true')
  await expect(closePanel).toBeVisible()

  await closePanel.click()
  await expect(closePanel).toBeHidden()
  await expect(groundFloor).toHaveAttribute('aria-pressed', 'false')

  await groundFloor.click()
  await expect(closePanel).toBeVisible()
})

test('syncs apartment favorites across browser tabs', async ({ page, context }) => {
  const secondTab = await context.newPage()

  await page.goto('/?floor=0')
  await secondTab.goto('/?floor=0')

  const addLabel = 'Dodaj mieszkanie 0.3 do ulubionych'
  const removeLabel = 'Usuń mieszkanie 0.3 z ulubionych'
  const addInFirstTab = page.getByRole('button', { name: addLabel, exact: true })
  const addInSecondTab = secondTab.getByRole('button', { name: addLabel, exact: true })
  const removeInSecondTab = secondTab.getByRole('button', { name: removeLabel, exact: true })

  await expect(addInFirstTab).toHaveAttribute('aria-pressed', 'false')
  await expect(addInSecondTab).toHaveAttribute('aria-pressed', 'false')

  await addInFirstTab.click()
  await expect(removeInSecondTab).toHaveAttribute('aria-pressed', 'true')

  await removeInSecondTab.click()
  await expect(addInFirstTab).toHaveAttribute('aria-pressed', 'false')
})

test('restores the selected apartment after reloading the page', async ({ page }) => {
  await page.goto('/?floor=0&apartment=A-0-3')

  const detailsPanel = page.locator('.floor-panel__content').filter({
    has: page.locator('.apartment-details'),
  })
  const apartmentTitle = detailsPanel.locator('.floor-panel__title')

  await expect(apartmentTitle).toHaveText('0.3')

  await page.reload()

  await expect(apartmentTitle).toHaveText('0.3')
  await expect(page).toHaveURL((url) => {
    return url.searchParams.get('floor') === '0' && url.searchParams.get('apartment') === 'A-0-3'
  })
})

test('restores the floor list and apartment details with browser Back and Forward', async ({
  page,
}) => {
  await page.goto('/?floor=0')

  const apartmentRow = page
    .locator('.apartment-row__select')
    .filter({ has: page.getByText('0.3', { exact: true }) })
  const detailsPanel = page.locator('.floor-panel__content').filter({
    has: page.locator('.apartment-details'),
  })
  const apartmentTitle = detailsPanel.locator('.floor-panel__title')
  const hasApartmentUrl = (url) =>
    url.searchParams.get('floor') === '0' && url.searchParams.get('apartment') === 'A-0-3'

  await apartmentRow.click()
  await expect(apartmentTitle).toHaveText('0.3')
  await expect(page).toHaveURL(hasApartmentUrl)

  await page.goBack()
  await expect(page).toHaveURL(
    (url) => url.searchParams.get('floor') === '0' && !url.searchParams.has('apartment'),
  )
  await expect(detailsPanel).toBeHidden()
  await expect(apartmentRow).toBeVisible()

  await page.goForward()
  await expect(page).toHaveURL(hasApartmentUrl)
  await expect(apartmentTitle).toHaveText('0.3')
})

test('returns to the floor list after switching apartments through search', async ({ page }) => {
  await page.goto('/?floor=0')

  const firstApartment = page.locator('.apartment-row__select').filter({
    has: page.getByText('0.1', { exact: true }),
  })
  const detailsPanel = page.locator('.floor-panel__content').filter({
    has: page.locator('.apartment-details'),
  })
  const apartmentTitle = (number) =>
    detailsPanel.locator('.floor-panel__title').and(page.getByText(number, { exact: true }))

  await firstApartment.click()
  await expect(apartmentTitle('0.1')).toBeVisible()
  await expect(page).toHaveURL((url) => url.searchParams.get('apartment') === 'A-0-1')

  const search = page.locator('.apartment-search')
  await search.getByRole('button', { name: /Znajdź mieszkanie/ }).press('Enter')
  await search.getByRole('button', { name: /Pokaż mieszkania/ }).press('Enter')
  await search
    .locator('.apartment-search__apartment')
    .filter({ has: page.getByText('0.3', { exact: true }) })
    .press('Enter')

  await expect(apartmentTitle('0.3')).toBeVisible()
  await expect(page).toHaveURL((url) => url.searchParams.get('apartment') === 'A-0-3')

  await page.goBack()

  await expect(page).toHaveURL(
    (url) => url.searchParams.get('floor') === '0' && !url.searchParams.has('apartment'),
  )
  await expect(detailsPanel).toHaveCount(0)
  await expect(firstApartment).toBeVisible()
})

test('keeps the linked floor when an apartment deep link is invalid', async ({ page }) => {
  await page.goto('/?floor=0&apartment=missing&utm_source=test#model')

  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get('floor') === '0' &&
      !url.searchParams.has('apartment') &&
      url.searchParams.get('utm_source') === 'test' &&
      url.hash === '#model',
  )

  const floorTitle = page
    .locator('.floor-panel__title')
    .and(page.getByText('Parter', { exact: true }))
  const apartmentRow = page.locator('.apartment-row__select').filter({
    has: page.getByText('0.3', { exact: true }),
  })

  await expect(floorTitle).toBeVisible()
  await expect(apartmentRow).toBeVisible()
  await expect(page.locator('.apartment-details')).toHaveCount(0)
})

test('resets the scene without losing unrelated URL parameters', async ({ page }) => {
  await page.goto('/?floor=0&apartment=A-0-3&utm_source=newsletter&tag=a&tag=b#model')

  const details = page.locator('.apartment-details')
  await expect(details).toBeVisible()

  await page.getByRole('button', { name: /Resetuj widok/ }).click()

  await expect(page).toHaveURL(
    (url) => url.search === '?utm_source=newsletter&tag=a&tag=b' && url.hash === '#model',
  )
  await expect(page.getByRole('button', { name: 'Zamknij panel' })).toHaveCount(0)
  await expect(page.locator('.three-scene canvas')).toBeVisible()
})

test('reopens a recently viewed apartment after reloading the page', async ({ page }) => {
  const hasNoSelection = (url) =>
    !url.searchParams.has('floor') && !url.searchParams.has('apartment')

  await page.goto('/?floor=0&apartment=A-0-3')

  const floorPanel = page.locator('.floor-panel')
  const apartmentTitle = floorPanel
    .locator('.floor-panel__content')
    .filter({ has: page.locator('.apartment-details') })
    .locator('.floor-panel__title')
  const closePanel = floorPanel.getByRole('button', { name: 'Zamknij panel', exact: true })

  await expect(apartmentTitle).toHaveText('0.3')
  await closePanel.click()
  await expect(page).toHaveURL(hasNoSelection)

  await page.reload()

  const search = page.locator('.apartment-search')
  const searchButton = search.getByRole('button', { name: /Znajdź mieszkanie/ })
  const recentList = search.locator('.apartment-search__recent-list')

  await searchButton.click()
  await recentList.getByRole('button', { name: /^0\.3\s/ }).click()
  await expect(apartmentTitle).toHaveText('0.3')

  await closePanel.click()
  await expect(page).toHaveURL(hasNoSelection)
  await expect(floorPanel).toHaveCount(0)

  await searchButton.click()
  await expect(recentList).toBeVisible()

  await search.getByRole('button', { name: 'Wyczyść historię', exact: true }).click()
  await expect(recentList).toHaveCount(0)

  await page.reload()
  await searchButton.click()
  await expect(searchButton).toHaveAttribute('aria-expanded', 'true')
  await expect(recentList).toHaveCount(0)
})

test('compares apartments from different floors', async ({ page }) => {
  await page.goto('/?floor=0')

  const toolbar = page.locator('.scene-toolbar')
  const addToComparison = (number) =>
    page
      .locator('.apartment-row')
      .filter({ has: page.getByText(number, { exact: true }) })
      .getByRole('button', { name: 'Porównaj', exact: true })

  await addToComparison('0.3').click()
  await toolbar.getByRole('button', { name: /^Piętro 1:/ }).click()
  await addToComparison('1.1').click()

  await toolbar.getByRole('button', { name: /^Porównaj\s+2$/ }).click()

  const dialog = page.getByRole('dialog', { name: 'Porównanie mieszkań' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('columnheader')).toHaveText(['Mieszkanie', '0.3', '1.1'])

  const floorRow = dialog.getByRole('row').filter({
    has: page.getByRole('rowheader', { name: 'Piętro', exact: true }),
  })
  await expect(floorRow.getByRole('cell')).toHaveText(['Parter', 'Piętro 1'])

  const balconyRow = dialog.getByRole('row').filter({
    has: page.getByRole('rowheader', { name: 'Balkon', exact: true }),
  })
  const differencesOnly = dialog.getByRole('checkbox', { name: 'Pokaż tylko różnice' })

  await expect(balconyRow.getByRole('cell')).toHaveText(['Balkon', 'Balkon'])

  await differencesOnly.check()
  await expect(balconyRow).toHaveCount(0)

  await differencesOnly.uncheck()
  await expect(balconyRow.getByRole('cell')).toHaveText(['Balkon', 'Balkon'])

  const priceRow = dialog.getByRole('row').filter({
    has: page.getByRole('rowheader', { name: 'Cena', exact: true }),
  })
  await expect(priceRow.getByRole('cell')).toHaveText([/^668\s720\s*zł/, /^484\s500\s*zł/])

  const priceCells = priceRow.getByRole('cell')

  await expect(priceCells.nth(1).getByText('Najniższa cena', { exact: true })).toBeVisible()

  await expect(priceCells.nth(0)).toContainText(/\+\s*184\s220\s*zł względem najtańszego/)

  const sort = dialog.getByRole('combobox', { name: /Kolejność kolumn/ })

  await sort.selectOption('price-per-square-meter')

  await expect(dialog.getByRole('columnheader')).toHaveText(['Mieszkanie', '1.1', '0.3'])
  await expect(floorRow.getByRole('cell')).toHaveText(['Piętro 1', 'Parter'])
  await expect(priceRow.getByRole('cell')).toHaveText([/^484\s500\s*zł/, /^668\s720\s*zł/])

  const pricePerMeterRow = dialog.getByRole('row').filter({
    has: page.getByRole('rowheader', { name: 'Cena za m²', exact: true }),
  })
  const pricePerMeterCells = pricePerMeterRow.getByRole('cell')

  await expect(
    pricePerMeterCells.nth(0).getByText('Najniższa za m²', { exact: true }),
  ).toBeVisible()

  await expect(pricePerMeterCells.nth(1)).toContainText(
    /\+\s*110\s*zł\s*\/\s*m² względem najniższej stawki/,
  )

  await sort.selectOption('selection')

  await expect(dialog.getByRole('columnheader')).toHaveText(['Mieszkanie', '0.3', '1.1'])

  await dialog.getByRole('button', { name: 'Zamknij porównanie', exact: true }).click()
  await expect(dialog).toBeHidden()

  const floorPanel = page.locator('.floor-panel')
  await floorPanel.getByRole('button', { name: 'Zamknij panel', exact: true }).click()

  await expect(floorPanel).toHaveCount(0)
})

test('highlights different apartments for the lowest total price and price per square meter', async ({
  page,
}) => {
  await page.goto('/?floor=0')

  const toolbar = page.locator('.scene-toolbar')
  const addToComparison = (number) =>
    page
      .locator('.apartment-row')
      .filter({ has: page.getByText(number, { exact: true }) })
      .getByRole('button', { name: 'Porównaj', exact: true })

  await addToComparison('0.2').click()
  await toolbar.getByRole('button', { name: /^Piętro 1:/ }).click()
  await addToComparison('1.1').click()
  await toolbar.getByRole('button', { name: /^Porównaj\s+2$/ }).click()

  const dialog = page.getByRole('dialog', { name: 'Porównanie mieszkań' })
  await expect(dialog.getByRole('columnheader')).toHaveText(['Mieszkanie', '0.2', '1.1'])

  const getPriceCells = (rowName) =>
    dialog
      .getByRole('row')
      .filter({ has: page.getByRole('rowheader', { name: rowName, exact: true }) })
      .getByRole('cell')

  const totalPriceCells = getPriceCells('Cena')
  const pricePerMeterCells = getPriceCells('Cena za m²')

  await expect(totalPriceCells.nth(1)).toContainText('Najniższa cena')
  await expect(totalPriceCells.nth(0)).not.toContainText('Najniższa cena')

  await expect(pricePerMeterCells.nth(0)).toContainText('Najniższa za m²')
  await expect(pricePerMeterCells.nth(1)).not.toContainText('Najniższa za m²')
})

test('opens a shared comparison without overwriting the saved selection', async ({
  page,
  browser,
}) => {
  const storageKey = 'comparedApartments'
  const sharedIds = ['A-1-1', 'A-0-3']
  const savedIds = ['A-0-1', 'A-0-2']

  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (link) => sessionStorage.setItem('copiedComparisonLink', link),
      },
    })
  })

  await page.goto('/')
  await page.evaluate(
    ({ storageKey, sharedIds }) => localStorage.setItem(storageKey, JSON.stringify(sharedIds)),
    { storageKey, sharedIds },
  )
  await page.reload()

  await page.getByRole('button', { name: /^Porównaj\s+2$/ }).click()
  await page.getByRole('button', { name: 'Kopiuj link do porównania' }).click()

  const link = await page.evaluate(() => sessionStorage.getItem('copiedComparisonLink'))
  expect(new URL(link).searchParams.getAll('compare')).toEqual(sharedIds)

  const recipient = await browser.newContext({
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(link).origin,
          localStorage: [{ name: storageKey, value: JSON.stringify(savedIds) }],
        },
      ],
    },
  })

  try {
    const receivedPage = await recipient.newPage()
    await receivedPage.goto(link)

    const dialog = receivedPage.getByRole('dialog', { name: 'Porównanie mieszkań' })
    await expect(dialog.getByRole('columnheader')).toHaveText(['Mieszkanie', '1.1', '0.3'])

    const readSelection = () =>
      receivedPage.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey)

    expect(await readSelection()).toEqual(savedIds)

    await dialog.getByRole('button', { name: 'Zapisz to porównanie' }).click()
    await expect.poll(readSelection).toEqual(sharedIds)
    await expect(dialog.getByRole('button', { name: 'Zamknij porównanie' })).toBeFocused()
  } finally {
    await recipient.close()
  }
})

test('opens the first apartment after sorting search results by price', async ({ page }) => {
  await page.goto('/')

  const search = page.locator('.apartment-search')
  await search.getByRole('button', { name: /Znajdź mieszkanie/ }).click()
  await search.getByRole('spinbutton', { name: 'Cena od', exact: true }).fill('470000')
  await search.getByRole('spinbutton', { name: 'Cena do', exact: true }).fill('490000')
  await search.getByRole('button', { name: /Pokaż mieszkania/ }).click()

  const results = search.locator('.apartment-search__apartment')
  await expect(results.locator('strong')).toHaveText(['0.1', '1.1'])

  await search.getByRole('combobox', { name: 'Sortuj wyniki' }).selectOption('price-desc')
  await expect(results.locator('strong')).toHaveText(['1.1', '0.1'])

  await results.first().click()

  const details = page.locator('.floor-panel__content').filter({
    has: page.locator('.apartment-details'),
  })
  await expect(details.locator('.floor-panel__title')).toHaveText('1.1')
  await expect(page).toHaveURL(
    (url) => url.searchParams.get('floor') === '1' && url.searchParams.get('apartment') === 'A-1-1',
  )
})

test('restores apartments when the balcony filter tag is removed', async ({ page }) => {
  await page.goto('/?floor=0')

  const search = page.locator('.apartment-search')
  await search.getByRole('button', { name: /Znajdź mieszkanie/ }).click()

  const balcony = search.getByRole('combobox', { name: 'Balkon', exact: true })
  const maxPrice = search.getByRole('spinbutton', { name: 'Cena do', exact: true })
  const results = search.locator('.apartment-search__apartments-list')
  const apartment02 = results.getByRole('button', { name: /^0\.2\s/ })

  await maxPrice.fill('600000')
  await balcony.selectOption('with-balcony')
  await search.getByRole('button', { name: /Pokaż mieszkania/ }).click()

  await expect(results.getByRole('button', { name: /^0\.1\s/ })).toBeVisible()
  await expect(apartment02).toHaveCount(0)

  const removeBalconyTag = search
    .locator('.apartment-search__filter-summary')
    .getByRole('button', { name: 'Usuń filtr balkonu', exact: true })

  await removeBalconyTag.click()

  await expect(removeBalconyTag).toHaveCount(0)
  await expect(balcony).toHaveValue('any')
  await expect(maxPrice).toHaveValue('600000')
  await expect(apartment02).toBeVisible()
  await expect(results.getByRole('button', { name: /^0\.3\s/ })).toHaveCount(0)
})

test('compares two apartments directly from search results', async ({ page }) => {
  await page.goto('/?floor=0')

  const toolbar = page.locator('.scene-toolbar')
  const search = toolbar.locator('.apartment-search')
  const searchTrigger = search.getByRole('button', { name: /Znajdź mieszkanie/ })

  await searchTrigger.click()
  await search.getByRole('button', { name: 'Pokaż mieszkania', exact: true }).click()

  const compare01 = search.getByRole('button', { name: 'Porównaj mieszkanie 0.1', exact: true })
  const compare03 = search.getByRole('button', { name: 'Porównaj mieszkanie 0.3', exact: true })

  await compare01.click()
  await expect(compare01).toHaveAttribute('aria-pressed', 'true')

  await compare03.click()
  await expect(compare03).toHaveAttribute('aria-pressed', 'true')
  await expect(searchTrigger).toHaveAttribute('aria-expanded', 'true')
  await expect(page).toHaveURL((url) => !url.searchParams.has('apartment'))

  await searchTrigger.click()
  await expect(searchTrigger).toHaveAttribute('aria-expanded', 'false')

  await toolbar
    .locator('.scene-toolbar__comparison')
    .getByRole('button', { name: /^Porównaj\s+2$/ })
    .click()

  const dialog = page.getByRole('dialog', { name: 'Porównanie mieszkań' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('columnheader')).toHaveText(['Mieszkanie', '0.1', '0.3'])
})
