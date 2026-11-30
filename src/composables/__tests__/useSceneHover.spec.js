import { describe, expect, it } from 'vitest'
import { Color } from 'three'
import { useSceneHover } from '../useSceneHover'

describe('useSceneHover', () => {
  it('moves the hover highlight from one unselected floor to another', () => {
    const firstFloor = { material: { emissive: new Color(0x000000) } }
    const secondFloor = { material: { emissive: new Color(0x000000) } }
    const { setHoveredFloor } = useSceneHover({
      getSelectedFloor: () => null,
      getSelectedApartment: () => null,
    })

    setHoveredFloor(firstFloor)
    expect(firstFloor.material.emissive.getHex()).toBe(0x435047)

    setHoveredFloor(secondFloor)
    expect(firstFloor.material.emissive.getHex()).toBe(0x000000)
    expect(secondFloor.material.emissive.getHex()).toBe(0x435047)
  })

  it('preserves the selected floor highlight when hover is cleared', () => {
    const floor = { material: { emissive: new Color(0x000000) } }
    const { setHoveredFloor, clearHoveredFloor } = useSceneHover({
      getSelectedFloor: () => floor,
      getSelectedApartment: () => null,
    })

    setHoveredFloor(floor)
    expect(floor.material.emissive.getHex()).toBe(0x75624a)

    clearHoveredFloor()
    expect(floor.material.emissive.getHex()).toBe(0x75624a)
  })
})
