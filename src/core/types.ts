export type StatusCondition = {
  id: string;
  title: string;
  img: string;
  descriptionGm: string;
  descriptionPlayer: string;
  actorIds: string[];   // vide = tout le groupe
  allGroup: boolean;
  visibleToPlayers: boolean;
  visibleToGm: boolean;
  createdAt: number;
};

export type StatusStore = {
  version: 1;
  conditions: Record<string, StatusCondition>;
};