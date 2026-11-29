import { disposeMeshResources } from './disposeMeshResources'

export const removeApartmentPreview = ({ apartmentPreview, building }) => {
  if (!apartmentPreview) {
    return
  }

  disposeMeshResources(apartmentPreview)

  building.remove(apartmentPreview)
}
