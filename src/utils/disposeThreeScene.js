const disposeObject3D = (object, disposeResource) => {
  object?.traverse((child) => {
    if (!child.isMesh) {
      return
    }

    disposeResource(child.geometry)

    if (Array.isArray(child.material)) {
      child.material.forEach(disposeResource)
      return
    }

    disposeResource(child.material)
  })
}

export const disposeThreeScene = ({ building, ground, controls, renderer }) => {
  const disposedResources = new Set()

  const disposeResource = (resource) => {
    if (!resource || disposedResources.has(resource)) return

    resource.dispose()
    disposedResources.add(resource)
  }

  disposeObject3D(building, disposeResource)
  disposeObject3D(ground, disposeResource)

  controls?.dispose()

  if (!renderer) {
    return
  }

  renderer.dispose()
  renderer.domElement.remove()
}
