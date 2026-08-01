/**
 * Version comparison.
 *
 * A line-level longest-common-subsequence diff, aligned into rows so the two
 * versions can be shown side by side. No dependency, and small enough to run
 * inside a Server Component for the document sizes we produce.
 */

import type { ArtifactSectionRecord, ArtifactVersionRecord } from './types';

export type DiffOp = 'same' | 'added' | 'removed' | 'changed';

export interface DiffRow {
  op: DiffOp;
  left: string | null;
  right: string | null;
  leftLine: number | null;
  rightLine: number | null;
}

function splitLines(value: string): string[] {
  return value.replace(/\r\n?/g, '\n').split('\n');
}

/**
 * Classic dynamic-programming LCS. Capped: past ~4,000 lines a side we fall
 * back to a whole-block replacement rather than allocate a 16M cell table.
 */
function lcsMatrix(a: string[], b: string[]): Uint32Array {
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);

  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * width + j] =
        a[i] === b[j]
          ? table[(i + 1) * width + (j + 1)] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + (j + 1)]);
    }
  }

  return table;
}

const MAX_DIFF_LINES = 4_000;

export function diffLines(before: string, after: string): DiffRow[] {
  const a = splitLines(before);
  const b = splitLines(after);

  if (a.length > MAX_DIFF_LINES || b.length > MAX_DIFF_LINES) {
    return [
      {
        op: 'changed',
        left: before,
        right: after,
        leftLine: 1,
        rightLine: 1,
      },
    ];
  }

  const width = b.length + 1;
  const table = lcsMatrix(a, b);

  const raw: DiffRow[] = [];
  let i = 0;
  let j = 0;

  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      raw.push({
        op: 'same',
        left: a[i],
        right: b[j],
        leftLine: i + 1,
        rightLine: j + 1,
      });
      i += 1;
      j += 1;
    } else if (table[(i + 1) * width + j] >= table[i * width + (j + 1)]) {
      raw.push({
        op: 'removed',
        left: a[i],
        right: null,
        leftLine: i + 1,
        rightLine: null,
      });
      i += 1;
    } else {
      raw.push({
        op: 'added',
        left: null,
        right: b[j],
        leftLine: null,
        rightLine: j + 1,
      });
      j += 1;
    }
  }

  while (i < a.length) {
    raw.push({
      op: 'removed',
      left: a[i],
      right: null,
      leftLine: i + 1,
      rightLine: null,
    });
    i += 1;
  }

  while (j < b.length) {
    raw.push({
      op: 'added',
      left: null,
      right: b[j],
      leftLine: null,
      rightLine: j + 1,
    });
    j += 1;
  }

  return pairAdjacent(raw);
}

/**
 * A removal immediately followed by an addition is a rewritten line, and reads
 * far better on one row than on two.
 */
function pairAdjacent(rows: DiffRow[]): DiffRow[] {
  const paired: DiffRow[] = [];
  let index = 0;

  while (index < rows.length) {
    const current = rows[index];

    if (current.op === 'removed') {
      let run = 0;
      while (rows[index + run]?.op === 'removed') run += 1;

      let additions = 0;
      while (rows[index + run + additions]?.op === 'added') additions += 1;

      const pairs = Math.min(run, additions);

      for (let offset = 0; offset < pairs; offset += 1) {
        const removed = rows[index + offset];
        const added = rows[index + run + offset];

        paired.push({
          op: 'changed',
          left: removed.left,
          right: added.right,
          leftLine: removed.leftLine,
          rightLine: added.rightLine,
        });
      }

      for (let offset = pairs; offset < run; offset += 1) {
        paired.push(rows[index + offset]);
      }

      for (let offset = pairs; offset < additions; offset += 1) {
        paired.push(rows[index + run + offset]);
      }

      index += run + additions;
      continue;
    }

    paired.push(current);
    index += 1;
  }

  return paired;
}

export interface DiffStats {
  added: number;
  removed: number;
  changed: number;
  unchanged: number;
}

