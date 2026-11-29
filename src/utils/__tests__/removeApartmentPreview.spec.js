import { describe, expect, it, vi } from 'vitest'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { removeApartmentPreview } from '../removeApartmentPreview'

describe('removeApartmentPreview', () => {
  it('detaches the preview group and disposes its mesh resources', () => {
    const building = new Group()
    const apartmentPreview = new Group()
    const geometry = new BoxGeometry()
    const material = new MeshBasicMaterial()
    const disposeGeometry = vi.spyOn(geometry, 'dispose')
    const disposeMaterial = vi.spyOn(material, 'dispose')

    apartmentPreview.add(new Mesh(geometry, material))
    building.add(apartmentPreview)

    removeApartmentPreview({ apartmentPreview, building })

    expect(apartmentPreview.parent).toBeNull()
    expect(building.children).not.toContain(apartmentPreview)
    expect(disposeGeometry).toHaveBeenCalledOnce()
    expect(disposeMaterial).toHaveBeenCalledOnce()
  })
})
