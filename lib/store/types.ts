import type { Entry, NewRestaurant, Restaurant, Status, User } from "../types";

export interface EntryPatch {
  status?: Status;
  rating?: number | null;
  note?: string | null;
  favorite?: boolean;
}

export interface Store {
  mode: "local" | "cloud";
  currentUser(): Promise<User | null>;
  load(): Promise<{ restaurants: Restaurant[]; entries: Entry[] }>;
  addRestaurant(input: NewRestaurant): Promise<Restaurant>;
  updateRestaurant(id: string, patch: Partial<NewRestaurant>): Promise<void>;
  deleteRestaurant(id: string): Promise<void>;
  saveEntry(restaurantId: string, patch: EntryPatch): Promise<void>;
  uploadPhoto(file: Blob): Promise<string>;
  signIn?(email: string): Promise<void>;
  verifyCode?(email: string, code: string): Promise<void>;
  signOut?(): Promise<void>;
}
