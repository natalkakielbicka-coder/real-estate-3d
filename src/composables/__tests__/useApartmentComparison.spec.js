import { expect, it } from 'vitest'
import { useApartmentComparison } from '../useApartmentComparison'

it('limits comparison to three apartments and restores the saved selection', () => {
  const storageKey = 'comparedApartments'
  const previousValue = localStorage.getItem(storageKey)

  try {
    localStorage.removeItem(storageKey)

    const { comparedApartmentIds, isComparisonFull, toggleApartmentComparison } =
      useApartmentComparison()

    toggleApartmentComparison('A-0-3')
    toggleApartmentComparison('A-1-1')
    toggleApartmentComparison('A-2-1')
    toggleApartmentComparison('A-0-1')

    expect(comparedApartmentIds.value).toEqual(['A-0-3', 'A-1-1', 'A-2-1'])
    expect(isComparisonFull.value).toBe(true)

    toggleApartmentComparison('A-1-1')
    expect(comparedApartmentIds.value).toEqual(['A-0-3', 'A-2-1'])
    expect(isComparisonFull.value).toBe(false)

    toggleApartmentComparison('A-0-1')

    const restoredComparison = useApartmentComparison()
    expect(restoredComparison.comparedApartmentIds.value).toEqual(['A-0-3', 'A-2-1', 'A-0-1'])
    expect(restoredComparison.isComparisonFull.value).toBe(true)
  } finally {
    if (previousValue === null) {
      localStorage.removeItem(storageKey)
    } else {
      localStorage.setItem(storageKey, previousValue)
    }
  }
})
