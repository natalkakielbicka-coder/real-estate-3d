import { describe, expect, it, vi } from 'vitest'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { disposeThreeScene } from '../disposeThreeScene'

describe('disposeThreeScene', () => {
  it('disposes controls and renderer and removes the canvas', () => {
    const host = document.createElement('div')
    const canvas = document.createElement('canvas')
    host.append(canvas)

    const controls = { dispose: vi.fn() }
    const renderer = { dispose: vi.fn(), domElement: canvas }

    disposeThreeScene({ controls, renderer })

    expect(controls.dispose).toHaveBeenCalledOnce()
    expect(renderer.dispose).toHaveBeenCalledOnce()
    expect(host.contains(canvas)).toBe(false)
  })

  it('disposes mesh geometries and both single and array materials', () => {
    const building = new Group()
    const geometry = new BoxGeometry()
    const material = new MeshBasicMaterial()
    const groundGeometry = new BoxGeometry()
    const groundMaterials = [new MeshBasicMaterial(), new MeshBasicMaterial()]
    const ground = new Mesh(groundGeometry, groundMaterials)
    building.add(new Mesh(geometry, material))

    const disposeSpies = [geometry, material, groundGeometry, ...groundMaterials].map((resource) =>
      vi.spyOn(resource, 'dispose'),
    )

    disposeThreeScene({ building, ground })

    for (const dispose of disposeSpies) {
      expect(dispose).toHaveBeenCalledOnce()
    }
  })

  it('disposes resources shared by the building and ground only once', () => {
    const geometry = new BoxGeometry()
    const material = new MeshBasicMaterial()
    const disposeGeometry = vi.spyOn(geometry, 'dispose')
    const disposeMaterial = vi.spyOn(material, 'dispose')

    const building = new Group()
    building.add(new Mesh(geometry, material))
    const ground = new Mesh(geometry, [material, material])

    disposeThreeScene({ building, ground })

    expect(disposeGeometry).toHaveBeenCalledOnce()
    expect(disposeMaterial).toHaveBeenCalledOnce()
  })

  it('skips missing entries and disposes the remaining materials', () => {
    const material = new MeshBasicMaterial()
    const disposeMaterial = vi.spyOn(material, 'dispose')
    const ground = new Mesh(new BoxGeometry(), [null, undefined, material])
    const controls = { dispose: vi.fn() }

    disposeThreeScene({ ground, controls })

    expect(disposeMaterial).toHaveBeenCalledOnce()
    expect(controls.dispose).toHaveBeenCalledOnce()
  })

  it('tracks disposed resources separately for each cleanup', () => {
    const geometry = new BoxGeometry()
    const material = new MeshBasicMaterial()
    const disposeGeometry = vi.spyOn(geometry, 'dispose')
    const disposeMaterial = vi.spyOn(material, 'dispose')
    const firstGround = new Mesh(geometry, material)
    const secondGround = new Mesh(geometry, material)

    disposeThreeScene({ ground: firstGround })
    disposeThreeScene({ ground: secondGround })

    expect(disposeGeometry).toHaveBeenCalledTimes(2)
    expect(disposeMaterial).toHaveBeenCalledTimes(2)
  })

  it('cleans up a partially initialized scene without a renderer', () => {
    const geometry = new BoxGeometry()
    const material = new MeshBasicMaterial()
    const disposeGeometry = vi.spyOn(geometry, 'dispose')
    const disposeMaterial = vi.spyOn(material, 'dispose')
    const building = new Mesh(geometry, material)
    const controls = { dispose: vi.fn() }

    disposeThreeScene({ building, controls, renderer: null })

    expect(disposeGeometry).toHaveBeenCalledOnce()
    expect(disposeMaterial).toHaveBeenCalledOnce()
    expect(controls.dispose).toHaveBeenCalledOnce()
  })
})
