import { defineComponent, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { usePresentationQuerySync } from '../usePresentationQuerySync'

enableAutoUnmount(afterEach)

const mountQuerySync = (router, options) => {
  const Harness = defineComponent({
    setup() {
      usePresentationQuerySync(options)
      return () => null
    },
  })

  mount(Harness, { global: { plugins: [router] } })
}

it('keeps unrelated query parameters when closing the floor panel', async () => {
  const apartment = { id: 'A-2-1', status: 'available' }
  const floor = { floorNumber: 2, apartments: [apartment] }
  const selectedFloor = ref(floor)
  const selectedApartment = ref(apartment)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=2&apartment=A-2-1&utm_source=test#model')

  const close = () => {
    selectedFloor.value = null
    selectedApartment.value = null
  }

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: close,
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  close()

  await vi.waitFor(() => {
    expect(router.currentRoute.value.hash).toBe('#model')
    expect(router.currentRoute.value.query).toEqual({ utm_source: 'test' })
  })
})

it('preserves unrelated query parameters when selecting a floor and apartment', async () => {
  const apartment = { id: 'A-2-1', status: 'available' }
  const floor = { floorNumber: 2, apartments: [apartment] }
  const selectedFloor = ref(null)
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?utm_source=test')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  selectedFloor.value = floor

  await vi.waitFor(() => {
    expect(router.currentRoute.value.query).toEqual({
      utm_source: 'test',
      floor: '2',
    })
  })

  selectedApartment.value = apartment

  await vi.waitFor(() => {
    expect(router.currentRoute.value.query).toEqual({
      utm_source: 'test',
      floor: '2',
      apartment: 'A-2-1',
    })
  })
})

it.each(['missing', 'A-2-sold'])('keeps the floor for invalid apartment link %s', async (id) => {
  const floor = {
    floorNumber: 2,
    apartments: [{ id: 'A-2-sold', status: 'sold' }],
  }
  const selectedFloor = ref(null)
  const selectedApartment = ref(null)
  const onApartmentSelect = vi.fn()
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push({
    path: '/',
    hash: '#model',
    query: { floor: '2', apartment: id, utm_source: 'test' },
  })

  mountQuerySync(router, {
    threeScene: ref({
      selectFloorByNumber: () => {
        selectedFloor.value = floor
      },
    }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect,
    onApartmentBack: vi.fn(),
  })

  await vi.waitFor(() => {
    expect(router.currentRoute.value.hash).toBe('#model')
    expect(router.currentRoute.value.query).toEqual({
      floor: '2',
      utm_source: 'test',
    })
  })

  expect(selectedFloor.value).toEqual(floor)
  expect(onApartmentSelect).not.toHaveBeenCalled()
})

it('keeps unrelated query parameters when the linked floor does not exist', async () => {
  const selectFloorByNumber = vi.fn()
  const onClose = vi.fn()
  const onApartmentSelect = vi.fn()
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=999&apartment=missing&utm_source=test#model')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber }),
    selectedFloor: ref(null),
    selectedApartment: ref(null),
    onClose,
    onApartmentSelect,
    onApartmentBack: vi.fn(),
  })

  await vi.waitFor(() => {
    expect(router.currentRoute.value.hash).toBe('#model')
    expect(router.currentRoute.value.query).toEqual({ utm_source: 'test' })
  })

  expect(selectFloorByNumber).toHaveBeenCalledWith(999)
  expect(onClose).toHaveBeenCalled()
  expect(onApartmentSelect).not.toHaveBeenCalled()
})

it('opens an available apartment from a direct link', async () => {
  const apartment = { id: 'A-2-1', status: 'available' }
  const floor = { floorNumber: 2, apartments: [apartment] }
  const selectedFloor = ref(null)
  const selectedApartment = ref(null)
  const selectFloorByNumber = vi.fn(() => {
    selectedFloor.value = floor
  })
  const onApartmentSelect = vi.fn((item) => {
    selectedApartment.value = item
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=2&apartment=A-2-1')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect,
    onApartmentBack: vi.fn(),
  })

  expect(selectFloorByNumber).toHaveBeenCalledWith(2)
  expect(selectedFloor.value).toEqual(floor)
  expect(onApartmentSelect).toHaveBeenCalledWith(apartment)
  expect(selectedApartment.value).toEqual(apartment)
})

