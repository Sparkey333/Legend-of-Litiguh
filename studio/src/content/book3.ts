export type ChapterBeat = {
  id: string;
  title: string;
  purpose: string;
  estimatedWords: number;
  status: "outline" | "partial" | "draft" | "needs-drive";
  notes: string;
};

export type Act = {
  id: string;
  title: string;
  premise: string;
  chapters: ChapterBeat[];
};

/**
 * Book 3 — Stone of Fire
 * Expanded from trilogy logic + user note that acts/chapters are planned
 * and drafting has started. Replace chapter titles from Drive snowflake
 * when manuscripts land in content/manuscripts/sof/.
 */
export const book3: {
  title: string;
  subtitle: string;
  trilogyRole: string;
  logline: string;
  themes: string[];
  throughlines: string[];
  acts: Act[];
  regenPriorities: string[];
} = {
  title: "Stone of Fire",
  subtitle: "Legend of Litiguh · Book 3 · Creation Trilogy Finale",
  trilogyRole:
    "Closes the Creation Stones opening trilogy; hands the torch to the Greater War trilogy (Books 4–6).",
  logline:
    "As Ammon’s path hardens after Matter and Water, the Stone of Fire demands sacrifice—igniting loyalties, consuming false shelters, and revealing how far Morningstar’s war already reaches into Proelum.",
  themes: [
    "Sacrifice vs destiny",
    "Purification through trial",
    "Brotherhood under pressure",
    "Mortal choice inside cosmic war",
    "What Guardianship costs",
  ],
  throughlines: [
    "Ammon’s dream channel intensifies—fire visions vs Water’s fluid prophecy.",
    "Cephas / Temple authority fractures as Stone-wielders take sides.",
    "Mikael’s path diverges or mirrors Ammon’s; friendship ledger comes due.",
    "Titans’ Greater War leaks into mortal politics.",
    "Cliff into Book 4 (Air): sky routes between realms open.",
  ],
  acts: [
    {
      id: "act-i",
      title: "Act I — Embers",
      premise:
        "Aftermath of Water. Political heat on Cephas. First authentic Fire manifestations.",
      chapters: [
        {
          id: "c01",
          title: "Ash on the Tide",
          purpose: "Re-anchor cast; show Water’s unresolved cost as ash/heat metaphors.",
          estimatedWords: 3500,
          status: "needs-drive",
          notes: "Sync opening from existing draft pages in Drive.",
        },
        {
          id: "c02",
          title: "The Tempering Yard",
          purpose: "Training sequence that foreshadows Fire trials; physical + spiritual.",
          estimatedWords: 3200,
          status: "outline",
          notes: "Strong VR candidate: training grounds at dusk.",
        },
        {
          id: "c03",
          title: "Letters That Burn",
          purpose: "Information arrives that cannot be unread; alliance pressure.",
          estimatedWords: 2800,
          status: "outline",
          notes: "",
        },
        {
          id: "c04",
          title: "Dream of the Furnace",
          purpose: "Prophetic dream set piece; Fire Stone’s first clear call.",
          estimatedWords: 3600,
          status: "partial",
          notes: "User indicated drafting started—likely here or nearby.",
        },
        {
          id: "c05",
          title: "Split Paths at Dawn",
          purpose: "Ammon/Mikael or cohort diverge; Act I turn.",
          estimatedWords: 3400,
          status: "outline",
          notes: "Preserve brotherhood theme from SoM feedback.",
        },
      ],
    },
    {
      id: "act-ii",
      title: "Act II — Kindling",
      premise:
        "Pursuit of Fire’s locus. False claimants, trials, and widening war news.",
      chapters: [
        {
          id: "c06",
          title: "Leviathan Heat",
          purpose: "Escalate beyond island scale; Levitian / titan pressure.",
          estimatedWords: 4000,
          status: "outline",
          notes: "Anime-scale battle choreography notes in Adaptations.",
        },
        {
          id: "c07",
          title: "The Claimants",
          purpose: "Introduce rivals for Fire; moral gray.",
          estimatedWords: 3300,
          status: "outline",
          notes: "",
        },
        {
          id: "c08",
          title: "Forge of Names",
          purpose: "Identity trial—who Ammon is when stripped of shelter.",
          estimatedWords: 3800,
          status: "outline",
          notes: "Echo SoM theme of self-belief / self-dislike.",
        },
        {
          id: "c09",
          title: "Cinders Between Friends",
          purpose: "Relationship fracture that still loves; cost of Fire.",
          estimatedWords: 3500,
          status: "outline",
          notes: "Do not cut relational scenes in regen.",
        },
        {
          id: "c10",
          title: "The Hidden Hearth",
          purpose: "Midpoint revelation of Fire Stone’s true nature/location.",
          estimatedWords: 4200,
          status: "outline",
          notes: "3D explore scene candidate.",
        },
        {
          id: "c11",
          title: "Smoke Over Proelum",
          purpose: "World stakes: Morningstar / Torin chess move.",
          estimatedWords: 3600,
          status: "outline",
          notes: "",
        },
      ],
    },
    {
      id: "act-iii",
      title: "Act III — Conflagration",
      premise:
        "Confrontation for Fire. Trilogy climax. Bridge to Greater War / Air.",
      chapters: [
        {
          id: "c12",
          title: "White Robes, Red Night",
          purpose: "Guardian doctrine vs necessary violence.",
          estimatedWords: 3900,
          status: "outline",
          notes: "Visual rhyme with Cephas beach assault from SoM.",
        },
        {
          id: "c13",
          title: "The Stone Answers",
          purpose: "Fire Stone claim sequence—cost paid.",
          estimatedWords: 4500,
          status: "outline",
          notes: "Screenplay set-piece #1 for Book 3.",
        },
        {
          id: "c14",
          title: "What Survives the Fire",
          purpose: "Aftermath, grief, new hierarchy of power.",
          estimatedWords: 3200,
          status: "outline",
          notes: "",
        },
        {
          id: "c15",
          title: "Skyward Wound",
          purpose: "Final image: atmosphere tears—Air trilogy cue.",
          estimatedWords: 3000,
          status: "outline",
          notes: "End on forward motion, not false closure.",
        },
      ],
    },
  ],
  regenPriorities: [
    "Import Drive snowflake / grouped acts and replace working chapter titles.",
    "Keep Book 3 leaner than SoM’s 519 pages—target tighter act word budgets.",
    "Carry clarity lessons from SoM feedback into first-draft structure.",
    "Mark Fire set pieces for Higgsfield key art + Explore VR rooms.",
  ],
};

export const book3WordTarget =
  book3.acts.reduce(
    (sum, act) =>
      sum + act.chapters.reduce((s, c) => s + c.estimatedWords, 0),
    0,
  );
