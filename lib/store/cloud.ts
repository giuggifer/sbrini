import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "../config";
import type { Entry, NewRestaurant, Price, Restaurant, Status, User } from "../types";
import type { EntryPatch, Store } from "./types";

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!client) client = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: true, detectSessionInUrl: true } });
  return client;
}

interface RestaurantRow {
  id: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  coords_updated_at: string | null;
  zone: string | null;
  google_place_id: string | null;
  price: number | null;
  types: string[];
  moods: string[];
  photo_url: string | null;
  google_photo_index: number | null;
  created_by: string;
  created_at: string;
}

interface EntryRow {
  user_id: string;
  restaurant_id: string;
  status: Status;
  rating: number | null;
  note: string | null;
  favorite: boolean;
  updated_at: string;
  profiles: { name: string } | null;
}

const fromRow = (r: RestaurantRow): Restaurant => ({
  id: r.id,
  name: r.name,
  address: r.address,
  lat: r.lat,
  lng: r.lng,
  coordsUpdatedAt: r.coords_updated_at,
  zone: r.zone,
  googlePlaceId: r.google_place_id,
  price: (r.price as Price | null) ?? null,
  types: r.types ?? [],
  moods: r.moods ?? [],
  photoUrl: r.photo_url,
  googlePhotoIndex: r.google_photo_index,
  createdBy: r.created_by,
  createdAt: r.created_at,
});

function toRow(p: Partial<NewRestaurant>) {
  const map: Record<string, string> = {
    name: "name", address: "address", lat: "lat", lng: "lng", coordsUpdatedAt: "coords_updated_at",
    zone: "zone", googlePlaceId: "google_place_id", price: "price", types: "types", moods: "moods",
    photoUrl: "photo_url", googlePhotoIndex: "google_photo_index",
  };
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) if (k in map && v !== undefined) out[map[k]] = v;
  return out;
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export const cloudStore: Store = {
  mode: "cloud",
  async currentUser(): Promise<User | null> {
    const { data } = await supabase().auth.getSession();
    const u = data.session?.user;
    if (!u) return null;
    const prof = await supabase().from("profiles").select("name").eq("id", u.id).maybeSingle();
    return { id: u.id, email: u.email ?? null, name: prof.data?.name ?? u.email?.split("@")[0] ?? "Io" };
  },
  async load() {
    const [rs, es] = await Promise.all([
      supabase().from("restaurants").select("*").order("created_at", { ascending: false }),
      supabase().from("entries").select("*, profiles(name)"),
    ]);
    const restaurants = (check(rs) as RestaurantRow[]).map(fromRow);
    const entries: Entry[] = (check(es) as EntryRow[]).map((e) => ({
      userId: e.user_id,
      userName: e.profiles?.name ?? "?",
      restaurantId: e.restaurant_id,
      status: e.status,
      rating: e.rating,
      note: e.note,
      favorite: e.favorite,
      updatedAt: e.updated_at,
    }));
    return { restaurants, entries };
  },
  async addRestaurant(input) {
    const row = check(await supabase().from("restaurants").insert(toRow(input)).select().single()) as RestaurantRow;
    return fromRow(row);
  },
  async updateRestaurant(id, patch) {
    check(await supabase().from("restaurants").update(toRow(patch)).eq("id", id));
  },
  async deleteRestaurant(id) {
    check(await supabase().from("restaurants").delete().eq("id", id));
  },
  async saveEntry(restaurantId, patch: EntryPatch) {
    const { data } = await supabase().auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) throw new Error("Accedi per salvare");
    const row: Record<string, unknown> = { user_id: userId, restaurant_id: restaurantId, updated_at: new Date().toISOString() };
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.rating !== undefined) row.rating = patch.rating;
    if (patch.note !== undefined) row.note = patch.note;
    if (patch.favorite !== undefined) row.favorite = patch.favorite;
    check(await supabase().from("entries").upsert(row, { onConflict: "user_id,restaurant_id" }));
  },
  async uploadPhoto(file) {
    const { data } = await supabase().auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) throw new Error("Accedi per caricare foto");
    const path = `${userId}/${Date.now()}.jpg`;
    check(await supabase().storage.from("photos").upload(path, file, { contentType: "image/jpeg" }));
    return supabase().storage.from("photos").getPublicUrl(path).data.publicUrl;
  },
  async signIn(email) {
    const { error } = await supabase().auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    });
    if (error) throw new Error(error.message.includes("Signups not allowed") ? "Questa email non è stata invitata." : error.message);
  },
  async verifyCode(email, code) {
    const { error } = await supabase().auth.verifyOtp({ email, token: code.replace(/\D/g, ""), type: "email" });
    if (error) throw new Error(/expired|invalid/i.test(error.message) ? "Codice sbagliato o scaduto: richiedine uno nuovo." : error.message);
  },
  async signOut() {
    await supabase().auth.signOut();
  },
};
