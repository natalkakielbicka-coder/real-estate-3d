import { disposeMeshResources } from './disposeMeshResources'

export const removeApartmentPreview = ({ apartmentPreview }) => {
  if (!apartmentPreview) {
    return
  }

  disposeMeshResources(apartmentPreview)
  apartmentPreview.removeFromParent()
}