it('preserves floor, unrelated query parameters and the URL fragment when leaving apartment details', async () => {
  const apartment = { id: 'A-2-1', status: 'available' }
  const floor = { floorNumber: 2, apartments: [apartment] }
  const selectedFloor = ref(floor)
  const selectedApartment = ref(apartment)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=2&apartment=A-2-1&utm_source=test#model')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  selectedApartment.value = null

  await vi.waitFor(() => {
    expect(router.currentRoute.value.hash).toBe('#model')
    expect(router.currentRoute.value.query).toEqual({ floor: '2', utm_source: 'test' })
  })

  expect(selectedFloor.value).toEqual(floor)
})

it('keeps the current floor when the URL points to another apartment on it', async () => {
  const firstApartment = { id: 'A-2-1', status: 'available' }
  const secondApartment = { id: 'A-2-2', status: 'available' }
  const floor = { floorNumber: 2, apartments: [firstApartment, secondApartment] }
  const selectedFloor = ref(floor)
  const selectedApartment = ref(firstApartment)
  const selectFloorByNumber = vi.fn()
  const onApartmentSelect = vi.fn((apartment) => {
    selectedApartment.value = apartment
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=2&apartment=A-2-1')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect,
    onApartmentBack: vi.fn(),
  })

  await router.push('/?floor=2&apartment=A-2-2')

  await vi.waitFor(() => {
    expect(onApartmentSelect).toHaveBeenCalledExactlyOnceWith(secondApartment)
  })

  expect(selectedApartment.value).toEqual(secondApartment)
  expect(selectedFloor.value).toEqual(floor)
  expect(selectFloorByNumber).not.toHaveBeenCalled()
})

it('does not resolve the selection again when unrelated URL values change', async () => {
  const apartment = { id: 'A-2-1', status: 'available' }
  const readApartments = vi.fn(() => [apartment])
  const selectedFloor = ref({
    floorNumber: 2,
    get apartments() {
      return readApartments()
    },
  })
  const selectedApartment = ref(apartment)
  const selectFloorByNumber = vi.fn()
  const onApartmentSelect = vi.fn()
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=2&apartment=A-2-1&utm_source=old#model')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect,
    onApartmentBack: vi.fn(),
  })

  expect(readApartments).toHaveBeenCalledOnce()
  readApartments.mockClear()

  await router.push('/?floor=2&apartment=A-2-1&utm_source=new#details')
  await nextTick()

  expect(router.currentRoute.value.query.utm_source).toBe('new')
  expect(router.currentRoute.value.hash).toBe('#details')
  expect(selectedFloor.value.floorNumber).toBe(2)
  expect(selectedApartment.value).toEqual(apartment)
  expect(readApartments).not.toHaveBeenCalled()
  expect(selectFloorByNumber).not.toHaveBeenCalled()
  expect(onApartmentSelect).not.toHaveBeenCalled()
})

it('does not navigate when the selection already matches the URL', async () => {
  const apartment = { id: 'A-0-3', status: 'available' }
  const floor = { floorNumber: 0, apartments: [apartment] }
  const selectedFloor = ref(floor)
  const selectedApartment = ref(apartment)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?apartment=A-0-3&utm_source=test&floor=0#model')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  const push = vi.spyOn(router, 'push')
  const replace = vi.spyOn(router, 'replace')

  try {
    selectedFloor.value = { ...floor }
    selectedApartment.value = { ...apartment }
    await nextTick()

    expect(push).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
  } finally {
    push.mockRestore()
    replace.mockRestore()
  }
})

