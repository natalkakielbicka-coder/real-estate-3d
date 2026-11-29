import { describe, expect, it } from 'vitest'
import { Group } from 'three'
import { createApartmentPreview } from '../createApartmentPreview'

describe('createApartmentPreview', () => {
  it.each([
    { floorNumber: 0, apartmentCount: 4, expectedColumns: 2 },
    { floorNumber: 2, apartmentCount: 5, expectedColumns: 3 },
  ])(
    'creates $expectedColumns columns and preserves apartment metadata for floor $floorNumber',
    ({ floorNumber, apartmentCount, expectedColumns }) => {
      const floor = new Group()
      const apartments = Array.from({ length: apartmentCount }, (_, index) => ({
        id: `A-${floorNumber}-${index + 1}`,
        status: 'available',
      }))
      floor.userData = { floorNumber, apartments }

      const preview = createApartmentPreview({
        floor,
        buildingWidth: 3.6,
        buildingDepth: 2.4,
        floorHeight: 0.7,
        apartmentStatuses: {},
      })

      expect(preview.children).toHaveLength(apartmentCount)
      expect(new Set(preview.children.map((mesh) => mesh.userData.targetX)).size).toBe(
        expectedColumns,
      )

      preview.children.forEach((mesh, index) => {
        expect(mesh.userData).toMatchObject({
          type: 'apartment',
          id: apartments[index].id,
          status: apartments[index].status,
          floorNumber,
        })
      })
    },
  )

  it('places all apartments at their final positions and scale in immediate mode', () => {
    const floor = new Group()
    floor.position.y = 2
    floor.userData.apartments = [
      { id: 'A-2-1', status: 'available' },
      { id: 'A-2-2', status: 'reserved' },
    ]

    const preview = createApartmentPreview({
      floor,
      buildingWidth: 3.6,
      buildingDepth: 2.4,
      floorHeight: 0.7,
      apartmentStatuses: {},
      startY: 0,
      immediate: true,
    })

    expect(preview.children).toHaveLength(2)

    for (const mesh of preview.children) {
      const { targetX, targetZ, animationProgress, animationDelay } = mesh.userData

      expect(mesh.position.toArray()).toEqual([targetX, 2, targetZ])
      expect(mesh.scale.toArray()).toEqual([1, 1, 1])
      expect(animationProgress).toBe(1)
      expect(animationDelay).toBe(0)
    }
  })
})
