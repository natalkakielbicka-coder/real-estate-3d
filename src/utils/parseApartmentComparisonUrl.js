export const parseApartmentComparisonUrl = (currentUrl, catalogIds, maxApartments) => {
  const { searchParams } = new URL(currentUrl)
  const knownIds = new Set(catalogIds)
  const requestedIds = [
    ...new Set(searchParams.getAll('compare').map((id) => id.trim()).filter(Boolean)),
  ]

  return {
    hasComparison: searchParams.has('compare'),
    apartmentIds: requestedIds.filter((id) => knownIds.has(id)).slice(0, maxApartments),
    missingApartmentIds: requestedIds.filter((id) => !knownIds.has(id)),
  }
}