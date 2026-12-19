import { getApartmentPricePerSquareMeter } from './getApartmentPricePerSquareMeter'

export const sortApartmentsByPricePerSquareMeter = (apartments, direction = 'asc') => {
  return [...apartments].sort((a, b) => {
    const priceA = getApartmentPricePerSquareMeter(a) ?? Infinity
    const priceB = getApartmentPricePerSquareMeter(b) ?? Infinity

    return direction === 'desc' ? priceB - priceA : priceA - priceB
  })
}