it.each(['A-0-3', ''])(
  'removes an apartment parameter %j when the floor is missing',
  async (id) => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { render: () => null } }],
    })

    await router.push(`/?apartment=${id}&utm_source=test#model`)

    const replace = vi.spyOn(router, 'replace')
    const push = vi.spyOn(router, 'push')

    try {
      mountQuerySync(router, {
        threeScene: ref({ selectFloorByNumber: vi.fn() }),
        selectedFloor: ref(null),
        selectedApartment: ref(null),
        onClose: vi.fn(),
        onApartmentSelect: vi.fn(),
        onApartmentBack: vi.fn(),
      })

      await vi.waitFor(() => {
        expect(router.currentRoute.value.fullPath).toBe('/?utm_source=test#model')
      })

      expect(replace).toHaveBeenCalledExactlyOnceWith({
        query: { utm_source: 'test' },
        hash: '#model',
      })
      expect(push).not.toHaveBeenCalled()
    } finally {
      replace.mockRestore()
      push.mockRestore()
    }
  },
)

it.each(['1e0', ''])('cleans a malformed floor parameter %j with replace', async (floor) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push(`/?floor=${floor}&apartment=A-0-3&utm_source=test#model`)

  const selectFloorByNumber = vi.fn()
  const replace = vi.spyOn(router, 'replace')
  const push = vi.spyOn(router, 'push')

  try {
    mountQuerySync(router, {
      threeScene: ref({ selectFloorByNumber }),
      selectedFloor: ref(null),
      selectedApartment: ref(null),
      onClose: vi.fn(),
      onApartmentSelect: vi.fn(),
      onApartmentBack: vi.fn(),
    })

    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toBe('/?utm_source=test#model')
    })

    expect(replace).toHaveBeenCalledExactlyOnceWith({
      query: { utm_source: 'test' },
      hash: '#model',
    })
    expect(push).not.toHaveBeenCalled()
    expect(selectFloorByNumber).not.toHaveBeenCalled()
  } finally {
    replace.mockRestore()
    push.mockRestore()
  }
})

it('opens a direct apartment link without writing it back to history', async () => {
  const apartment = { id: 'A-0-3', status: 'available' }
  const floor = { floorNumber: 0, apartments: [apartment] }
  const selectedFloor = ref(null)
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  const directLink = '/?floor=00&apartment=A-0-3&utm_source=test#model'
  await router.push(directLink)

  const push = vi.spyOn(router, 'push')
  const replace = vi.spyOn(router, 'replace')
  const selectFloorByNumber = vi.fn(() => {
    selectedFloor.value = floor
  })

  try {
    mountQuerySync(router, {
      threeScene: ref({ selectFloorByNumber }),
      selectedFloor,
      selectedApartment,
      onClose: vi.fn(),
      onApartmentSelect: (item) => {
        selectedApartment.value = item
      },
      onApartmentBack: vi.fn(),
    })

    await nextTick()

    expect(selectFloorByNumber).toHaveBeenCalledExactlyOnceWith(0)
    expect(selectedApartment.value).toEqual(apartment)
    expect(push).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
    expect(router.currentRoute.value.fullPath).toBe(directLink)
  } finally {
    push.mockRestore()
    replace.mockRestore()
  }
})

it('pushes a history entry when the user selects a floor', async () => {
  const selectedFloor = ref(null)
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?utm_source=test#model')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  const push = vi.spyOn(router, 'push')
  const replace = vi.spyOn(router, 'replace')

  try {
    selectedFloor.value = { floorNumber: 0, apartments: [] }

    await vi.waitFor(() => {
      expect(router.currentRoute.value.query).toEqual({ utm_source: 'test', floor: '0' })
    })

    expect(push).toHaveBeenCalledExactlyOnceWith({
      query: { utm_source: 'test', floor: 0 },
      hash: '#model',
    })
    expect(replace).not.toHaveBeenCalled()
    expect(router.currentRoute.value.hash).toBe('#model')
  } finally {
    push.mockRestore()
    replace.mockRestore()
  }
})

