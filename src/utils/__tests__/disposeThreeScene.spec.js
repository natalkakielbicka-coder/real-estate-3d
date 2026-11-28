import { describe, expect, it, vi } from 'vitest'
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
})
