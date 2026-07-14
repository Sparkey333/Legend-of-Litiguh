export type ExploreScene = {
  id: string;
  book: "stone-of-matter" | "stone-of-water";
  title: string;
  excerptCue: string;
  whyBest: string;
  imageSrc?: string;
  environment: {
    sky: string;
    ground: string;
    accent: string;
    fog: string;
  };
  landmarks: string[];
  vrReadiness: "prototype" | "blocked-needs-art" | "planned";
  higgsfieldPrompt: string;
};

export const exploreScenes: ExploreScene[] = [
  {
    id: "cephas-beach-assault",
    book: "stone-of-matter",
    title: "Cephas Beach — Crimson Sunset Assault",
    excerptCue:
      "Twelve foreign ships, Temple doors opening, Guardians in white against hellfire of metal.",
    whyBest:
      "Most cited cinematic set piece; perfect first VR/3D diorama and trailer image.",
    imageSrc: "/art/scenes/cephas-beach-assault.png",
    environment: {
      sky: "#c45c3a",
      ground: "#c4a574",
      accent: "#f2e6d4",
      fog: "#8b451820",
    },
    landmarks: ["Beach", "White Temple", "Guardian lines", "Pirate ships"],
    vrReadiness: "prototype",
    higgsfieldPrompt:
      "Epic fantasy tropical island beach at crimson sunset, white stone temple doors open, two parallel lines of white-robed Guardians facing twelve wooden warships firing on the shore, dust and sand spray, cinematic wide shot, Legend of Litiguh, no modern text",
  },
  {
    id: "temple-interior",
    book: "stone-of-matter",
    title: "Temple Interior — Bright Void",
    excerptCue: "Ghostly white structure; doors fall open onto a bright void.",
    whyBest: "Spiritual architecture; strong contrast to beach chaos.",
    imageSrc: "/art/scenes/temple-interior.png",
    environment: {
      sky: "#e8f0f2",
      ground: "#d9d2c5",
      accent: "#ffffff",
      fog: "#ffffff55",
    },
    landmarks: ["Nave light", "Stone columns", "Guardian threshold"],
    vrReadiness: "prototype",
    higgsfieldPrompt:
      "Interior of a luminous white fantasy temple, soft volumetric light, sand and flower petals drifting in, solemn empty threshold, spiritual epic atmosphere",
  },
  {
    id: "training-antigrav",
    book: "stone-of-matter",
    title: "Guardian Trials — Anti-Gravity Chamber",
    excerptCue: "Sci-fi trial space inside the fantasy schooling arc.",
    whyBest:
      "Shows Litiguh’s genre blend; unique gameplay/VR locomotion sandbox.",
    imageSrc: "/art/scenes/training-antigrav.png",
    environment: {
      sky: "#1a2a3a",
      ground: "#2a3a4a",
      accent: "#5ec8e0",
      fog: "#0a102055",
    },
    landmarks: ["Floating platforms", "Trial markers", "Observation ring"],
    vrReadiness: "planned",
    higgsfieldPrompt:
      "Fantasy-sci-fi anti-gravity training chamber, floating stone platforms, soft cyan light rings, young Guardian trainees, cinematic concept art",
  },
  {
    id: "dream-titans",
    book: "stone-of-matter",
    title: "Dreamscale — Titans over Creation",
    excerptCue: "Spiritual titans war over Creation Stones above the infant world.",
    whyBest: "Cosmic scale contrast to island intimacy; anime & VR dream mode.",
    imageSrc: "/art/scenes/dream-titans.png",
    environment: {
      sky: "#0b1020",
      ground: "#1a1530",
      accent: "#e8a54b",
      fog: "#4010a020",
    },
    landmarks: ["Stone fragments", "Light/dark fronts", "Proelum below"],
    vrReadiness: "planned",
    higgsfieldPrompt:
      "Colossal spiritual titans clashing above a small glowing planet, seven crystal creation stones suspended in space, light versus dark energy, mythic cosmic fantasy",
  },
  {
    id: "water-reef-gate",
    book: "stone-of-water",
    title: "Reef Gate — Stone of Water Approach",
    excerptCue:
      "Working scene until Drive manuscript confirms canonical Water locus.",
    whyBest: "Book 2 signature biome for palette shift Matter→Water.",
    imageSrc: "/art/scenes/water-reef-gate.png",
    environment: {
      sky: "#7ec8d8",
      ground: "#1a5a5a",
      accent: "#a8f0e8",
      fog: "#1a6b7a33",
    },
    landmarks: ["Reef arches", "Bioluminescent channels", "Stone plinth"],
    vrReadiness: "prototype",
    higgsfieldPrompt:
      "Underwater fantasy reef gateway, turquoise shafts of light, ancient stone plinth holding a glowing blue creation stone, serene and dangerous, Legend of Litiguh",
  },
];
