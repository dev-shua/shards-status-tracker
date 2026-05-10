<script lang="ts">
  import { mount, unmount } from "svelte";
  import { getConditions, deleteCondition, upsertCondition } from "@core/store";
  import { emitSync } from "@core/socket";
  import { onStoreSync } from "@core/socket";
  import type { StatusCondition } from "@core/types";
  import { onMount } from "svelte";

  let conditions: StatusCondition[] = getConditions();

  function refresh(): void {
    conditions = getConditions();
  }

  onMount(() => {
    onStoreSync(refresh);
  });

  function openForm(existing: StatusCondition | null = null): void {
    (game as any).shardsCore?.openWindow({
      id: "sst-form",
      title: existing
        ? game.i18n.localize("SST.Form.EditTitle")
        : game.i18n.localize("SST.Form.NewTitle"),
      icon: "fa-solid fa-eye",
      initialW: 420,
      initialH: 560,
      render: (container: HTMLElement) => {
        const { mount: m, unmount: u } = (window as any).__svelte ?? { mount, unmount };
        const instance = mount(StatusForm, {
          target: container,
          props: {
            existing,
            onSave: async (condition: StatusCondition) => {
              await upsertCondition(condition);
              emitSync();
              refresh();
              (game as any).shardsCore?.closeWindow("sst-form");
            },
            onClose: () => (game as any).shardsCore?.closeWindow("sst-form"),
          },
        });
        return () => unmount(instance);
      },
    });
  }

  async function handleDelete(id: string): Promise<void> {
    await deleteCondition(id);
    emitSync();
    refresh();
  }

  async function toggleField(
    condition: StatusCondition,
    field: "visibleToPlayers" | "visibleToGm"
  ): Promise<void> {
    await upsertCondition({ ...condition, [field]: !condition[field] });
    emitSync();
    refresh();
  }

  import StatusForm from "@ui/StatusForm.svelte";
</script>

<div class="sst-panel">
  <div class="sst-panel-header">
    <span class="sst-panel-title">{game.i18n.localize("SST.Panel.Title")}</span>
    <button type="button" class="sst-add-btn" on:click={() => openForm()} aria-label={game.i18n.localize("SST.Panel.Add")}>
      <i class="fa-solid fa-plus"></i>
    </button>
  </div>

  {#if conditions.length === 0}
    <div class="sst-empty">{game.i18n.localize("SST.Panel.Empty")}</div>
  {:else}
    <div class="sst-list">
      {#each conditions as condition (condition.id)}
        <div class="sst-card">
          <div class="sst-card-main" role="button" tabindex="0"
            on:click={() => openForm(condition)}
            on:keydown={(e) => e.key === "Enter" && openForm(condition)}
          >
            {#if condition.img}
              <img src={condition.img} alt={condition.title} class="sst-card-img" />
            {:else}
              <div class="sst-card-img-placeholder">
                <i class="fa-solid fa-eye"></i>
              </div>
            {/if}
            <div class="sst-card-info">
              <span class="sst-card-title">{condition.title}</span>
              <span class="sst-card-targets">
                {#if condition.allGroup}
                  <i class="fa-solid fa-users"></i> {game.i18n.localize("SST.Card.AllGroup")}
                {:else}
                  <i class="fa-solid fa-user"></i> {condition.actorIds.length} {game.i18n.localize("SST.Card.Players")}
                {/if}
              </span>
            </div>
          </div>

          <div class="sst-card-controls">
            <label class="sst-check" title={game.i18n.localize("SST.Card.VisiblePlayers")}>
              <input
                type="checkbox"
                checked={condition.visibleToPlayers}
                on:change={() => toggleField(condition, "visibleToPlayers")}
              />
              <i class="fa-solid fa-users"></i>
            </label>
            <label class="sst-check" title={game.i18n.localize("SST.Card.VisibleGm")}>
              <input
                type="checkbox"
                checked={condition.visibleToGm}
                on:change={() => toggleField(condition, "visibleToGm")}
              />
              <i class="fa-solid fa-crown"></i>
            </label>
            <button
              type="button"
              class="sst-del-btn"
              on:click|stopPropagation={() => handleDelete(condition.id)}
              aria-label={game.i18n.localize("SST.Card.Delete")}
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .sst-panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
  }

  .sst-panel button { height: auto !important; min-height: 0 !important; }

  .sst-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .sst-panel-title {
    font-weight: 700;
    font-size: 0.95em;
  }

  .sst-add-btn {
    width: 24px;
    height: 24px !important;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.06);
    cursor: pointer;
    display: grid;
    place-items: center;
    font-size: 0.8em;
    color: inherit;
    opacity: 0.7;
    transition: opacity 120ms;
  }

  .sst-add-btn:hover { opacity: 1; }

  .sst-empty {
    opacity: 0.5;
    font-size: 0.85em;
    font-style: italic;
    text-align: center;
    padding: 8px;
  }

  .sst-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .sst-card {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.07);
    background: rgba(255, 255, 255, 0.03);
    transition: background 120ms;
  }

  .sst-card:hover { background: rgba(255, 255, 255, 0.06); }

  .sst-card-main {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    min-width: 0;
    cursor: pointer;
  }

  .sst-card-img {
    width: 32px;
    height: 32px;
    border-radius: 6px;
    object-fit: cover;
    flex-shrink: 0;
  }

  .sst-card-img-placeholder {
    width: 32px;
    height: 32px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.06);
    display: grid;
    place-items: center;
    flex-shrink: 0;
    opacity: 0.4;
    font-size: 0.9em;
  }

  .sst-card-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .sst-card-title {
    font-size: 0.88em;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sst-card-targets {
    font-size: 0.75em;
    opacity: 0.55;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .sst-card-controls {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .sst-check {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: 0.75em;
    opacity: 0.5;
    cursor: pointer;
    transition: opacity 120ms;
  }

  .sst-check:has(input:checked) { opacity: 1; }
  .sst-check input { width: 12px; height: 12px; accent-color: var(--sc-primary); }

  .sst-del-btn {
    width: 20px;
    height: 20px !important;
    min-height: 0 !important;
    border-radius: 5px;
    border: none;
    background: rgba(220, 50, 50, 0.15);
    color: rgba(220, 50, 50, 0.8);
    cursor: pointer;
    display: grid;
    place-items: center;
    font-size: 0.7em;
    opacity: 0;
    transition: opacity 120ms, background 120ms;
  }

  .sst-card:hover .sst-del-btn { opacity: 1; }
  .sst-del-btn:hover { background: rgba(220, 50, 50, 0.3); }
</style>