export type ReviewSource =
  | "goodreads"
  | "wishing-shelf"
  | "readers-favorite"
  | "amazon"
  | "internal";

export type Review = {
  id: string;
  book: "stone-of-matter" | "stone-of-water";
  source: ReviewSource;
  author: string;
  date?: string;
  rating?: string;
  quote: string;
  themes: string[];
};

/** Public feedback corpus — seed for revision before Drive/KDP imports. */
export const reviews: Review[] = [
  {
    id: "gr-dustin",
    book: "stone-of-matter",
    source: "goodreads",
    author: "Dustin Korth",
    date: "2019-12-20",
    quote:
      "Wonderfully unique and familiar. Gripping as the first novel of Litiguh. Listened to the audiobook and read some prose—great writing, thorough characters.",
    themes: ["audiobook", "series hook", "characters"],
  },
  {
    id: "gr-jennifer",
    book: "stone-of-matter",
    source: "goodreads",
    author: "Jennifer Kearl",
    date: "2020-02-02",
    quote:
      "Detailed descriptions keep you immersed. Reminds me of Mortal Instruments-scale worldbuilding.",
    themes: ["worldbuilding", "immersion"],
  },
  {
    id: "gr-chimene",
    book: "stone-of-matter",
    source: "goodreads",
    author: "Chimene",
    date: "2020-04-25",
    quote:
      "Writing is beautiful and thought-provoking. Characters have depth and strong relationships. Rare fiction that makes you question your own path.",
    themes: ["prose", "relationships", "theme"],
  },
  {
    id: "ws-panel",
    book: "stone-of-matter",
    source: "wishing-shelf",
    author: "Wishing Shelf panel (15 readers)",
    date: "2020-03-30",
    rating: "4 stars / Red Ribbon",
    quote:
      "Editing 6/10, writing style 8/10, content 8/10, cover 7/10. Strengths: plotting and characters. Weakness: intricate plot can confuse; needs clearer guidance for the reader.",
    themes: ["editing", "clarity", "pacing", "cover"],
  },
  {
    id: "ws-comment-confused",
    book: "stone-of-matter",
    source: "wishing-shelf",
    author: "Male reader, 54",
    quote:
      "Solid character development and poetic style, but plot is a little confusing and hard to follow. A good editor might help.",
    themes: ["clarity", "editing"],
  },
  {
    id: "ws-comment-depth",
    book: "stone-of-matter",
    source: "wishing-shelf",
    author: "Female reader, 53",
    quote:
      "Excellent prose and well-plotted but complex. Not for a lazy reader—help the reader follow the intricate plot better.",
    themes: ["prose", "clarity", "complexity"],
  },
  {
    id: "rf-kc",
    book: "stone-of-matter",
    source: "readers-favorite",
    author: "K.C. Finn (Readers' Favorite)",
    date: "2020-04-08",
    quote:
      "Superb modern fantasy epic with cinematic Titans, emotional realism around justice/loyalty/heroism, and strong character work on Ammon.",
    themes: ["cinematic", "titans", "character"],
  },
  {
    id: "gr-craig",
    book: "stone-of-matter",
    source: "goodreads",
    author: "Craig Jr.",
    date: "2019-12-17",
    quote:
      "Genre-blends fantasy, post-destruction, and sci-fi (anti-gravity trials). Plot can get confusing; enjoyed KC Johnston narration.",
    themes: ["genre blend", "clarity", "audiobook"],
  },
  {
    id: "gr-lizzie",
    book: "stone-of-matter",
    source: "goodreads",
    author: "Lizzie Morse",
    date: "2023-08-21",
    quote:
      "Seven Creation Stones hidden by Torin vs Morningstar. Sometimes wordy but clear at all angles. Loved Ammon & Mikael and the good/evil tension.",
    themes: ["lore", "brothers", "wordiness"],
  },
  {
    id: "sow-placeholder",
    book: "stone-of-water",
    source: "internal",
    author: "Intake placeholder",
    quote:
      "No public review corpus loaded yet. Drop Amazon/KDP review exports and screenshots into content/feedback/sow/.",
    themes: ["intake"],
  },
];

export const revisionDirectivesFromFeedback = [
  {
    priority: 1,
    title: "Shorten & clarify without sanding the soul",
    detail:
      "Readers love prose beauty, character depth, and theme. They stumble on early complexity and length. Regen passes should cut repetition and signpost cosmic vs mortal timelines.",
  },
  {
    priority: 2,
    title: "Guide the intricate plot",
    detail:
      "Wishing Shelf and multiple Goodreads notes: help the reader track. Chapter breadcrumbs, clearer POV anchors, and act-level maps in Studio.",
  },
  {
    priority: 3,
    title: "Preserve relationships & brotherhood",
    detail:
      "Ammon–Mikael and friend bonds are a standout. Protect these in cuts; elevate them in screenplay, manga panels, and VR scenes.",
  },
  {
    priority: 4,
    title: "Cinematic set pieces → multi-medium",
    detail:
      "Pirate assault on Cephas, Temple Guardians, titan war, anti-gravity trials, dream sequences—prime candidates for screenplay beats, anime episodes, and 3D/VR spaces.",
  },
  {
    priority: 5,
    title: "Import SoW Amazon truth",
    detail:
      "Book 2 needs KDP metadata, screenshots, and reviews before a parallel regen plan.",
  },
];
