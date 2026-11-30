import { SquadListing } from './Squad';

const normalize = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, ' ');
const splitWords = (value: string) =>
  value.split(/[^\p{L}\p{N}]+/u).filter(Boolean);

export function squadSearchToken(query: string): string | null {
  const first = splitWords(normalize(query))[0];
  return first && first.length >= 3 ? first : null;
}

export function filterSquads(
  listings: SquadListing[],
  query: string,
  localizedLabels?: (listing: SquadListing) => string[],
): SquadListing[] {
  const normalized = normalize(query);
  if (!normalized) return listings;
  return listings.filter(listing => {
    const fields = [
      listing.name,
      listing.description,
      listing.focusArea,
      ...listing.tags,
      ...(localizedLabels?.(listing) ?? []),
    ];
    return fields.some(field => normalize(field).includes(normalized));
  });
}
