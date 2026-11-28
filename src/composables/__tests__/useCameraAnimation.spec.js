import { describe, expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { useCameraAnimation } from '../useCameraAnimation'

describe('useCameraAnimation', () => {
  it('copies the camera and controls targets when starting an animation', () => {
    const camera = new PerspectiveCamera()
    const controls = { target: new Vector3() }
    const { setCameraTarget, updateCameraAnimation } = useCameraAnimation({
      camera,
      controls,
      animationSpeed: 0.5,
      animationThreshold: 0.02,
    })

    const cameraTarget = new Vector3(4, 6, 8)
    const controlsTarget = new Vector3(2, 4, 6)

    setCameraTarget(cameraTarget, controlsTarget)

    cameraTarget.set(10, 10, 10)
    controlsTarget.set(20, 20, 20)

    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([2, 3, 4])
    expect(controls.target.toArray()).toEqual([1, 2, 3])
  })
})
