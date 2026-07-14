export type AdaptationMedium =
  | "prose"
  | "audiobook"
  | "screenplay"
  | "feature-film"
  | "tv-series"
  | "manga"
  | "anime"
  | "game-3d"
  | "vr";

export type MediumNote = {
  medium: AdaptationMedium;
  title: string;
  strengthsFromSource: string[];
  translationRules: string[];
  watchouts: string[];
  litiguhHooks: string[];
};

export const mediumNotes: MediumNote[] = [
  {
    medium: "prose",
    title: "Novel (source of truth)",
    strengthsFromSource: [
      "Interiority, dream logic, thematic essay moments",
      "Brotherhood and friendship texture",
      "Layered lore (Torin, Morningstar, seven Stones)",
    ],
    translationRules: [
      "Snowflake → acts → chapters remain the revision spine",
      "Shorten by cutting revisit loops, not emotional peaks",
      "Signpost cosmic vs mortal timelines early",
    ],
    watchouts: ["Complexity fatigue", "Wordiness called out by readers"],
    litiguhHooks: ["Creation Stones doctrine quote as motif chapters"],
  },
  {
    medium: "audiobook",
    title: "Audiobook",
    strengthsFromSource: [
      "KC Johnston narration praised",
      "Poetic cadence rewards listening",
    ],
    translationRules: [
      "Write aloud: shorten nested clauses",
      "Distinct vocal identities for titans vs Guardians vs teens",
      "Dream sequences need sonic ‘doors’ (motif cues)",
    ],
    watchouts: ["Long exposition blocks fatigue ears faster than eyes"],
    litiguhHooks: ["Temple march / beach assault as timed set pieces"],
  },
  {
    medium: "screenplay",
    title: "Screenplay (SoM manuscript exists)",
    strengthsFromSource: [
      "Cinematic titans and Guardian beach defense",
      "Clear visual iconography (white robes, Temple, ships)",
    ],
    translationRules: [
      "Externalize dreams with recurring visual grammar",
      "One sequence = one emotional turn",
      "Preserve Ammon’s choice architecture on the page",
    ],
    watchouts: [
      "Do not dump seven-Stone theology in dialogue dumps",
      "Keep YA heart while allowing epic scale",
    ],
    litiguhHooks: [
      "Open cold on titan war OR on childhood beach assault—pick one mythic entrance",
    ],
  },
  {
    medium: "feature-film",
    title: "Feature film",
    strengthsFromSource: ["Mythic stakes", "Island paradise invaded"],
    translationRules: [
      "One film ≈ Act structure of SoM only, or trilogy films per Creation Stones",
      "Compress side quests; protect Ammon–Mikael spine",
      "Stone of Matter MacGuffin must stay spiritual, not only physical",
    ],
    watchouts: ["519 pages cannot map 1:1", "Genre blend may confuse marketing"],
    litiguhHooks: ["Sunset Cephas assault as trailer centerpiece"],
  },
  {
    medium: "tv-series",
    title: "TV / Netflix-style series",
    strengthsFromSource: [
      "Ensemble friends",
      "School/training arcs",
      "Seasonal Stone reveals",
    ],
    translationRules: [
      "S1 = Stone of Matter (training + first Stone + beach myth)",
      "S2 = Stone of Water",
      "S3 = Stone of Fire (trilogy finale)",
      "Anthology cold opens: titan war vs island life",
    ],
    watchouts: ["Keep lore bible tight for writers’ room"],
    litiguhHooks: ["Episode titles from chapter snowflake groups"],
  },
  {
    medium: "manga",
    title: "Manga",
    strengthsFromSource: ["Symbolic light/dark", "Brother rivalry/love"],
    translationRules: [
      "Silent splash pages for Temple / Stone reveals",
      "Dream chapters use panel borders that dissolve",
      "Vertical emotional beats > exposition balloons",
    ],
    watchouts: ["Western prose density must become visual metaphor"],
    litiguhHooks: ["Seven Stones as volume cover series"],
  },
  {
    medium: "anime",
    title: "Anime",
    strengthsFromSource: [
      "Leviathans, titans, anti-gravity trials",
      "Training arcs and tournament energy",
    ],
    translationRules: [
      "Cour structure mirrors acts",
      "OP/ED motifs: Matter earth tones → Water → Fire palette shift",
      "Choreograph Guardian fluid motion vs pirate chaos",
    ],
    watchouts: ["Avoid power-scaling inconsistency across Stones"],
    litiguhHooks: ["Beach defense as episode 1 or 2 set piece"],
  },
  {
    medium: "game-3d",
    title: "3D virtual spaces",
    strengthsFromSource: ["Distinct locations: beach, Temple, training yards"],
    translationRules: [
      "Explore best scenes as walkable dioramas first",
      "Narrative hotspots = chapter moments, not open-world bloat",
      "Stone rooms teach lore via environment",
    ],
    watchouts: ["Gameplay must not contradict canon destiny themes"],
    litiguhHooks: ["Cephas beach at crimson sunset; Temple doors opening"],
  },
  {
    medium: "vr",
    title: "VR / eventual headset mode",
    strengthsFromSource: ["Immersive island + cosmic dream dual scale"],
    translationRules: [
      "Comfort locomotion around Temple & beach",
      "Dream VR: scale shift from mortal → titan",
      "Audio-first: reuse audiobook motif thinking",
    ],
    watchouts: ["Motion sickness in combat; prefer vignette battles early"],
    litiguhHooks: ["Stand in Guardian line as dust storm rises"],
  },
];

export const crossMediumMatrix: {
  from: AdaptationMedium;
  to: AdaptationMedium;
  note: string;
}[] = [
  {
    from: "prose",
    to: "screenplay",
    note: "Convert interior monologue to image + action; keep choice points.",
  },
  {
    from: "screenplay",
    to: "prose",
    note: "When regenerating chapters, steal scene economy; restore inner life.",
  },
  {
    from: "prose",
    to: "audiobook",
    note: "Trim nested asides; add breath and name repetition for ear.",
  },
  {
    from: "audiobook",
    to: "anime",
    note: "Narration pacing informs episode act breaks and score hits.",
  },
  {
    from: "manga",
    to: "game-3d",
    note: "Key splash compositions become camera bookmarks in Explore.",
  },
  {
    from: "tv-series",
    to: "vr",
    note: "Episode locations become VR chapters; binge order = tour order.",
  },
];
