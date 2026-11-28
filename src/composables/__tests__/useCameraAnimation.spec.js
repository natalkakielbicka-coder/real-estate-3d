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

  it('settles both vectors at their exact targets once both are within the threshold', () => {
    const camera = new PerspectiveCamera()
    const controls = { target: new Vector3() }
    const { setCameraTarget, updateCameraAnimation } = useCameraAnimation({
      camera,
      controls,
      animationSpeed: 0.5,
      animationThreshold: 0.3,
    })

    setCameraTarget(new Vector3(1, 0, 0), new Vector3(0, 2, 0))

    updateCameraAnimation()
    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([0.75, 0, 0])
    expect(controls.target.toArray()).toEqual([0, 1.5, 0])

    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([1, 0, 0])
    expect(controls.target.toArray()).toEqual([0, 2, 0])
  })

  it('finishes at the latest target when the destination changes mid-animation', () => {
    const camera = new PerspectiveCamera()
    const controls = { target: new Vector3() }
    const { setCameraTarget, updateCameraAnimation } = useCameraAnimation({
      camera,
      controls,
      animationSpeed: 0.5,
      animationThreshold: 0.3,
    })

    setCameraTarget(new Vector3(4, 0, 0), new Vector3(0, 4, 0))
    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([2, 0, 0])
    expect(controls.target.toArray()).toEqual([0, 2, 0])

    setCameraTarget(new Vector3(1, 0, 0), new Vector3(0, 1, 0))
    updateCameraAnimation()
    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([1, 0, 0])
    expect(controls.target.toArray()).toEqual([0, 1, 0])
  })

  it('restores the camera position and controls target saved before focusing', () => {
    const camera = new PerspectiveCamera()
    camera.position.set(6, 5, 8)
    const controls = { target: new Vector3(0, 1.5, 0) }

    const {
      setCameraTarget,
      updateCameraAnimation,
      saveCurrentCameraPosition,
      restorePreviousCameraPosition,
    } = useCameraAnimation({
      camera,
      controls,
      animationSpeed: 1,
      animationThreshold: 0.02,
    })

    saveCurrentCameraPosition()

    setCameraTarget(new Vector3(2, 3, 4), new Vector3(1, 2, 1))
    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([2, 3, 4])
    expect(controls.target.toArray()).toEqual([1, 2, 1])

    restorePreviousCameraPosition()
    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([6, 5, 8])
    expect(controls.target.toArray()).toEqual([0, 1.5, 0])
  })

  it('keeps the current view when the saved camera view has been cleared', () => {
    const camera = new PerspectiveCamera()
    camera.position.set(6, 5, 8)
    const controls = { target: new Vector3(0, 1.5, 0) }

    const {
      setCameraTarget,
      updateCameraAnimation,
      saveCurrentCameraPosition,
      clearSavedCameraPosition,
      restorePreviousCameraPosition,
    } = useCameraAnimation({
      camera,
      controls,
      animationSpeed: 1,
      animationThreshold: 0.02,
    })

    saveCurrentCameraPosition()
    setCameraTarget(new Vector3(2, 3, 4), new Vector3(1, 2, 1))
    updateCameraAnimation()

    clearSavedCameraPosition()
    restorePreviousCameraPosition()
    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([2, 3, 4])
    expect(controls.target.toArray()).toEqual([1, 2, 1])
  })

  it('replaces an active animation with an immediate camera transition', () => {
    const camera = new PerspectiveCamera()
    const controls = { target: new Vector3() }
    const { setCameraTarget, updateCameraAnimation } = useCameraAnimation({
      camera,
      controls,
      animationSpeed: 0.5,
      animationThreshold: 0.02,
    })

    setCameraTarget(new Vector3(8, 0, 0), new Vector3(0, 8, 0))
    updateCameraAnimation()

    const cameraTarget = new Vector3(2, 3, 4)
    const controlsTarget = new Vector3(1, 2, 1)
    setCameraTarget(cameraTarget, controlsTarget, { immediate: true })

    expect(camera.position.toArray()).toEqual([2, 3, 4])
    expect(controls.target.toArray()).toEqual([1, 2, 1])

    updateCameraAnimation()

    expect(camera.position.toArray()).toEqual([2, 3, 4])
    expect(controls.target.toArray()).toEqual([1, 2, 1])
  })

  it('moves and restores the camera immediately when animation is disabled by default', () => {
    const camera = new PerspectiveCamera()
    camera.position.set(6, 5, 8)
    const controls = { target: new Vector3(0, 1.5, 0) }
    const { setCameraTarget, saveCurrentCameraPosition, restorePreviousCameraPosition } =
      useCameraAnimation({
        camera,
        controls,
        animationSpeed: 0.5,
        animationThreshold: 0.02,
        immediateByDefault: true,
      })

    saveCurrentCameraPosition()
    setCameraTarget(new Vector3(2, 3, 4), new Vector3(1, 2, 1))

    expect(camera.position.toArray()).toEqual([2, 3, 4])
    expect(controls.target.toArray()).toEqual([1, 2, 1])

    restorePreviousCameraPosition()

    expect(camera.position.toArray()).toEqual([6, 5, 8])
    expect(controls.target.toArray()).toEqual([0, 1.5, 0])
  })
})
