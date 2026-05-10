<script lang="ts">
  import { getConditions } from "@core/store";
  import { onStoreSync } from "@core/socket";
  import type { StatusCondition } from "@core/types";
  import { onMount } from "svelte";

  let conditions: StatusCondition[] = [];
  let hoveredId: string | null = null;
  let pinnedIds: Set<string> = new Set();

  let rightOffset = 8;
  let tooltipTop = 12;
  let tooltipVisible = false;

  let tooltipHovered = false;
  let railHoveredId: string | null = null;
  let leaveTimeout: ReturnType<typeof setTimeout> | null = null;

  const isGM = !!game.user?.isGM;
  const myActorId = (game as any).user?.character?.id ?? null;

  const railItemElements = new Map<string, HTMLDivElement>();

  function sanitizeConditionForPlayer(c: StatusCondition): StatusCondition {
    return {
      ...c,
      actorIds: [],
      descriptionGm: "",
      allGroup: false
    };
  }

  function getVisible(): StatusCondition[] {
    return getConditions()
      .filter((c) => {
        if (isGM && !c.visibleToGm) return false;
        if (!isGM && !c.visibleToPlayers) return false;
        if (!isGM && !c.allGroup && myActorId && !c.actorIds.includes(myActorId)) return false;
        return true;
      })
      .map((c) => (isGM ? c : sanitizeConditionForPlayer(c)));
  }

  function refresh(): void {
    conditions = getVisible();

    const ids = new Set(conditions.map((c) => c.id));
    pinnedIds = new Set([...pinnedIds].filter((id) => ids.has(id)));

    if (hoveredId && !ids.has(hoveredId)) {
      hoveredId = null;
      tooltipVisible = false;
      tooltipHovered = false;
      railHoveredId = null;
    }
  }

  function updatePosition(): void {
    const sidebar = document.getElementById("sidebar");
    rightOffset = sidebar ? sidebar.offsetWidth + 8 : 8;

    if (hoveredId) {
      updateTooltipPosition(hoveredId);
    }
  }

  function updateTooltipPosition(id: string): void {
    const el = railItemElements.get(id);
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const tooltipHeightEstimate = 190;
    const padding = 12;

    let top = rect.top + rect.height / 2 - tooltipHeightEstimate / 2;
    const maxTop = window.innerHeight - tooltipHeightEstimate - padding;
    top = Math.max(padding, Math.min(top, maxTop));

    tooltipTop = top;
  }

  function registerRailItem(node: HTMLDivElement, id: string) {
    railItemElements.set(id, node);

    return {
      update(newId: string) {
        if (newId !== id) {
          railItemElements.delete(id);
          railItemElements.set(newId, node);
          id = newId;
        }
      },
      destroy() {
        railItemElements.delete(id);
      }
    };
  }

  function cancelLeave(): void {
    if (leaveTimeout) {
      clearTimeout(leaveTimeout);
      leaveTimeout = null;
    }
  }

  function scheduleLeave(): void {
    cancelLeave();

    leaveTimeout = setTimeout(() => {
      if (!tooltipHovered && !railHoveredId) {
        hoveredId = null;
        tooltipVisible = false;
      }
    }, 100);
  }

  function handleRailEnter(id: string): void {
    cancelLeave();
    railHoveredId = id;

    if (tooltipHovered && hoveredId) return;

    hoveredId = id;
    updateTooltipPosition(id);
    tooltipVisible = true;
  }

  function handleRailLeave(id: string): void {
    if (railHoveredId === id) railHoveredId = null;
    scheduleLeave();
  }

  function handleTooltipEnter(): void {
    cancelLeave();
    tooltipHovered = true;
  }

  function handleTooltipLeave(): void {
    tooltipHovered = false;
    scheduleLeave();
  }

  function togglePin(id: string, e: MouseEvent): void {
    e.stopPropagation();

    if (pinnedIds.has(id)) pinnedIds.delete(id);
    else pinnedIds.add(id);

    pinnedIds = new Set(pinnedIds);

    tooltipHovered = false;
    railHoveredId = null;
    hoveredId = null;
    tooltipVisible = false;
  }

  function getActor(actorId: string) {
    return game.actors?.get(actorId);
  }

  onMount(() => {
    refresh();
    onStoreSync(refresh);
    updatePosition();

    const observer = new ResizeObserver(updatePosition);
    const sidebar = document.getElementById("sidebar");
    if (sidebar) observer.observe(sidebar);

    const onWindowResize = () => updatePosition();
    window.addEventListener("resize", onWindowResize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onWindowResize);
      cancelLeave();
    };
  });

  $: hoveredCondition = hoveredId
    ? conditions.find((c) => c.id === hoveredId) ?? null
    : null;

  $: unpinned = conditions.filter((c) => !pinnedIds.has(c.id));
  $: pinned = conditions.filter((c) => pinnedIds.has(c.id));
</script>

