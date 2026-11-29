import { describe, expect, it, vi } from 'vitest'
import { Group } from 'three'
import { useApartmentPreview } from '../useApartmentPreview'

describe('useApartmentPreview', () => {
  it('restores the previous floor and replaces its preview when switching floors', () => {
    const building = new Group()
    const firstFloor = new Group()
    const secondFloor = new Group()
    firstFloor.userData.apartments = [{ id: 'A-1-1', status: 'available' }]
    secondFloor.userData.apartments = [{ id: 'A-2-1', status: 'available' }]
    building.add(firstFloor, secondFloor)

    const { showApartmentsForFloor, getApartmentPreview } = useApartmentPreview({
      buildingConfig: { width: 3.6, depth: 2.4, floorHeight: 0.7 },
      apartmentStatuses: {},
      getBuilding: () => building,
      clearHoveredApartment: vi.fn(),
      updateApartmentsSelection: vi.fn(),
    })

    showApartmentsForFloor(firstFloor)
    const firstPreview = getApartmentPreview()

    expect(firstFloor.visible).toBe(false)
    expect(firstPreview.parent).toBe(building)

    showApartmentsForFloor(secondFloor)
    const secondPreview = getApartmentPreview()

    expect(firstFloor.visible).toBe(true)
    expect(secondFloor.visible).toBe(false)
    expect(firstPreview.parent).toBeNull()
    expect(secondPreview.children[0].userData.id).toBe('A-2-1')
    expect(building.children).toEqual([firstFloor, secondFloor, secondPreview])
  })
})
