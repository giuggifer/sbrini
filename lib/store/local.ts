import type { Entry, NewRestaurant, Restaurant, User } from "../types";
import type { EntryPatch, Store } from "./types";

const KEY = "sbrini:v1";
const ME: User = { id: "me", name: "Io", email: null };

interface Db {
  restaurants: Restaurant[];
  entries: Entry[];
}

function read(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch {}
  return { restaurants: [], entries: [] };
}

function write(db: Db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    throw new Error("Spazio sul telefono esaurito: prova con una foto più piccola.");
  }
}

function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Everything in this browser: used until Supabase is connected. */
export const localStore: Store = {
  mode: "local",
  async currentUser() {
    return ME;
  },
  async load() {
    return read();
  },
  async addRestaurant(input: NewRestaurant) {
    const db = read();
    const r: Restaurant = { ...input, id: uid(), createdBy: ME.id, createdAt: new Date().toISOString() };
    db.restaurants.push(r);
    write(db);
    return r;
  },
  async updateRestaurant(id, patch) {
    const db = read();
    db.restaurants = db.restaurants.map((r) => (r.id === id ? { ...r, ...patch } : r));
    write(db);
  },
  async deleteRestaurant(id) {
    const db = read();
    db.restaurants = db.restaurants.filter((r) => r.id !== id);
    db.entries = db.entries.filter((e) => e.restaurantId !== id);
    write(db);
  },
  async saveEntry(restaurantId: string, patch: EntryPatch) {
    const db = read();
    const now = new Date().toISOString();
    const existing = db.entries.find((e) => e.restaurantId === restaurantId && e.userId === ME.id);
    if (existing) Object.assign(existing, patch, { updatedAt: now });
    else
      db.entries.push({
        userId: ME.id,
        userName: ME.name,
        restaurantId,
        status: patch.status ?? "tried",
        rating: patch.rating ?? null,
        note: patch.note ?? null,
        favorite: patch.favorite ?? false,
        updatedAt: now,
      });
    write(db);
  },
  async uploadPhoto(file: Blob) {
    return await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(file);
    });
  },
};
