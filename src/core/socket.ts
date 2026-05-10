import { MODULE_ID } from "@utils/constants";

const SOCKET_EVENT = `module.${MODULE_ID}`;

type SyncPayload = { type: "sync" };

let _onSync: (() => void) | null = null;

export function registerSocket(): void {
  game.socket?.on(SOCKET_EVENT, (payload: unknown) => {
    const p = payload as SyncPayload;
    if (p.type === "sync") _onSync?.();
  });
}

export function onStoreSync(fn: () => void): void {
  _onSync = fn;
}

export function emitSync(): void {
  game.socket?.emit(SOCKET_EVENT, { type: "sync" });
  _onSync?.();
}