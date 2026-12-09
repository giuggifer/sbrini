import { hasCloud } from "../config";
import { cloudStore } from "./cloud";
import { localStore } from "./local";
import type { Store } from "./types";

export const store: Store = hasCloud ? cloudStore : localStore;
export type { Store, EntryPatch } from "./types";
