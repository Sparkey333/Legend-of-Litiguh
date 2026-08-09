// Structural diagnostics. Direction-agnostic: the same measurements apply
// whether the scene list was planned forward or recovered from a manuscript.
//
// Every finding names the thing, says why it matters, and proposes a fix.
// Nothing here is a score for its own sake.

import { countWords, mean, median, stdev, clamp, filled, groupBy } from '../core/util.js';
import { characterById, VALUE_AXES } from '../core/model.js';
import { findDisasters } from './distill.js';

const AXIS_BY_ID = Object.fromEntries(VALUE_AXES.map((a) => [a.id, a]));

export function sceneWords(scene) {
  return countWords(scene.text) || scene.wordsEst || 0;
}

/** Position of each scene as a fraction of total word count (0…1). */
export function positions(scenes) {
  const weights = scenes.map((s) => Math.max(1, sceneWords(s)));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return weights.map((w) => {
    const start = acc / total;
    acc += w;
    return { start, end: acc / total, mid: (start + acc / total) / 2 };
  });
}

/** +1 rising, -1 falling, 0 flat. */
export function sceneTurn(scene) {
  if (scene.chargeIn === scene.chargeOut) return 0;
  return scene.chargeOut === '+' ? 1 : -1;
}

/** Running emotional charge, the classic value-shift staircase. */
export function chargeCurve(scenes) {
  let value = 0;
  return scenes.map((scene) => {
    value += sceneTurn(scene);
    return value;
  });
}

export function povBreakdown(project) {
  const scenes = project.scenes;
  const total = scenes.length || 1;
  const grouped = groupBy(scenes, (s) => s.povId || '');
  const rows = [...grouped.entries()].map(([povId, group]) => {
    const character = povId ? characterById(project, povId) : null;
    return {
      povId,
      name: character?.name || (povId ? 'Unknown' : 'Unassigned'),
      color: character?.color || 'var(--line-strong)',
      scenes: group.length,
      words: group.reduce((a, s) => a + sceneWords(s), 0),
      share: group.length / total,
    };
  });
  return rows.sort((a, b) => b.scenes - a.scenes);
}

export function metrics(project) {
  const scenes = project.scenes;
  const lengths = scenes.map(sceneWords).filter((n) => n > 0);
  const written = scenes.reduce((a, s) => a + countWords(s.text), 0);
  const planned = scenes.reduce((a, s) => a + (s.wordsEst || 0), 0);
  const turns = scenes.map(sceneTurn);

  return {
    sceneCount: scenes.length,
    chapterCount: new Set(scenes.map((s) => s.chapter).filter(Boolean)).size,
    words: { written, planned, total: Math.max(written, planned), target: project.targetWords || 0 },
    scene: {
      meanWords: Math.round(mean(lengths)),
      medianWords: Math.round(median(lengths)),
      stdevWords: Math.round(stdev(lengths)),
      shortest: lengths.length ? Math.min(...lengths) : 0,
      longest: lengths.length ? Math.max(...lengths) : 0,
    },
    turns: {
      rising: turns.filter((t) => t > 0).length,
      falling: turns.filter((t) => t < 0).length,
      flat: turns.filter((t) => t === 0).length,
    },
    pov: povBreakdown(project),
    characters: {
      total: project.characters.length,
      major: project.characters.filter((c) => c.role !== 'minor').length,
    },
  };
}

/** Longest run of consecutive scenes turning the same way. */
export function longestMonotoneRun(scenes) {
  let best = { length: 0, start: 0, dir: 0 };
  let run = 0;
  let dir = null;
  scenes.forEach((scene, i) => {
    const t = sceneTurn(scene);
    if (t !== 0 && t === dir) {
      run += 1;
    } else {
      run = t === 0 ? 0 : 1;
      dir = t;
    }
    if (run > best.length) best = { length: run, start: i - run + 1, dir: t };
  });
  return best;
}

/**
 * The full report.
 * @returns {{metrics:object, findings:object[], series:object}}
 */
