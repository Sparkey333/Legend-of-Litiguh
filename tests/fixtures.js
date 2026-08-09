// Shared fixtures: a small synthetic manuscript and a built project.

import { normalizeProject, makeScene, makeCharacter } from '../src/core/model.js';

export const CHAPTERED_MANUSCRIPT = `Chapter One — The Erasure

Litiguh unrolled the last sheet and found the province gone. Not damaged. Removed.
Vance had signed the order, and Litiguh had counter-signed it without reading.

"You knew," said Vance.

"I signed it," Litiguh said. "That is not the same."

Chapter Two — The Archive

The drowned archive kept its own hours. Litiguh went down at low tide.
Vance was already there, waiting beside a lamp that should not have been lit.

Chapter Three — Low Water

By the third week Litiguh had copied enough to prove the erasure.
Vance took the copies and burned them, and the tide came in early.
`;

export const GLYPH_MANUSCRIPT = `The road out of the city was longer than the map claimed.

* * *

At the ford she met a surveyor who did not know her name.

* * *

The surveyor's notes contradicted every chart she carried.
`;

export function makeTestProject({ scenes = 12, characters = 3 } = {}) {
  const cast = Array.from({ length: characters }, (_, i) =>
    makeCharacter({
      id: `chr_${i}`,
      name: ['Litiguh', 'Vance', 'Ferrow', 'Odile', 'Kest'][i] || `Character ${i}`,
      role: i === 0 ? 'protagonist' : i === 1 ? 'antagonist' : 'major',
      goal: i === 0 ? 'finish the erased map' : '',
      epiphany: i === 0 ? 'the map was never the point' : '',
    }));

  // Exactly three downward swings, sitting near the quarter marks. Every other
  // scene rises, so `findDisasters` has an unambiguous answer to find.
  const disasterAt = new Set([
    Math.floor(scenes * 0.25),
    Math.floor(scenes * 0.5),
    Math.floor(scenes * 0.75),
  ]);

  const list = Array.from({ length: scenes }, (_, i) => {
    const isDisaster = disasterAt.has(i);
    return makeScene({
      id: `scn_${i}`,
      title: `Scene ${i + 1}`,
      summary: `Something happens in scene ${i + 1}.`,
      povId: cast[i % cast.length].id,
      chargeIn: isDisaster ? '+' : '-',
      chargeOut: isDisaster ? '-' : '+',
      wordsEst: 1500,
      valueAxis: 'truth-lie',
    });
  });

  return normalizeProject({
    id: 'prj_test',
    title: 'Test Novel',
    targetWords: scenes * 1500,
    characters: cast,
    scenes: list,
    snowflake: {
      logline: 'A cartographer must finish an erased map.',
      paragraph: {
        setup: 'Setup sentence.',
        disaster1: 'First disaster.',
        disaster2: 'Second disaster.',
        disaster3: 'Third disaster.',
        ending: 'Ending sentence.',
      },
      onePage: ['a', 'b', 'c', 'd', 'e'],
      fourPage: ['a', 'b', 'c', 'd'],
      draftNotes: '',
    },
  });
}
