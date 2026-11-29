import { disposeMeshResources } from './disposeMeshResources'

export const disposeThreeScene = ({ building, ground, controls, renderer }) => {
  disposeMeshResources(building, ground)

  controls?.dispose()

  if (!renderer) {
    return
  }

  renderer.dispose()
  renderer.domElement.remove()
}
