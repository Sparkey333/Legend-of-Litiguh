export type Medium = "prose" | "audiobook" | "screenplay" | "kdp";

export type BookRecord = {
  slug: string;
  title: string;
  author: string;
  seriesLabel: string;
  published?: string;
  pages?: number;
  asin?: string;
  amazonUrl?: string;
  goodreadsUrl?: string;
  formats: Medium[];
  blurb: string;
  longBlurb: string;
  coverGradient: string;
  stoneHue: string;
  kdpMeta: {
    categories: string[];
    keywords: string[];
    ageRange: string;
    language: string;
    notes: string[];
  };
  assetsExpected: string[];
  revisionGoals: string[];
};

export const books: BookRecord[] = [
  {
    slug: "stone-of-matter",
    title: "Stone of Matter",
    author: "B. L. Barkey",
    seriesLabel: "Legend of Litiguh · Book 1",
    published: "April 10, 2019",
    pages: 519,
    asin: "B07QDW1XF6",
    amazonUrl:
      "https://www.amazon.com/dp/B07QDW1XF6",
    goodreadsUrl:
      "https://www.goodreads.com/book/show/48904230-stone-of-matter",
    formats: ["prose", "audiobook", "screenplay", "kdp"],
    blurb:
      "Ammon dreams of becoming a Guardian on Cephas Island—until prophetic dreams and a war over the Creation Stones force him onto a path that may decide existence itself.",
    longBlurb:
      "Most dreams are a collection of simple, random thoughts. But for some, they have the power to destroy the world… Ammon is a young man with big ambitions. He lives on the beautiful tropical island of Cephas surrounded by his friends and family. Aspiring to become a Guardian—the protectors of their homelands—he and his brother train relentlessly every day. When Ammon is plagued with strange and vivid dreams, he is forced down a perilous path. The power of the Creation Stones is about to be revealed to the world of Proelum… and the war for all existence is nigh.",
    coverGradient:
      "linear-gradient(145deg, #3d3428 0%, #8b7355 42%, #c4a574 70%, #e8c99a 100%)",
    stoneHue: "#8b7355",
    kdpMeta: {
      categories: [
        "Fantasy / Epic",
        "Young Adult / Fantasy",
        "Christian Fantasy / Sci-Fi (Readers' Favorite classification)",
      ],
      keywords: [
        "Creation Stones",
        "Guardians",
        "Cephas Island",
        "Proelum",
        "titans",
        "coming of age",
        "light and dark",
      ],
      ageRange: "YA / crossover adult epic fantasy",
      language: "English",
      notes: [
        "Kindle ebook ASIN B07QDW1XF6 (verify paperback ISBN from KDP dashboard when uploading screenshots).",
        "Audiobook narrated by KC Johnston (cited in reader reviews).",
        "Full screenplay manuscript exists in Drive — place under content/manuscripts/som/screenplay/.",
        "Wishing Shelf Book Awards: Red Ribbon; reader panel ~4 stars; editing flagged as primary revision lever.",
      ],
    },
    assetsExpected: [
      "cover art / KDP mockups",
      "chapter illustrations from Word/Sheets",
      "audiobook cover & sample",
      "screenplay PDF/DOCX",
      "Amazon & KDP screenshots",
    ],
    revisionGoals: [
      "Shorten overall length without losing lore depth",
      "Clarify early cosmic/titan framing so readers track faster",
      "Tighten plot through-lines flagged as complex/confusing",
      "Preserve poetic prose and character relationships (reader strengths)",
      "Align prose ↔ audiobook ↔ screenplay regeneration notes",
    ],
  },
  {
    slug: "stone-of-water",
    title: "Stone of Water",
    author: "B. L. Barkey",
    seriesLabel: "Legend of Litiguh · Book 2",
    formats: ["prose", "kdp"],
    blurb:
      "The second Stone rises through tide and depth. Loyalty, destiny, and the Greater War press harder on Ammon and those who chose with him.",
    longBlurb:
      "Stone of Water continues the Legend of Litiguh after the revelations of Matter. Public retail metadata is thinner online than Book 1—pull KDP listing screenshots, A+ content, and review exports into content/feedback/sow/ so the revision desk matches Amazon reality before the next regen pass.",
    coverGradient:
      "linear-gradient(145deg, #0d3d4a 0%, #1a6b7a 40%, #3a9aaa 68%, #a8d8e0 100%)",
    stoneHue: "#2a8f9e",
    kdpMeta: {
      categories: ["Fantasy / Epic", "Young Adult / Fantasy"],
      keywords: [
        "Stone of Water",
        "Creation Stones",
        "Litiguh",
        "Proelum",
        "Ammon",
      ],
      ageRange: "YA / crossover adult epic fantasy",
      language: "English",
      notes: [
        "Awaiting Drive + KDP screenshot ingest for exact ASIN, page count, and categories.",
        "Manuscript + snowflake planning expected under content/manuscripts/sow/.",
      ],
    },
    assetsExpected: [
      "cover art",
      "KDP / Amazon screenshots",
      "reviews export",
      "chapter art from planning docs",
    ],
    revisionGoals: [
      "Shorten and clarify continuation beats from SoM",
      "Strengthen Water-stone set pieces for future 3D/VR",
      "Harvest reader feedback once KDP reviews are imported",
    ],
  },
];

export function getBook(slug: string) {
  return books.find((b) => b.slug === slug);
}
