export const buildApartmentComparisonUrl = (currentUrl, apartmentIds) => {
  const url = new URL(currentUrl)

  url.searchParams.delete('floor')
  url.searchParams.delete('apartment')
  url.searchParams.delete('compare')

  for (const apartmentId of apartmentIds) {
    url.searchParams.append('compare', apartmentId)
  }

  return url.href
}