export function diffStats(rows: readonly DiffRow[]): DiffStats {
  return {
    added: rows.filter((row) => row.op === 'added').length,
    removed: rows.filter((row) => row.op === 'removed').length,
    changed: rows.filter((row) => row.op === 'changed').length,
    unchanged: rows.filter((row) => row.op === 'same').length,
  };
}

/** Collapse long runs of identical lines so the page shows the differences. */
export function collapseUnchanged(
  rows: readonly DiffRow[],
  context = 2,
): Array<DiffRow | { op: 'collapsed'; count: number }> {
  const output: Array<DiffRow | { op: 'collapsed'; count: number }> = [];
  let index = 0;

  while (index < rows.length) {
    if (rows[index].op !== 'same') {
      output.push(rows[index]);
      index += 1;
      continue;
    }

    let run = 0;
    while (rows[index + run]?.op === 'same') run += 1;

    if (run <= context * 2 + 2) {
      for (let offset = 0; offset < run; offset += 1) {
        output.push(rows[index + offset]);
      }
    } else {
      for (let offset = 0; offset < context; offset += 1) {
        output.push(rows[index + offset]);
      }

      output.push({ op: 'collapsed', count: run - context * 2 });

      for (let offset = run - context; offset < run; offset += 1) {
        output.push(rows[index + offset]);
      }
    }

    index += run;
  }

  return output;
}

// ---------------------------------------------------------------------------
// Section-level comparison
// ---------------------------------------------------------------------------

export interface SectionDiff {
  sectionKey: string;
  title: string;
  status: 'added' | 'removed' | 'modified' | 'unchanged';
  rows: DiffRow[];
  stats: DiffStats;
}

export function diffSections(
  before: readonly ArtifactSectionRecord[],
  after: readonly ArtifactSectionRecord[],
): SectionDiff[] {
  const beforeByKey = new Map(before.map((s) => [s.sectionKey, s]));
  const afterByKey = new Map(after.map((s) => [s.sectionKey, s]));

  const keys: string[] = [];
  for (const section of after) keys.push(section.sectionKey);
  for (const section of before) {
    if (!afterByKey.has(section.sectionKey)) keys.push(section.sectionKey);
  }

  return keys.map((key) => {
    const left = beforeByKey.get(key);
    const right = afterByKey.get(key);

    const rows = diffLines(left?.markdown ?? '', right?.markdown ?? '');
    const stats = diffStats(rows);

    const status: SectionDiff['status'] = !left
      ? 'added'
      : !right
        ? 'removed'
        : stats.added + stats.removed + stats.changed === 0
          ? 'unchanged'
          : 'modified';

    return {
      sectionKey: key,
      title: right?.title ?? left?.title ?? key,
      status,
      rows,
      stats,
    };
  });
}

/**
 * The one-paragraph changelog stored on the new version. Deterministic: it
 * describes what actually changed, it does not editorialize.
 */
export function buildChangelog(input: {
  fromVersion: ArtifactVersionRecord | null;
  sectionDiffs: readonly SectionDiff[];
  note?: string | null;
}): string {
  const { fromVersion, sectionDiffs, note } = input;

  if (!fromVersion) {
    return [
      'First version.',
      note?.trim() ? note.trim() : null,
    ]
      .filter(Boolean)
      .join(' ');
  }

  const added = sectionDiffs.filter((d) => d.status === 'added');
  const removed = sectionDiffs.filter((d) => d.status === 'removed');
  const modified = sectionDiffs.filter((d) => d.status === 'modified');

  const parts: string[] = [`Based on version ${fromVersion.version}.`];

  if (added.length > 0) {
    parts.push(`Added: ${added.map((d) => d.title).join(', ')}.`);
  }
  if (modified.length > 0) {
    parts.push(`Rewritten: ${modified.map((d) => d.title).join(', ')}.`);
  }
  if (removed.length > 0) {
    parts.push(`Removed: ${removed.map((d) => d.title).join(', ')}.`);
  }
  if (added.length + modified.length + removed.length === 0) {
    parts.push('No section text changed.');
  }
  if (note?.trim()) {
    parts.push(note.trim());
  }

  return parts.join(' ');
}
