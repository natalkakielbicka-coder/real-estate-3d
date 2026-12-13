export const parseApartmentComparisonUrl = (currentUrl, catalogIds, maxApartments) => {
  const { searchParams } = new URL(currentUrl)
  const knownIds = new Set(catalogIds)
  const requestedIds = [
    ...new Set(
      searchParams
        .getAll('compare')
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ]

  const matchingIds = requestedIds.filter((id) => knownIds.has(id))

  return {
    hasComparison: searchParams.has('compare'),
    apartmentIds: matchingIds.slice(0, maxApartments),
    omittedByLimit: Math.max(0, matchingIds.length - maxApartments),
    missingApartmentIds: requestedIds.filter((id) => !knownIds.has(id)),
  }
}
