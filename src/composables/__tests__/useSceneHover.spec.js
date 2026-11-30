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

  it('moves the hover highlight from one unselected apartment to another', () => {
    const firstApartment = { material: { emissive: new Color(0x000000), emissiveIntensity: 0 } }
    const secondApartment = { material: { emissive: new Color(0x000000), emissiveIntensity: 0 } }
    const { setHoveredApartment } = useSceneHover({
      getSelectedFloor: () => null,
      getSelectedApartment: () => null,
    })

    setHoveredApartment(firstApartment)
    expect(firstApartment.material.emissive.getHex()).toBe(0x303630)
    expect(firstApartment.material.emissiveIntensity).toBe(0.8)

    setHoveredApartment(secondApartment)
    expect(firstApartment.material.emissive.getHex()).toBe(0x000000)
    expect(firstApartment.material.emissiveIntensity).toBe(0)
    expect(secondApartment.material.emissive.getHex()).toBe(0x303630)
    expect(secondApartment.material.emissiveIntensity).toBe(0.8)
  })

  it('restores the selected apartment highlight when hover is cleared', () => {
    const apartment = { material: { emissive: new Color(0x5a4936), emissiveIntensity: 0.8 } }
    const { setHoveredApartment, clearHoveredApartment } = useSceneHover({
      getSelectedFloor: () => null,
      getSelectedApartment: () => apartment,
    })

    setHoveredApartment(apartment)
    expect(apartment.material.emissive.getHex()).toBe(0x303630)

    clearHoveredApartment()
    expect(apartment.material.emissive.getHex()).toBe(0x5a4936)
    expect(apartment.material.emissiveIntensity).toBe(0.8)
  })
})
