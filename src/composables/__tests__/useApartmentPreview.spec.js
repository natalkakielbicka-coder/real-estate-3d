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

  it('clears the previous preview when selecting an empty floor', () => {
    const building = new Group()
    const occupiedFloor = new Group()
    const emptyFloor = new Group()
    occupiedFloor.userData.apartments = [{ id: 'A-1-1', status: 'available' }]
    emptyFloor.userData.apartments = []
    building.add(occupiedFloor, emptyFloor)

    const { showApartmentsForFloor, getApartmentPreview } = useApartmentPreview({
      buildingConfig: { width: 3.6, depth: 2.4, floorHeight: 0.7 },
      apartmentStatuses: {},
      getBuilding: () => building,
      clearHoveredApartment: vi.fn(),
      updateApartmentsSelection: vi.fn(),
    })

    showApartmentsForFloor(occupiedFloor)
    const previousPreview = getApartmentPreview()
    expect(previousPreview.parent).toBe(building)
    expect(occupiedFloor.visible).toBe(false)

    showApartmentsForFloor(emptyFloor)

    expect(getApartmentPreview()).toBeNull()
    expect(previousPreview.parent).toBeNull()
    expect(occupiedFloor.visible).toBe(true)
    expect(emptyFloor.visible).toBe(true)
    expect(building.children).toEqual([occupiedFloor, emptyFloor])
  })
})
