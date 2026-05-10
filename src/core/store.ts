import { MODULE_ID } from "@utils/constants";
import type { StatusCondition, StatusStore } from "@core/types";

const STORE_KEY = `${MODULE_ID}.store`;

function loadStore(): StatusStore {
  const raw = game.settings.get(MODULE_ID, "store") as StatusStore | null;
  return raw ?? { version: 1, conditions: {} };
}

async function saveStore(store: StatusStore): Promise<void> {
  await game.settings.set(MODULE_ID, "store", store);
}

export function getConditions(): StatusCondition[] {
  return Object.values(loadStore().conditions);
}

export function getCondition(id: string): StatusCondition | undefined {
  return loadStore().conditions[id];
}

export async function upsertCondition(condition: StatusCondition): Promise<void> {
  const store = loadStore();
  store.conditions[condition.id] = condition;
  await saveStore(store);
}

export async function deleteCondition(id: string): Promise<void> {
  const store = loadStore();
  delete store.conditions[id];
  await saveStore(store);
}

export function generateId(): string {
  return `sc:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;
}