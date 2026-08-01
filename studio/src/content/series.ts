export type TrilogyId = "creation" | "greater-war" | "balance";

export type BookStatus =
  | "published"
  | "manuscript"
  | "outlined"
  | "planned"
  | "drafting";

export type SeriesBook = {
  number: number;
  slug: string;
  title: string;
  stone: string;
  trilogy: TrilogyId;
  status: BookStatus;
  tagline: string;
  summary: string;
};

export const trilogyMeta: Record<
  TrilogyId,
  { title: string; focus: string; color: string }
> = {
  creation: {
    title: "The Creation Stones Trilogy",
    focus:
      "Ammon’s awakening on Cephas, the first Stones revealed, and the mortal cost of becoming a Guardian.",
    color: "var(--matter)",
  },
  "greater-war": {
    title: "The Greater War Trilogy",
    focus:
      "Titans, Levitians, and the widening conflict beyond Proelum’s infant planet.",
    color: "var(--water)",
  },
  balance: {
    title: "The Balance Trilogy",
    focus:
      "Seven Stones, light and dark in flux, and whether Creation itself can be surpassed.",
    color: "var(--sun)",
  },
};

/** Nine-book arc: three trilogies. Titles for 3–9 are working titles pending Drive sync. */
export const seriesBooks: SeriesBook[] = [
  {
    number: 1,
    slug: "stone-of-matter",
    title: "Stone of Matter",
    stone: "Matter",
    trilogy: "creation",
    status: "published",
    tagline: "Most dreams are random. Some can destroy the world.",
    summary:
      "Ammon trains to become a Guardian on tropical Cephas Island while prophetic dreams pull him toward the hidden Stone of Matter and a war for all existence.",
  },
  {
    number: 2,
    slug: "stone-of-water",
    title: "Stone of Water",
    stone: "Water",
    trilogy: "creation",
    status: "published",
    tagline: "What Matter anchored, Water remakes.",
    summary:
      "The second Creation Stone rises through tide, depth, and fluid power—testing loyalty, destiny, and the paths Ammon chose after Cephas.",
  },
  {
    number: 3,
    slug: "stone-of-fire",
    title: "Stone of Fire",
    stone: "Fire",
    trilogy: "creation",
    status: "drafting",
    tagline: "The first trilogy closes in flame.",
    summary:
      "Acts and chapters are planned; early pages exist. Fire completes the opening trilogy and locks the Creation Stones conflict into the Greater War.",
  },
  {
    number: 4,
    slug: "stone-of-air",
    title: "Stone of Air",
    stone: "Air",
    trilogy: "greater-war",
    status: "planned",
    tagline: "The sky between worlds thins.",
    summary:
      "Second trilogy opens as Levitians, titans, and mortal Guardians collide above Proelum.",
  },
  {
    number: 5,
    slug: "stone-of-spirit",
    title: "Stone of Spirit",
    stone: "Spirit",
    trilogy: "greater-war",
    status: "planned",
    tagline: "Dreams stop being private.",
    summary:
      "Spiritual warfare intensifies; Ammon’s dream-channel becomes a battlefield.",
  },
  {
    number: 6,
    slug: "stone-of-light",
    title: "Stone of Light",
    stone: "Light",
    trilogy: "greater-war",
    status: "planned",
    tagline: "Illumination has a price.",
    summary:
      "Light’s Stone forces revelation—of allies, of Torin’s design, and of Morningstar’s endgame.",
  },
  {
    number: 7,
    slug: "stone-of-shadow",
    title: "Stone of Shadow",
    stone: "Shadow",
    trilogy: "balance",
    status: "planned",
    tagline: "Seven stones. One flux.",
    summary:
      "Final trilogy begins: with seven Stones in play, light and dark can only trade supremacy—unless one side claims all.",
  },
  {
    number: 8,
    slug: "stone-of-time",
    title: "Stone of Time",
    stone: "Time",
    trilogy: "balance",
    status: "planned",
    tagline: "Every path leaves a wake.",
    summary:
      "Past and future fold; destinies chosen in Book 1 echo across the series.",
  },
  {
    number: 9,
    slug: "legend-of-litiguh",
    title: "Legend of Litiguh",
    stone: "Creation",
    trilogy: "balance",
    status: "planned",
    tagline: "Balance—or the end of Creation.",
    summary:
      "Capstone of the nine-book arc: whether any side may surpass Creation itself, and what Litiguh finally means.",
  },
];

export const worldPillars = [
  {
    name: "Proelum",
    note: "Infant planet where Torin hid the Creation Stones so life could survive against Morningstar.",
  },
  {
    name: "Cephas Island",
    note: "Tropical homeland—Temple, Guardians, training grounds, and the beach where foreign ships first broke the silence.",
  },
  {
    name: "Creation Stones",
    note: "Seven Stones. With all seven contested, light and dark stay in flux. One side ruling all seven could surpass Creation.",
  },
  {
    name: "Guardians & Levitians",
    note: "Mortal protectors in white; greater watchers and Stone-wielders above them.",
  },
  {
    name: "Ammon & Mikael",
    note: "Brothers who swore to become Guardians after witnessing the defense of Cephas.",
  },
];