it('pushes a history entry when the user opens apartment details', async () => {
  const apartment = { id: 'A-0-3', status: 'available' }
  const selectedFloor = ref({ floorNumber: 0, apartments: [apartment] })
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=0&utm_source=test#model')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  const push = vi.spyOn(router, 'push')
  const replace = vi.spyOn(router, 'replace')

  try {
    selectedApartment.value = apartment

    await vi.waitFor(() => {
      expect(router.currentRoute.value.query).toEqual({
        utm_source: 'test',
        floor: '0',
        apartment: 'A-0-3',
      })
    })

    expect(push).toHaveBeenCalledExactlyOnceWith({
      query: { utm_source: 'test', floor: 0, apartment: 'A-0-3' },
      hash: '#model',
    })
    expect(replace).not.toHaveBeenCalled()
    expect(router.currentRoute.value.hash).toBe('#model')
  } finally {
    push.mockRestore()
    replace.mockRestore()
  }
})

it('replaces the history entry when the user switches apartments', async () => {
  const firstApartment = { id: 'A-0-1', status: 'available' }
  const secondApartment = { id: 'A-0-3', status: 'available' }
  const selectedFloor = ref({
    floorNumber: 0,
    apartments: [firstApartment, secondApartment],
  })
  const selectedApartment = ref(firstApartment)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=0&apartment=A-0-1&utm_source=test#model')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  const push = vi.spyOn(router, 'push')
  const replace = vi.spyOn(router, 'replace')

  try {
    selectedApartment.value = secondApartment

    await vi.waitFor(() => {
      expect(router.currentRoute.value.query).toEqual({
        utm_source: 'test',
        floor: '0',
        apartment: 'A-0-3',
      })
    })

    expect(replace).toHaveBeenCalledExactlyOnceWith({
      query: { utm_source: 'test', floor: 0, apartment: 'A-0-3' },
      hash: '#model',
    })
    expect(push).not.toHaveBeenCalled()
    expect(router.currentRoute.value.hash).toBe('#model')
  } finally {
    push.mockRestore()
    replace.mockRestore()
  }
})

it('returns to the floor panel when navigating back from apartment details', async () => {
  const apartment = { id: 'A-0-3', status: 'available' }
  const selectedFloor = ref({ floorNumber: 0, apartments: [apartment] })
  const selectedApartment = ref(apartment)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  const floorUrl = '/?floor=00&utm_source=test#model'
  await router.push(floorUrl)
  await router.push('/?floor=0&apartment=A-0-3&utm_source=test#model')

  const onApartmentBack = vi.fn(() => {
    selectedApartment.value = null
  })

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect: vi.fn(),
    onApartmentBack,
  })

  const push = vi.spyOn(router, 'push')

  try {
    router.back()

    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toBe(floorUrl)
      expect(selectedApartment.value).toBeNull()
    })

    expect(selectedFloor.value?.floorNumber).toBe(0)
    expect(onApartmentBack).toHaveBeenCalledOnce()
    expect(push).not.toHaveBeenCalled()
  } finally {
    push.mockRestore()
  }
})

it('reopens apartment details when navigating forward', async () => {
  const apartment = { id: 'A-0-3', status: 'available' }
  const selectedFloor = ref({ floorNumber: 0, apartments: [apartment] })
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  const floorUrl = '/?floor=0&utm_source=test#model'
  const apartmentUrl = '/?floor=00&apartment=A-0-3&utm_source=test#model'

  await router.push(floorUrl)
  await router.push(apartmentUrl)
  router.back()

  await vi.waitFor(() => {
    expect(router.currentRoute.value.fullPath).toBe(floorUrl)
  })

  const onApartmentSelect = vi.fn((item) => {
    selectedApartment.value = item
  })

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect,
    onApartmentBack: vi.fn(),
  })

  const push = vi.spyOn(router, 'push')

  try {
    router.forward()

    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toBe(apartmentUrl)
      expect(selectedApartment.value).toEqual(apartment)
    })

    expect(onApartmentSelect).toHaveBeenCalledExactlyOnceWith(apartment)
    expect(push).not.toHaveBeenCalled()
  } finally {
    push.mockRestore()
  }
})

