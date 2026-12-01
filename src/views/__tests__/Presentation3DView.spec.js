import { toRaw } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, shallowMount } from '@vue/test-utils'
import ThreeScene from '../../components/three/ThreeScene.vue'
import Presentation3DView from '../Presentation3DView.vue'

vi.mock('@/composables/usePresentationQuerySync', () => ({
  usePresentationQuerySync: vi.fn(),
}))

enableAutoUnmount(afterEach)

const openFloorPlan = async (beforeOpen) => {
  const wrapper = shallowMount(Presentation3DView, {
    attachTo: document.body,
    global: {
      stubs: {
        PresentationPanel: {
          emits: ['open-floor-plan'],
          template:
            '<button type="button" @click="$emit(\'open-floor-plan\')">Rzut mieszkania</button>',
        },
      },
    },
  })
  const apartment = { id: 'a', number: 'A-1', area: 48.5, floorPlanType: 'studio' }
  const scene = wrapper.getComponent(ThreeScene)

  scene.vm.$emit('floor-selected', { floorNumber: 1, apartments: [apartment] })
  scene.vm.$emit('apartment-selected', apartment)
  await wrapper.vm.$nextTick()

  beforeOpen?.(wrapper)
  const trigger = wrapper.get('button')
  trigger.element.focus()
  await trigger.trigger('click')

  return { wrapper, trigger }
}

describe('Presentation3DView floor plan dialog', () => {
  it('labels the dialog with the heading containing the apartment number', async () => {
    const { wrapper } = await openFloorPlan()
    const dialog = wrapper.get('[role="dialog"]')
    const heading = dialog.get('h2')
    const headingId = heading.attributes('id')

    expect(headingId).toBeTruthy()
    expect(dialog.attributes('aria-labelledby')).toBe(headingId)
    expect(heading.text()).toBe('Mieszkanie A-1')
  })

  it('moves focus to the close button when opening the floor plan', async () => {
    const { wrapper } = await openFloorPlan()
    const closeButton = wrapper.get('[aria-label="Zamknij rzut mieszkania"]')

    expect(document.activeElement).toBe(closeButton.element)
  })

  it('focuses the dialog when the close button ref is unavailable', async () => {
    let closeButtonValue
    try {
      const { wrapper } = await openFloorPlan((view) => {
        const { floorPlanCloseButton } = toRaw(view.vm.$.setupState)
        closeButtonValue = vi.spyOn(floorPlanCloseButton, 'value', 'get').mockReturnValue(null)
      })

      expect(document.activeElement).toBe(wrapper.get('[role="dialog"]').element)
    } finally {
      closeButtonValue?.mockRestore()
    }
  })

  it('moves focus from the dialog to its first focusable control on Tab', async () => {
    const { wrapper } = await openFloorPlan()
    const dialog = wrapper.get('[role="dialog"]')
    const closeButton = dialog.get('[aria-label="Zamknij rzut mieszkania"]')

    // jsdom does not calculate layout.
    vi.spyOn(closeButton.element, 'getClientRects').mockReturnValue([{}])

    dialog.element.focus()
    expect(document.activeElement).toBe(dialog.element)

    await dialog.trigger('keydown', { key: 'Tab' })

    expect(document.activeElement).toBe(closeButton.element)
  })

  it('wraps focus from the last control to the first on Tab', async () => {
    const { wrapper } = await openFloorPlan()
    const dialog = wrapper.get('[role="dialog"]')
    const closeButton = dialog.get('[aria-label="Zamknij rzut mieszkania"]')
    const lastButton = document.createElement('button')
    lastButton.type = 'button'
    lastButton.textContent = 'Dodatkowa akcja'
    dialog.element.append(lastButton)

    vi.spyOn(closeButton.element, 'getClientRects').mockReturnValue([{}])
    vi.spyOn(lastButton, 'getClientRects').mockReturnValue([{}])

    lastButton.focus()
    expect(document.activeElement).toBe(lastButton)

    await dialog.trigger('keydown', { key: 'Tab' })

    expect(document.activeElement).toBe(closeButton.element)
  })

  it('wraps focus from the first control to the last on Shift+Tab', async () => {
    const { wrapper } = await openFloorPlan()
    const dialog = wrapper.get('[role="dialog"]')
    const closeButton = dialog.get('[aria-label="Zamknij rzut mieszkania"]')
    const lastButton = document.createElement('button')
    lastButton.type = 'button'
    lastButton.textContent = 'Dodatkowa akcja'
    dialog.element.append(lastButton)

    vi.spyOn(closeButton.element, 'getClientRects').mockReturnValue([{}])
    vi.spyOn(lastButton, 'getClientRects').mockReturnValue([{}])

    expect(document.activeElement).toBe(closeButton.element)

    await closeButton.trigger('keydown', { key: 'Tab', shiftKey: true })

    expect(document.activeElement).toBe(lastButton)
  })

  it('restores focus to the opener after closing the floor plan with Escape', async () => {
    const { wrapper, trigger } = await openFloorPlan()
    const closeButton = wrapper.get('[aria-label="Zamknij rzut mieszkania"]')

    await closeButton.trigger('keydown', { key: 'Escape' })
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('closes the floor plan and restores focus when the backdrop is clicked', async () => {
    const { wrapper, trigger } = await openFloorPlan()
    const backdrop = wrapper.get('.floor-plan-modal__backdrop')

    await backdrop.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(document.activeElement).toBe(trigger.element)
  })

  it('closes the floor plan when the selected apartment changes', async () => {
    const { wrapper } = await openFloorPlan()
    const scene = wrapper.getComponent(ThreeScene)
    const nextApartment = { id: 'b', number: 'A-2', area: 52, floorPlanType: 'studio' }

    expect(wrapper.get('[role="dialog"] h2').text()).toBe('Mieszkanie A-1')

    scene.vm.$emit('apartment-selected', nextApartment)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('restores body scrolling when the view unmounts with an open floor plan', async () => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'auto'

    try {
      const { wrapper } = await openFloorPlan()
      expect(wrapper.get('[role="dialog"]').exists()).toBe(true)
      expect(document.body.style.overflow).toBe('hidden')

      wrapper.unmount()

      expect(document.body.style.overflow).toBe('auto')
    } finally {
      document.body.style.overflow = originalOverflow
    }
  })

  it('restores the previous body overflow after closing the floor plan', async () => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'auto'

    try {
      const { wrapper } = await openFloorPlan()
      const closeButton = wrapper.get('[aria-label="Zamknij rzut mieszkania"]')

      expect(document.body.style.overflow).toBe('hidden')

      await closeButton.trigger('click')

      expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
      expect(document.body.style.overflow).toBe('auto')
    } finally {
      document.body.style.overflow = originalOverflow
    }
  })
})
