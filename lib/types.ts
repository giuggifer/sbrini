export type Price = 1 | 2 | 3 | 4;
export type Status = "to_try" | "tried";

export interface Restaurant {
  id: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  /** When lat/lng came from Google; Google allows keeping them for 30 days. */
  coordsUpdatedAt: string | null;
  zone: string | null;
  googlePlaceId: string | null;
  price: Price | null;
  types: string[];
  moods: string[];
  /** Photo uploaded from the phone, stored by Sbrini. */
  photoUrl: string | null;
  /** Index of the Google photo the user picked; loaded live from Google. */
  googlePhotoIndex: number | null;
  createdBy: string;
  createdAt: string;
}

export interface Entry {
  userId: string;
  userName: string;
  restaurantId: string;
  status: Status;
  rating: number | null;
  note: string | null;
  favorite: boolean;
  updatedAt: string;
}

export interface RestaurantView extends Restaurant {
  votes: number;
  avg: number | null;
  score: number | null;
  mine: Entry | null;
  reviews: Entry[];
  distanceM: number | null;
}

export interface User {
  id: string;
  name: string;
  email: string | null;
}

export type NewRestaurant = Omit<Restaurant, "id" | "createdBy" | "createdAt">;
