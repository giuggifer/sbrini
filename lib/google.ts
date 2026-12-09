import type { LatLng } from "./geo";
import type { Price } from "./types";
import { nearestZone } from "./zones";

export interface PlaceHit {
  placeId: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  zone: string;
  price: Price | null;
}

export interface PlacePhoto {
  url: string;
  author: string | null;
  authorUri: string | null;
}

type Places = google.maps.PlacesLibrary;

const FIELDS = ["id", "displayName", "formattedAddress", "location", "priceLevel"];
const FOOD_TYPES = ["restaurant", "bar", "cafe", "pizza_restaurant", "wine_bar", "bistro"];

function priceFrom(level: string | null | undefined): Price | null {
  switch (level) {
    case "INEXPENSIVE":
      return 1;
    case "MODERATE":
      return 2;
    case "EXPENSIVE":
      return 3;
    case "VERY_EXPENSIVE":
      return 4;
    default:
      return null;
  }
}

function toHit(p: google.maps.places.Place): PlaceHit | null {
  const loc = p.location;
  if (!loc) return null;
  const pos = { lat: loc.lat(), lng: loc.lng() };
  return {
    placeId: p.id,
    name: p.displayName ?? "",
    address: p.formattedAddress ?? null,
    ...pos,
    zone: nearestZone(pos),
    price: priceFrom(p.priceLevel as string | null | undefined),
  };
}

export async function searchPlaces(lib: Places, query: string, near: LatLng): Promise<PlaceHit[]> {
  const { places } = await lib.Place.searchByText({
    textQuery: query,
    fields: FIELDS,
    locationBias: { center: near, radius: 20000 },
    maxResultCount: 6,
    language: "it",
    region: "it",
  });
  return places.map(toHit).filter((x): x is PlaceHit => x != null);
}

export async function nearbyPlaces(lib: Places, near: LatLng): Promise<PlaceHit[]> {
  const { places } = await lib.Place.searchNearby({
    fields: FIELDS,
    locationRestriction: { center: near, radius: 250 },
    includedPrimaryTypes: FOOD_TYPES,
    maxResultCount: 10,
    rankPreference: lib.SearchNearbyRankPreference.DISTANCE,
    language: "it",
    region: "it",
  });
  return places.map(toHit).filter((x): x is PlaceHit => x != null);
}

/** Photos are loaded live every time and never saved, as Google's terms require. */
export async function placePhotos(lib: Places, placeId: string, max = 8): Promise<PlacePhoto[]> {
  const place = new lib.Place({ id: placeId });
  await place.fetchFields({ fields: ["photos"] });
  return (place.photos ?? []).slice(0, max).map((ph) => {
    const a = ph.authorAttributions?.[0];
    return { url: ph.getURI({ maxWidth: 1200 }), author: a?.displayName ?? null, authorUri: a?.uri ?? null };
  });
}

export async function placeLocation(lib: Places, placeId: string): Promise<LatLng | null> {
  const place = new lib.Place({ id: placeId });
  await place.fetchFields({ fields: ["location"] });
  return place.location ? { lat: place.location.lat(), lng: place.location.lng() } : null;
}
