<script lang="ts">
  import { generateId } from "@core/store";
  import type { StatusCondition } from "@core/types";

  export let existing: StatusCondition | null = null;
  export let onSave: (condition: StatusCondition) => Promise<void> = async () => {};
  export let onClose: () => void = () => {};

  let title = existing?.title ?? "";
  let img = existing?.img ?? "";
  let descriptionGm = existing?.descriptionGm ?? "";
  let descriptionPlayer = existing?.descriptionPlayer ?? "";
  let allGroup = existing?.allGroup ?? true;
  let actorIds: string[] = existing?.actorIds ?? [];
  let visibleToPlayers = existing?.visibleToPlayers ?? true;
  let visibleToGm = existing?.visibleToGm ?? true;
  let saving = false;
  let error = "";

  function getActors(): { id: string; name: string; img: string }[] {
    return ((game as any).users?.contents ?? [])
      .filter((u: any) => !u.isGM && u.character)
      .map((u: any) => ({
        id: u.character.id,
        name: u.character.name,
        img: u.character.img,
      }));
  }

  const actors = getActors();

  function toggleActor(id: string): void {
    if (actorIds.includes(id)) actorIds = actorIds.filter(a => a !== id);
    else actorIds = [...actorIds, id];
  }

  function onDragOver(e: DragEvent): void { e.preventDefault(); }

  function onDrop(e: DragEvent): void {
    e.preventDefault();
    const data = JSON.parse(e.dataTransfer?.getData("text/plain") ?? "{}");
    if (data.type !== "Actor") return;
    const actorId = data.uuid?.split(".").pop() ?? data.id;
    if (!actorId || actorIds.includes(actorId)) return;
    actorIds = [...actorIds, actorId];
    allGroup = false;
  }

  async function save(): Promise<void> {
    if (!title.trim()) {
      error = game.i18n.localize("SST.Form.ErrorTitleRequired");
      return;
    }
    saving = true;
    error = "";
    const condition: StatusCondition = {
      id: existing?.id ?? generateId(),
      title: title.trim(),
      img: img.trim(),
      descriptionGm: descriptionGm.trim(),
      descriptionPlayer: descriptionPlayer.trim(),
      allGroup,
      actorIds: allGroup ? [] : actorIds,
      visibleToPlayers,
      visibleToGm,
      createdAt: existing?.createdAt ?? Date.now(),
    };
    await onSave(condition);
    saving = false;
  }
</script>

<div class="sst-form-body">

  <label class="sst-form-row">
    <span class="sst-form-label">{game.i18n.localize("SST.Form.Title")}</span>
    <input type="text" class="sst-form-input" bind:value={title}
      placeholder={game.i18n.localize("SST.Form.TitlePlaceholder")} />
  </label>

  <div class="sst-form-row">
  <span class="sst-form-label">{game.i18n.localize("SST.Form.Image")}</span>
  <div class="sst-file-row">
    <input
      type="text"
      class="sst-form-input"
      bind:value={img}
      placeholder="path/to/image.png"
    />
    <button
      type="button"
      class="sst-file-btn"
      on:click={() => {
        new (FilePicker as any)({
          type: "image",
          current: img,
          callback: (path: string) => { img = path; },
        }).browse();
      }}
      aria-label="image picker"
    >
      <i class="fa-solid fa-folder-open"></i>
    </button>
  </div>
