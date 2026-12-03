import { effectScope, nextTick } from 'vue'
import { expect, it, vi } from 'vitest'
import { useFavorites } from '../useFavorites'

it('starts with no favorites when storage reads are blocked', () => {
  const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Storage access denied', 'SecurityError')
  })
  const scope = effectScope()

  try {
    scope.run(() => {
      const { favoriteIds } = useFavorites()

      expect(getItem).toHaveBeenCalledWith('favoriteApartments')
      expect(favoriteIds.value).toEqual([])
    })
  } finally {
    scope.stop()
    getItem.mockRestore()
  }
})

it('keeps favorites usable when storage writes fail', async () => {
  const getItem = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(null)
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Storage quota exceeded', 'QuotaExceededError')
  })
  const scope = effectScope()

  try {
    const { favoriteIds, addFavorite, removeFavorite } = scope.run(useFavorites)

    addFavorite('a-12')
    await nextTick()

    expect(setItem).toHaveBeenNthCalledWith(1, 'favoriteApartments', '["a-12"]')
    expect(favoriteIds.value).toEqual(['a-12'])

    removeFavorite('a-12')
    await nextTick()

    expect(setItem).toHaveBeenNthCalledWith(2, 'favoriteApartments', '[]')
    expect(favoriteIds.value).toEqual([])
  } finally {
    scope.stop()
    setItem.mockRestore()
    getItem.mockRestore()
  }
})

it('persists favorites after toggling an apartment on and off', async () => {
  const storageKey = 'favoriteApartments'
  const previousValue = localStorage.getItem(storageKey)
  const scope = effectScope()

  try {
    localStorage.setItem(storageKey, '["b-03"]')
    const { toggleFavorite } = scope.run(useFavorites)

    toggleFavorite('a-12')
    await nextTick()
    expect(localStorage.getItem(storageKey)).toBe('["b-03","a-12"]')

    toggleFavorite('a-12')
    await nextTick()
    expect(localStorage.getItem(storageKey)).toBe('["b-03"]')
  } finally {
    scope.stop()
    if (previousValue === null) {
      localStorage.removeItem(storageKey)
    } else {
      localStorage.setItem(storageKey, previousValue)
    }
  }
})

it('updates favorites from another tab without writing them back', async () => {
  const getItem = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('["a-12"]')
  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  const scope = effectScope()

  try {
    const { favoriteIds } = scope.run(useFavorites)
    expect(favoriteIds.value).toEqual(['a-12'])

    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'favoriteApartments',
        oldValue: '["a-12"]',
        newValue: '["b-03"]',
        storageArea: window.localStorage,
      }),
    )
    await nextTick()

    expect(favoriteIds.value).toEqual(['b-03'])
    expect(setItem).not.toHaveBeenCalled()
  } finally {
    scope.stop()
    setItem.mockRestore()
    getItem.mockRestore()
  }
})

it.each(['favoriteApartments', null])('clears favorites on a storage event with key %s', (key) => {
  const getItem = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('["a-12"]')
  const scope = effectScope()

  try {
    const { favoriteIds } = scope.run(useFavorites)
    expect(favoriteIds.value).toEqual(['a-12'])

    window.dispatchEvent(
      new StorageEvent('storage', {
        key,
        oldValue: key === null ? null : '["a-12"]',
        newValue: null,
        storageArea: window.localStorage,
      }),
    )

    expect(favoriteIds.value).toEqual([])
  } finally {
    scope.stop()
    getItem.mockRestore()
  }
})

it('stops receiving favorite updates when the scope is disposed', () => {
  const getItem = vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(null)
  const scope = effectScope()

  try {
    const { favoriteIds } = scope.run(useFavorites)
    const dispatchFavorites = (newValue) => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'favoriteApartments',
          newValue,
          storageArea: window.localStorage,
        }),
      )
    }

    dispatchFavorites('["a-12"]')
    expect(favoriteIds.value).toEqual(['a-12'])

    scope.stop()

    dispatchFavorites('["b-03"]')
    expect(favoriteIds.value).toEqual(['a-12'])
  } finally {
    scope.stop()
    getItem.mockRestore()
  }
})