export function analyze(project) {
  const scenes = project.scenes;
  const m = metrics(project);
  const findings = [];
  const pos = positions(scenes);
  const curve = chargeCurve(scenes);

  if (!scenes.length) {
    return {
      metrics: m,
      findings: [{
        level: 'low',
        title: 'No scenes yet',
        body: 'Diagnostics need a scene list. Build one at rung 8, or import a manuscript and let Fractal Distillation cut it for you.',
        fix: 'Go to Scenes → Add scene, or Distill → Ingest.',
        view: 'scenes',
      }],
      series: { curve: [], positions: [], lengths: [] },
    };
  }

  /* ---- Flat scenes ---- */
  const flat = scenes.filter((s) => sceneTurn(s) === 0);
  if (flat.length) {
    const share = flat.length / scenes.length;
    findings.push({
      level: share > 0.35 ? 'high' : share > 0.15 ? 'medium' : 'low',
      title: `${flat.length} scene${flat.length > 1 ? 's' : ''} do not turn`,
      body: 'The value charge enters and exits at the same polarity, so nothing changed. Those are episodes, not scenes.',
      fix: `Start with “${flat[0].title}” — decide what is worse (or better) at the end than at the start, or fold it into its neighbour.`,
      view: 'scenes',
      sceneIds: flat.slice(0, 12).map((s) => s.id),
    });
  }

  /* ---- Monotone runs ---- */
  const run = longestMonotoneRun(scenes);
  if (run.length >= 4) {
    findings.push({
      level: run.length >= 6 ? 'high' : 'medium',
      title: `${run.length} scenes in a row turn ${run.dir > 0 ? 'positive' : 'negative'}`,
      body: run.dir > 0
        ? 'Unbroken good news reads as no news. Readers stop believing the stakes.'
        : 'Unbroken bad news numbs. Without a reprieve, the reader stops feeling the losses.',
      fix: `Around scene ${run.start + 1}, give the reader a turn the other way — even a small one.`,
      view: 'analysis',
    });
  }

  /* ---- Disaster placement ---- */
  const disasters = findDisasters(scenes, 3);
  if (disasters.length === 3) {
    const marks = [0.25, 0.5, 0.75];
    const drift = disasters.map((d, i) => Math.abs(pos[d.index].mid - marks[i]));
    const worst = Math.max(...drift);
    if (worst > 0.12) {
      const idx = drift.indexOf(worst);
      const actual = Math.round(pos[disasters[idx].index].mid * 100);
      findings.push({
        level: worst > 0.2 ? 'medium' : 'low',
        title: `Disaster ${idx + 1} lands at ${actual}%, not ${marks[idx] * 100}%`,
        body: 'The Snowflake places the three disasters near the quarter marks. Large drift usually means a sagging middle or a rushed third act.',
        fix: actual < marks[idx] * 100
          ? 'The material after it has to carry too much. Consider expanding what follows, or moving the disaster later.'
          : 'Everything before it is setup. Consider cutting into the opening, or bringing the disaster forward.',
        view: 'analysis',
      });
    } else {
      findings.push({
        level: 'good',
        title: 'Disasters sit close to the quarter marks',
        body: `Landing at ${disasters.map((d) => `${Math.round(pos[d.index].mid * 100)}%`).join(', ')}.`,
        fix: null,
        view: 'analysis',
      });
    }
  } else if (scenes.length >= 12) {
    findings.push({
      level: 'medium',
      title: `Only ${disasters.length} of 3 disasters detectable`,
      body: 'A disaster shows up as a scene entering positive and leaving negative. Fewer than three suggests the value charges are not set yet.',
      fix: 'Set charge in/out on the scene board — the turn markers on each card.',
      view: 'scenes',
    });
  }

  /* ---- Pacing variance ---- */
  if (m.scene.medianWords > 0) {
    const outliers = scenes
      .map((s, i) => ({ s, i, w: sceneWords(s) }))
      .filter(({ w }) => w > m.scene.medianWords * 2.6 && w > 400);
    if (outliers.length) {
      findings.push({
        level: 'low',
        title: `${outliers.length} scene${outliers.length > 1 ? 's run' : ' runs'} far longer than the median`,
        body: `Median scene is ${m.scene.medianWords} words; these run to ${Math.max(...outliers.map((o) => o.w))}.`,
        fix: `“${outliers[0].s.title}” is likely two scenes wearing one coat. Look for the second goal.`,
        view: 'scenes',
        sceneIds: outliers.slice(0, 8).map((o) => o.s.id),
      });
    }
  }

  /* ---- POV balance ---- */
  const named = m.pov.filter((p) => p.povId);
  const unassigned = m.pov.find((p) => !p.povId);
  if (unassigned && unassigned.scenes / scenes.length > 0.25) {
    findings.push({
      level: 'medium',
      title: `${unassigned.scenes} scenes have no POV character`,
      body: 'POV balance, colour coding and character-arc tracking all read from this field.',
      fix: 'Assign POV from each scene card, or use the cast extracted by Fractal Distillation.',
      view: 'scenes',
    });
  }
  if (named.length >= 2) {
    const top = named[0];
    if (top.share > 0.75 && named.length > 2) {
      findings.push({
        level: 'low',
        title: `${top.name} holds ${Math.round(top.share * 100)}% of scenes`,
        body: 'Not wrong — but the other POVs may be too thin to earn their place.',
        fix: 'Either give the secondary POVs a real arc, or fold their scenes into the lead’s.',
        view: 'characters',
      });
    }
    const orphans = named.filter((p) => p.scenes <= 2 && named.length > 2);
    if (orphans.length) {
      findings.push({
        level: 'low',
        title: `${orphans.length} POV${orphans.length > 1 ? 's appear' : ' appears'} in two scenes or fewer`,
        body: `${orphans.map((o) => o.name).join(', ')}. A POV the reader visits twice rarely pays for the head-hop.`,
        fix: 'Promote them to a real thread or re-anchor those scenes to an existing POV.',
        view: 'characters',
      });
    }
  }

  /* ---- Value axis coherence ---- */
  const axes = scenes.map((s) => s.valueAxis).filter(Boolean);
  if (axes.length >= 5) {
    const counts = groupBy(axes, (a) => a);
    const dominant = [...counts.entries()].sort((a, b) => b[1].length - a[1].length)[0];
    const dominantShare = dominant[1].length / axes.length;
    if (dominantShare < 0.4 && counts.size > 4) {
      findings.push({
        level: 'low',
        title: `Scenes turn on ${counts.size} different value axes`,
        body: 'A novel usually has one controlling value with subplots on others. Too many competing axes reads as tonal drift.',
        fix: `Pick the global value — ${AXIS_BY_ID[dominant[0]]?.label || dominant[0]} is currently the most used — and make sure the climax turns on it.`,
        view: 'analysis',
      });
    }
  }

  /* ---- Ending polarity ---- */
  if (scenes.length >= 8) {
    const finalValue = curve[curve.length - 1];
    const trough = Math.min(...curve);
    if (finalValue <= trough + 1 && finalValue < 0) {
      findings.push({
        level: 'low',
        title: 'The book ends at or near its lowest charge',
        body: 'That is a legitimate tragic shape — worth confirming it is deliberate rather than a draft that ran out of road.',
        fix: 'If the ending should lift, the final scene needs a turn the other way.',
        view: 'analysis',
      });
    }
  }

  /* ---- Length against target ---- */
  if (m.words.target && m.words.total) {
    const ratio = m.words.total / m.words.target;
    if (ratio < 0.6 || ratio > 1.4) {
      findings.push({
        level: 'low',
        title: `Projected length is ${Math.round(ratio * 100)}% of target`,
        body: `${m.words.total.toLocaleString()} words against a ${m.words.target.toLocaleString()}-word target.`,
        fix: ratio < 1
          ? 'Either the scene list is incomplete or the estimates are low — check the shortest scenes.'
          : 'Look for the scenes running past 2.6× the median; those are usually the surplus.',
        view: 'scenes',
      });
    }
  }

  const order = { high: 0, medium: 1, low: 2, good: 3 };
  findings.sort((a, b) => order[a.level] - order[b.level]);

  return {
    metrics: m,
    findings,
    series: {
      curve,
      positions: pos,
      lengths: scenes.map(sceneWords),
      turns: scenes.map(sceneTurn),
      disasters: disasters.map((d) => d.index),
    },
  };
}

/** A single 0–100 "structural health" number, for the dashboard. */
export function healthScore(project) {
  const { metrics: m, findings } = analyze(project);
  if (!m.sceneCount) return { score: 0, label: 'No structure yet' };
  const penalty = findings.reduce((acc, f) => {
    if (f.level === 'high') return acc + 18;
    if (f.level === 'medium') return acc + 9;
    if (f.level === 'low') return acc + 3;
    return acc;
  }, 0);
  const coverageBonus = clamp(
    (project.scenes.filter((s) => filled(s.summary)).length / m.sceneCount) * 12,
    0,
    12,
  );
  const score = clamp(Math.round(88 - penalty + coverageBonus), 0, 100);
  const label = score >= 80 ? 'Sound' : score >= 60 ? 'Workable' : score >= 40 ? 'Wobbly' : 'Needs structure';
  return { score, label };
}
