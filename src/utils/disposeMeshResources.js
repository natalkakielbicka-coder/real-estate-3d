export const disposeMeshResources = (...roots) => {
  const disposedResources = new Set()

  const disposeResource = (resource) => {
    if (!resource || disposedResources.has(resource)) return

    resource.dispose()
    disposedResources.add(resource)
  }

  for (const root of roots) {
    root?.traverse((object) => {
      if (!object.isMesh) return

      disposeResource(object.geometry)

      if (Array.isArray(object.material)) {
        object.material.forEach(disposeResource)
      } else {
        disposeResource(object.material)
      }
    })
  }
}
