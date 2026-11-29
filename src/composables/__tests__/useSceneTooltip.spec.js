import { describe, expect, it } from 'vitest'
import { createBuildingMesh } from '../../utils/createBuildingMesh'
import { useSceneTooltip } from '../useSceneTooltip'

describe('useSceneTooltip floor availability', () => {
  it('shows availability for a floor mesh without stored counts', () => {
    const building = createBuildingMesh({
      buildingData: {
        id: 'building-a',
        name: 'Budynek A',
        floors: [
          {
            floorNumber: 1,
            apartments: [{ status: 'available' }, { status: 'reserved' }, { status: 'sold' }],
          },
        ],
      },
      buildingWidth: 3.6,
      buildingDepth: 2.4,
      floorHeight: 0.7,
      floorGap: 0.06,
    })
    const floor = building.children.find((object) => object.userData.type === 'floor')
    const { tooltip, showTooltip } = useSceneTooltip()

    expect(floor.userData).not.toHaveProperty('apartmentCount')
    expect(floor.userData).not.toHaveProperty('availableApartments')

    showTooltip(floor, { clientX: 100, clientY: 80 }, { left: 0, top: 0 })

    expect(tooltip.value.description).toBe('1 z 3 dostępnych')
  })

  it.each([
    {
      name: 'a floor with mixed apartment statuses',
      statuses: ['available', 'reserved', 'available', 'sold'],
      description: '2 z 4 dostępnych',
    },
    {
      name: 'an empty floor',
      statuses: [],
      description: '0 z 0 dostępnych',
    },
  ])('calculates availability for $name from the apartment list', ({ statuses, description }) => {
    const { tooltip, showTooltip } = useSceneTooltip()
    const floor = {
      userData: {
        type: 'floor',
        floorNumber: 1,
        apartments: statuses.map((status) => ({ status })),
        availableApartments: 1,
        apartmentCount: 10,
      },
    }

    showTooltip(floor, { clientX: 100, clientY: 80 }, { left: 0, top: 0 })

    expect(tooltip.value).toMatchObject({
      visible: true,
      type: 'floor',
      description,
    })
  })

  describe('useSceneTooltip apartment details', () => {
    it.each(['available', 'sold'])('shows details for a %s apartment', (status) => {
      const { tooltip, showTooltip } = useSceneTooltip()

      const apartment = {
        userData: {
          type: 'apartment',
          number: 'A-12',
          status,
          area: 48.5,
          floorNumber: 2,
          rooms: 2,
          price: 420_000,
        },
      }

      showTooltip(apartment, { clientX: 100, clientY: 80 }, { left: 0, top: 0 })

      expect(tooltip.value).toMatchObject({
        visible: true,
        type: 'apartment',
        title: 'A-12',
        status,
        area: '48.5 m²',
        floor: 'Piętro 2',
        rooms: 2,
      })
    })
  })

  it('hides the previous tooltip when given an unsupported object', () => {
    const { tooltip, showTooltip } = useSceneTooltip()
    const event = { clientX: 100, clientY: 80 }
    const rect = { left: 0, top: 0 }
    const floor = { userData: { type: 'floor', floorNumber: 1, apartments: [] } }

    showTooltip(floor, event, rect)
    expect(tooltip.value.visible).toBe(true)

    showTooltip({ userData: { type: 'roof' } }, event, rect)
    expect(tooltip.value.visible).toBe(false)
  })

  it.each([
    { floorNumber: undefined, selectedFloor: undefined, expected: '—' },
    {
      floorNumber: undefined,
      selectedFloor: { userData: { floorNumber: 2 } },
      expected: 'Piętro 2',
    },
    { floorNumber: 0, selectedFloor: { userData: { floorNumber: 2 } }, expected: 'Parter' },
  ])('shows $expected as the apartment floor label', ({ floorNumber, selectedFloor, expected }) => {
    const { tooltip, showTooltip } = useSceneTooltip()
    const apartment = {
      userData: { type: 'apartment', floorNumber, area: 38, rooms: 1, price: 475_000 },
    }

    showTooltip(apartment, { clientX: 100, clientY: 80 }, { left: 0, top: 0 }, selectedFloor)

    expect(tooltip.value.floor).toBe(expected)
  })

  describe('useSceneTooltip position', () => {
    it('positions the tooltip relative to the scene container and updates it on pointer movement', () => {
      const { tooltip, showTooltip } = useSceneTooltip()
      const floor = { userData: { type: 'floor', floorNumber: 1, apartments: [] } }
      const rect = { left: 40, top: 25 }

      showTooltip(floor, { clientX: 180, clientY: 100 }, rect)
      expect(tooltip.value).toMatchObject({ x: 68, y: 75 })

      showTooltip(floor, { clientX: 200, clientY: 90 }, rect)
      expect(tooltip.value).toMatchObject({ x: 88, y: 65 })
    })
  })
})