it('closes the floor panel when navigating back to an unselected scene', async () => {
  const selectedFloor = ref({ floorNumber: 0, apartments: [] })
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  const sceneUrl = '/?utm_source=test#model'
  await router.push(sceneUrl)
  await router.push('/?floor=0&utm_source=test#model')

  const onClose = vi.fn(() => {
    selectedFloor.value = null
    selectedApartment.value = null
  })

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose,
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  const push = vi.spyOn(router, 'push')

  try {
    router.back()

    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toBe(sceneUrl)
      expect(selectedFloor.value).toBeNull()
    })

    expect(onClose).toHaveBeenCalledOnce()
    expect(push).not.toHaveBeenCalled()
  } finally {
    push.mockRestore()
  }
})

it('opens a reserved apartment from a direct link', async () => {
  const apartment = { id: 'A-0-2', status: 'reserved' }
  const floor = { floorNumber: 0, apartments: [apartment] }
  const selectedFloor = ref(null)
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  const directLink = '/?floor=0&apartment=A-0-2'
  await router.push(directLink)

  const selectFloorByNumber = vi.fn(() => {
    selectedFloor.value = floor
  })
  const onApartmentSelect = vi.fn((item) => {
    selectedApartment.value = item
  })

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect,
    onApartmentBack: vi.fn(),
  })

  await nextTick()

  expect(selectFloorByNumber).toHaveBeenCalledExactlyOnceWith(0)
  expect(onApartmentSelect).toHaveBeenCalledExactlyOnceWith(apartment)
  expect(selectedApartment.value).toEqual(apartment)
  expect(router.currentRoute.value.fullPath).toBe(directLink)
})

it('keeps the linked floor when the apartment belongs to another floor', async () => {
  const floors = [
    { floorNumber: 0, apartments: [{ id: 'A-0-1', status: 'available' }] },
    { floorNumber: 1, apartments: [{ id: 'A-1-1', status: 'available' }] },
  ]
  const selectedFloor = ref(null)
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=0&apartment=A-1-1&utm_source=test#model')

  const selectFloorByNumber = vi.fn((floorNumber) => {
    selectedFloor.value = floors.find((floor) => floor.floorNumber === floorNumber) ?? null
  })
  const onApartmentSelect = vi.fn((apartment) => {
    selectedApartment.value = apartment
  })

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect,
    onApartmentBack: vi.fn(),
  })

  await vi.waitFor(() => {
    expect(router.currentRoute.value.query).toEqual({ floor: '0', utm_source: 'test' })
  })

  expect(router.currentRoute.value.hash).toBe('#model')
  expect(selectFloorByNumber).toHaveBeenCalledExactlyOnceWith(0)
  expect(selectedFloor.value?.floorNumber).toBe(0)
  expect(selectedApartment.value).toBeNull()
  expect(onApartmentSelect).not.toHaveBeenCalled()
})

it('preserves repeated query values when selecting an apartment', async () => {
  const apartment = { id: 'A-0-3', status: 'available' }
  const selectedFloor = ref({ floorNumber: 0, apartments: [apartment] })
  const selectedApartment = ref(null)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })

  await router.push('/?floor=0&tag=a&tag=b&utm_source=test#model')

  mountQuerySync(router, {
    threeScene: ref({ selectFloorByNumber: vi.fn() }),
    selectedFloor,
    selectedApartment,
    onClose: vi.fn(),
    onApartmentSelect: vi.fn(),
    onApartmentBack: vi.fn(),
  })

  selectedApartment.value = apartment

  await vi.waitFor(() => {
    expect(router.currentRoute.value.query).toEqual({
      floor: '0',
      apartment: 'A-0-3',
      tag: ['a', 'b'],
      utm_source: 'test',
    })
  })

  expect(router.currentRoute.value.hash).toBe('#model')
})