</div>

  {#if img}
    <img src={img} alt="preview" class="sst-form-preview" />
  {/if}

  <label class="sst-form-row">
    <span class="sst-form-label">{game.i18n.localize("SST.Form.DescGm")}</span>
    <textarea class="sst-form-input" rows="3" bind:value={descriptionGm}
      placeholder={game.i18n.localize("SST.Form.DescGmPlaceholder")}></textarea>
  </label>

  <label class="sst-form-row">
    <span class="sst-form-label">{game.i18n.localize("SST.Form.DescPlayer")}</span>
    <textarea class="sst-form-input" rows="3" bind:value={descriptionPlayer}
      placeholder={game.i18n.localize("SST.Form.DescPlayerPlaceholder")}></textarea>
  </label>

  <div class="sst-form-section-title">{game.i18n.localize("SST.Form.Targets")}</div>

  <label class="sst-form-check">
    <input type="checkbox" bind:checked={allGroup} />
    <span>{game.i18n.localize("SST.Form.AllGroup")}</span>
  </label>

  {#if !allGroup}
    <div
      class="sst-actors-drop"
      on:dragover={onDragOver}
      on:drop={onDrop}
      role="presentation"
    >
      {#if actors.length === 0}
        <span class="sst-actors-empty">{game.i18n.localize("SST.Form.NoActors")}</span>
      {:else}
        {#each actors as actor (actor.id)}
          <button
            type="button"
            class="sst-actor-btn"
            class:is-selected={actorIds.includes(actor.id)}
            on:click={() => toggleActor(actor.id)}
          >
            <img src={actor.img} alt={actor.name} class="sst-actor-img" />
            <span>{actor.name}</span>
          </button>
        {/each}
      {/if}
      <span class="sst-drop-hint">{game.i18n.localize("SST.Form.DropHint")}</span>
    </div>
  {/if}

  <div class="sst-form-section-title">{game.i18n.localize("SST.Form.Visibility")}</div>

  <div class="sst-form-checks">
    <label class="sst-form-check">
      <input type="checkbox" bind:checked={visibleToGm} />
      <span>{game.i18n.localize("SST.Form.VisibleGm")}</span>
    </label>
    <label class="sst-form-check">
      <input type="checkbox" bind:checked={visibleToPlayers} />
      <span>{game.i18n.localize("SST.Form.VisiblePlayers")}</span>
    </label>
  </div>

  {#if error}
    <div class="sst-form-error">{error}</div>
  {/if}

</div>

<div class="sst-form-footer">
  <button type="button" class="sst-form-cancel" on:click={onClose}>
    {game.i18n.localize("SST.Form.Cancel")}
  </button>
  <button type="button" class="sst-form-save" on:click={save} disabled={saving}>
    {#if saving}
      <i class="fa-solid fa-spinner fa-spin"></i>
    {:else}
      <i class="fa-solid fa-check"></i>
    {/if}
    {game.i18n.localize("SST.Form.Save")}
  </button>
</div>

<style>
  .sst-form-body {
    display: grid;
    gap: 10px;
    padding: 12px;
    overflow-y: auto;
    flex: 1;
  }

  .sst-form-body button { height: auto !important; min-height: 0 !important; }

  .sst-form-section-title {
    font-size: 0.78em;
    font-weight: 600;
    opacity: 0.5;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding-top: 4px;
    border-top: 1px solid rgba(255, 255, 255, 0.07);
  }

  .sst-form-row { display: grid; gap: 4px; }
  .sst-form-label { font-size: 0.8em; opacity: 0.6; }

  .sst-form-input {
    width: 100%;
    padding: 5px 8px;
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(0, 0, 0, 0.2);
    color: inherit;
    font-size: 0.85em;
    box-sizing: border-box;
    resize: vertical;
  }

  .sst-form-preview {
    width: 56px;
    height: 56px;
    border-radius: 8px;
    object-fit: cover;
    border: 1px solid rgba(255, 255, 255, 0.12);
  }

  .sst-form-check {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.85em;
    cursor: pointer;
  }

  .sst-form-checks { display: flex; flex-direction: column; gap: 6px; }

  .sst-actors-drop {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 8px;
    border-radius: 8px;
    border: 1px dashed rgba(255, 255, 255, 0.15);
    background: rgba(255, 255, 255, 0.02);
    min-height: 48px;
    align-items: center;
  }

  .sst-actor-btn {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px 3px 3px;
    border-radius: 20px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.04);
    cursor: pointer;
    font-size: 0.82em;
    color: inherit;
    transition: all 120ms;
    opacity: 0.6;
  }

  .sst-actor-btn.is-selected {
    opacity: 1;
    border-color: color-mix(in srgb, var(--sc-primary) 50%, transparent);
    background: color-mix(in srgb, var(--sc-primary) 12%, transparent);
  }

  .sst-actor-img { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; }

  .sst-actors-empty {
    font-size: 0.78em;
    opacity: 0.4;
    font-style: italic;
  }

  .sst-drop-hint {
    font-size: 0.72em;
    opacity: 0.3;
    font-style: italic;
    width: 100%;
    text-align: center;
    margin-top: 2px;
  }

  .sst-form-error {
    color: rgba(220, 50, 50, 0.9);
    font-size: 0.85em;
    padding: 6px 8px;
    border-radius: 7px;
    background: rgba(220, 50, 50, 0.1);
    border: 1px solid rgba(220, 50, 50, 0.2);
  }

  .sst-form-footer {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    padding: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    flex-shrink: 0;
  }

  .sst-form-cancel {
    padding: 0 12px;
    height: 32px !important;
    min-height: 0 !important;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.04);
    color: inherit;
    cursor: pointer;
    font-size: 0.85em;
  }

  .sst-form-save {
    padding: 0 12px;
    height: 32px !important;
    min-height: 0 !important;
    border-radius: 8px;
    border: 1px solid color-mix(in srgb, var(--sc-success) 40%, transparent);
    background: color-mix(in srgb, var(--sc-success) 15%, transparent);
    color: inherit;
    cursor: pointer;
    font-weight: 600;
    font-size: 0.85em;
    display: flex;
    align-items: center;
    gap: 6px;
    transition: background 120ms;
  }

  .sst-form-save:hover:not(:disabled) {
    background: color-mix(in srgb, var(--sc-success) 28%, transparent);
  }

  .sst-form-save:disabled { opacity: 0.5; cursor: not-allowed; }

  .sst-file-row {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 6px;
  }

  .sst-file-btn {
    width: 32px;
    height: 32px !important;
    min-height: 0 !important;
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.06);
    color: inherit;
    cursor: pointer;
    display: grid;
    place-items: center;
    font-size: 0.85em;
    transition: background 120ms;
  }

  .sst-file-btn:hover { background: rgba(255, 255, 255, 0.12); }
</style>