import spirit from "@/assets/act-spirit.jpg.asset.json";
import air from "@/assets/act-air.jpg.asset.json";
import water from "@/assets/act-water.jpg.asset.json";
import fire from "@/assets/act-fire.jpg.asset.json";
import earth from "@/assets/act-earth.jpg.asset.json";

export const ELEMENTS = ["spirit", "air", "water", "fire", "earth"] as const;
export type Element = (typeof ELEMENTS)[number];

const ART: Record<Element, { url: string }> = {
  spirit,
  air,
  water,
  fire,
  earth,
};

const LABELS: Record<Element, { name: string; tag: string; hue: string }> = {
  spirit: { name: "Spirit", tag: "Awakening", hue: "oklch(0.72 0.14 75)" },
  air: { name: "Air", tag: "Ascent", hue: "oklch(0.78 0.10 220)" },
  water: { name: "Water", tag: "Descent", hue: "oklch(0.62 0.14 235)" },
  fire: { name: "Fire", tag: "Trial", hue: "oklch(0.62 0.22 30)" },
  earth: { name: "Earth", tag: "Return", hue: "oklch(0.55 0.10 130)" },
};

export function elementForOrd(ord: number): Element {
  return ELEMENTS[Math.max(0, Math.min(4, ord - 1))];
}

export function artForElement(el: Element) {
  return ART[el].url;
}

export function artForOrd(ord: number) {
  return artForElement(elementForOrd(ord));
}

export function labelForElement(el: Element) {
  return LABELS[el];
}