{#if conditions.length > 0}
  <div class="sst-hud" style="right: {rightOffset}px">
    {#if pinned.length > 0}
      <div class="sst-pinned-stack">
        {#each pinned as condition (condition.id)}
          <div class="sst-pinned-card" role="presentation">
            <div class="sst-tooltip-card">

              <div class="sst-tooltip-header">
                <div class="sst-tooltip-head-main">
                  <div class="sst-tooltip-icon">
                    {#if condition.img}
                      <img src={condition.img} alt={condition.title} />
                    {:else}
                      <i class="fa-solid fa-eye"></i>
                    {/if}
                  </div>

                  <div class="sst-tooltip-titles">
                    <div class="sst-tooltip-title">{condition.title}</div>

                    {#if condition.allGroup}
                      <div class="sst-tooltip-subtitle">
                        <i class="fa-solid fa-users"></i>
                        {game.i18n.localize("SST.Card.AllGroup")}
                      </div>
                    {:else if isGM}
                      <div class="sst-tooltip-subtitle">
                        {condition.actorIds.length}
                        cible{condition.actorIds.length > 1 ? "s" : ""}
                      </div>
                    {/if}
                  </div>
                </div>

                <button
                  type="button"
                  class="sst-pin-btn sst-pin-btn--active"
                  on:click={(e) => togglePin(condition.id, e)}
                  title={game.i18n.localize("SST.Hud.Unpin")}
                >
                  <i class="fa-solid fa-thumbtack"></i>
                </button>
              </div>

              {#if condition.descriptionPlayer}
                <div class="sst-tooltip-desc">
                  {condition.descriptionPlayer}
                </div>
              {/if}

              {#if isGM && condition.descriptionGm}
                <div class="sst-tooltip-desc sst-tooltip-desc--gm">
                  <span class="sst-desc-tag">
                    {game.i18n.localize("SST.Hud.Gm")}
                  </span>
                  {condition.descriptionGm}
                </div>
              {/if}

              {#if isGM && !condition.allGroup && condition.actorIds.length > 0}
                <div class="sst-tooltip-targets">
                  {#each condition.actorIds as actorId}
                    {@const actor = getActor(actorId)}
                    {#if actor}
                      <div class="sst-target">
                        <img
                          src={(actor as any).img}
                          alt={(actor as any).name}
                          class="sst-target-img"
                        />
                        <span>{(actor as any).name}</span>
                      </div>
                    {/if}
                  {/each}
                </div>
              {/if}

            </div>
          </div>
        {/each}
      </div>
    {/if}

    {#if unpinned.length > 0}
      <div class="sst-rail">
        {#each unpinned as condition (condition.id)}
          <div
            class="sst-rail-item"
            use:registerRailItem={condition.id}
            class:is-hovered={hoveredId === condition.id}
            class:is-locked={tooltipVisible && hoveredId !== condition.id}
            on:mouseenter={() => handleRailEnter(condition.id)}
            on:mouseleave={() => handleRailLeave(condition.id)}
            role="presentation"
          >
            <div class="sst-icon">
              {#if condition.img}
                <img src={condition.img} alt={condition.title} />
              {:else}
                <i class="fa-solid fa-eye"></i>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>

  {#if hoveredCondition && tooltipVisible}
    <div
      class="sst-floating-tooltip"
      style="right: {rightOffset + 52}px; top: {tooltipTop}px;"
      on:mouseenter={handleTooltipEnter}
      on:mouseleave={handleTooltipLeave}
      role="presentation"
    >
      <div class="sst-tooltip-card">
        <div class="sst-tooltip-header">
          <div class="sst-tooltip-head-main">
            <div class="sst-tooltip-icon">
              {#if hoveredCondition.img}
                <img src={hoveredCondition.img} alt={hoveredCondition.title} />
              {:else}
                <i class="fa-solid fa-eye"></i>
              {/if}
            </div>

            <div class="sst-tooltip-titles">
              <div class="sst-tooltip-title">{hoveredCondition.title}</div>

              {#if hoveredCondition.allGroup}
                <div class="sst-tooltip-subtitle">
                  <i class="fa-solid fa-users"></i>
                  {game.i18n.localize("SST.Card.AllGroup")}
                </div>
              {:else if isGM}
                <div class="sst-tooltip-subtitle">
                  {hoveredCondition.actorIds.length}
                  cible{hoveredCondition.actorIds.length > 1 ? "s" : ""}
                </div>
              {/if}
            </div>
          </div>

          <button
            type="button"
            class="sst-pin-btn"
            on:click={(e) => togglePin(hoveredCondition.id, e)}
            title={game.i18n.localize("SST.Hud.Pin")}
          >
            <i class="fa-solid fa-thumbtack"></i>
          </button>
        </div>

        {#if hoveredCondition.descriptionPlayer}
          <div class="sst-tooltip-desc">{hoveredCondition.descriptionPlayer}</div>
        {/if}

        {#if isGM && hoveredCondition.descriptionGm}
          <div class="sst-tooltip-desc sst-tooltip-desc--gm">
            <span class="sst-desc-tag">{game.i18n.localize("SST.Hud.Gm")}</span>
            {hoveredCondition.descriptionGm}
          </div>
        {/if}

        {#if isGM && !hoveredCondition.allGroup && hoveredCondition.actorIds.length > 0}
          <div class="sst-tooltip-targets">
            {#each hoveredCondition.actorIds as actorId}
              {@const actor = getActor(actorId)}
              {#if actor}
                <div class="sst-target">
                  <img
                    src={(actor as any).img}
                    alt={(actor as any).name}
                    class="sst-target-img"
                  />
                  <span>{(actor as any).name}</span>
                </div>
              {/if}
            {/each}
          </div>
        {/if}
      </div>
    </div>
  {/if}
{/if}

<style>
  .sst-hud {
    position: fixed;
    top: 12px;
    z-index: 79000;
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 8px;
    pointer-events: none;
  }

  .sst-hud button {
    height: auto !important;
    min-height: 0 !important;
  }

  .sst-pinned-stack {
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: flex-end;
    pointer-events: auto;
    max-width: 260px;
  }

  .sst-pinned-card {
    width: 280px;
    pointer-events: auto;
  }

  .sst-rail {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-end;
    pointer-events: auto;
  }

  .sst-rail-item {
    pointer-events: auto;
  }

  .sst-rail-item.is-locked {
    pointer-events: none;
  }

  .sst-icon {
    width: 40px;
    height: 40px;
    border-radius: 6px;
    border: 1px solid rgba(181, 155, 98, 0.26);
    background: linear-gradient(180deg, rgba(17, 14, 22, 0.92), rgba(10, 8, 14, 0.92));
    display: grid;
    place-items: center;
    overflow: hidden;
    box-shadow:
      0 4px 12px rgba(0, 0, 0, 0.28),
      inset 0 1px 0 rgba(255, 255, 255, 0.03);
    transition:
      border-color 150ms ease,
      transform 150ms ease,
      box-shadow 150ms ease;
  }

  .sst-rail-item.is-hovered .sst-icon {
    transform: translateX(-1px);
    border-color: rgba(181, 155, 98, 0.62);
    box-shadow:
      0 8px 20px rgba(0, 0, 0, 0.4),
      0 0 0 1px rgba(181, 155, 98, 0.15);
  }

  .sst-floating-tooltip {
    position: fixed;
    z-index: 79010;
    width: 280px;
    pointer-events: auto;
  }

  .sst-tooltip-card {
    padding: 10px;
    border-radius: 10px;
    background: linear-gradient(180deg, rgba(19, 15, 23, 0.96), rgba(9, 7, 13, 0.96));
    border: 1px solid rgba(181, 155, 98, 0.32);
    box-shadow:
      0 12px 30px rgba(0, 0, 0, 0.45),
      inset 0 1px 0 rgba(255, 255, 255, 0.04);
    backdrop-filter: blur(5px);
  }

  .sst-tooltip-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
  }

  .sst-tooltip-head-main {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
    flex: 1;
  }

  .sst-tooltip-icon {
    width: 44px;
    height: 44px;
    border-radius: 7px;
    overflow: hidden;
    border: 1px solid rgba(181, 155, 98, 0.32);
    background: rgba(255, 255, 255, 0.04);
    flex-shrink: 0;
    display: grid;
    place-items: center;
  }

  .sst-tooltip-titles {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .sst-tooltip-title {
    color: rgba(226, 206, 165, 0.97);
    font-weight: 700;
    font-size: 14px;
    line-height: 1.2;
  }

  .sst-tooltip-subtitle {
    color: rgba(255, 245, 225, 0.5);
    font-size: 11px;
    line-height: 1.2;
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .sst-tooltip-desc {
    color: rgba(255, 245, 225, 0.78);
    font-size: 12px;
    line-height: 1.45;
  }

  .sst-tooltip-desc + .sst-tooltip-desc,
  .sst-tooltip-desc + .sst-tooltip-targets,
  .sst-tooltip-desc--gm + .sst-tooltip-targets {
    margin-top: 8px;
  }

  .sst-tooltip-desc--gm {
    padding: 6px 8px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--sc-warning) 10%, transparent);
    border: 1px solid color-mix(in srgb, var(--sc-warning) 24%, transparent);
  }

  .sst-desc-tag {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--sc-warning);
    margin-right: 5px;
  }

  .sst-tooltip-targets {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
    margin-top: 8px;
  }

  .sst-target {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.04);
    font-size: 11px;
    color: rgba(255, 245, 225, 0.7);
  }

  .sst-target-img {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    object-fit: cover;
    display: block;
  }

  .sst-pin-btn {
    width: 20px;
    height: 20px !important;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: rgba(255, 255, 255, 0.32);
    padding: 0;
    cursor: pointer;
    transition:
      color 120ms ease,
      background 120ms ease;
    flex-shrink: 0;
  }

  .sst-pin-btn:hover {
    color: rgba(226, 206, 165, 0.92);
    background: rgba(255, 255, 255, 0.04);
  }

  .sst-pin-btn--active {
    color: rgba(181, 155, 98, 0.9);
  }
</style>