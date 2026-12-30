/**
 * Campaigns slot in after the academy. Range training is the first one;
 * hunting and qualification stay later and are not playable in this MVP.
 */
export interface CampaignDef {
  id: string;
  title: { tr: string; en: string };
  status: "planned" | "open";
  stages: { id: string; distanceM: number; target: "paper" | "steel" }[];
}

export const CAMPAIGNS: CampaignDef[] = [
  {
    id: "range-training",
    title: { tr: "Poligon eğitimi", en: "Range training" },
    status: "planned",
    stages: [
      { id: "paper-100", distanceM: 100, target: "paper" },
      { id: "steel-200", distanceM: 200, target: "steel" },
      { id: "steel-300", distanceM: 300, target: "steel" },
    ],
  },
];
