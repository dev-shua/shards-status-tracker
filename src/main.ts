import { registerSettings } from "@core/settings";
import { registerSocket, onStoreSync } from "@core/socket";
import { mount } from "svelte";
import StatusPanel from "@ui/StatusPanel.svelte";
import StatusHud from "@ui/StatusHud.svelte";
import log from "@utils/logger";

Hooks.once("init", () => {
  log.i`init`;
  registerSettings();

  Hooks.once("shards-core:ready", () => {
    log.i`shards-core ready`;
    if (!game.user?.isGM) return;

    (game as any).shardsCore?.registerTool({
      id: "status-tracker",
      icon: "fa-solid fa-eye",
      title: game.i18n.localize("SST.Panel.Title"),
      order: 2,
      render: (container: HTMLElement) => {
        mount(StatusPanel, { target: container });
      },
    });
  });
});

Hooks.once("ready", () => {
  log.i`ready`;
  registerSocket();

  // HUD joueur — visible par tous
  const hudRoot = document.createElement("div");
  hudRoot.id = "shards-status-hud";
  document.body.appendChild(hudRoot);
  
  mount(StatusHud, { target: hudRoot });
});