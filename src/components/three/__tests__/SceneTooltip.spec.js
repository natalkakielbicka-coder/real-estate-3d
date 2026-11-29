import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import SceneTooltip from '../SceneTooltip.vue'

enableAutoUnmount(afterEach)

describe('SceneTooltip', () => {
  it.each([
    [1, '1 pokój'],
    [2, '2 pokoje'],
    [5, '5 pokoi'],
  ])('displays %i rooms as "%s" in the apartment tooltip', (rooms, label) => {
    const wrapper = mount(SceneTooltip, {
      props: {
        tooltip: {
          visible: true,
          type: 'apartment',
          title: 'Mieszkanie 2.1',
          status: 'available',
          x: 100,
          y: 80,
          area: '45 m²',
          floor: 2,
          rooms,
          price: '500 000 zł',
        },
      },
    })

    expect(wrapper.get('.scene-tooltip').text()).toContain(label)
  })
})
