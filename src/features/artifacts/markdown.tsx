/**
 * A small markdown renderer, written here because the dependency set is fixed.
 *
 * It supports exactly what an artifact section needs: headings, paragraphs,
 * bullet and numbered lists, tables, blockquotes, rules, and inline emphasis,
 * code and links. Nothing is ever injected as HTML — every node is a real
 * React element, so a section can never smuggle markup into the page.
 *
 * The one non-standard construct is the provenance marker `[[c1]]`, which
 * renders as the hover affordance carrying the fact ids and the owner's
 * verbatim words behind that claim.
 */

import type { ReactNode } from 'react';

import { cx, ProvenanceQuote, Table, TBody, Td, Th, THead, Tr } from '@/components/ui';

import type { ProvenanceCitation } from './types';

export interface MarkdownOptions {
  provenance?: readonly ProvenanceCitation[];
  /** Hide the provenance affordances (buyer-facing teaser, tight print). */
  showProvenance?: boolean;
  /** Heading level the section's own `#` maps to. Default 3. */
  baseHeadingLevel?: 2 | 3 | 4;
}

// ---------------------------------------------------------------------------
// Inline
// ---------------------------------------------------------------------------

const INLINE = /(\[\[\s*c\d{1,3}\s*\]\]|\*\*[^*]+\*\*|(?<![*\w])\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\))/g;

function renderInline(
  text: string,
  citations: Map<string, ProvenanceCitation>,
  showProvenance: boolean,
  keyPrefix: string,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let index = 0;

  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;

    if (start > cursor) {
      nodes.push(text.slice(cursor, start));
    }

    const token = match[0];
    const key = `${keyPrefix}-i${index++}`;

    if (token.startsWith('[[')) {
      const id = token.replace(/[[\]\s]/g, '').toLowerCase();
      const citation = citations.get(id);

      if (citation && showProvenance) {
        nodes.push(<ProvenanceMarker key={key} citation={citation} />);
      }
    } else if (token.startsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-ink-strong">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded-xs bg-surface-sunken px-1 py-0.5 font-mono text-[0.9em]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const split = token.indexOf('](');
      const label = token.slice(1, split);
      const href = token.slice(split + 2, -1);

      nodes.push(
        <a
          key={key}
          href={href}
          className="text-accent underline underline-offset-2"
          rel="noreferrer noopener"
        >
          {label}
        </a>,
      );
    } else {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }

    cursor = start + token.length;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return nodes;
}

/**
 * The provenance affordance itself. An assumption is deliberately visible
 * without hovering — the reader must not have to go looking for the fact that
 * a sentence is unsupported.
 */
function ProvenanceMarker({ citation }: { citation: ProvenanceCitation }) {
  const sourceLabel =
    citation.quoteSource ??
    (citation.projectionKeys.length > 0
      ? `Calculated from ${citation.projectionKeys.join(', ')}`
      : citation.factKeys.length > 0
        ? `Recorded facts: ${citation.factKeys.join(', ')}`
        : 'Not yet evidenced');

  if (citation.kind === 'assumption') {
    return (
      <ProvenanceQuote
        quote={
          citation.assumptionBasis ??
          'Nothing in the fact store supports this yet.'
        }
        source="Assumption — not established by the interview"
        supports={citation.claim}
      >
        <span className="ml-1 inline-flex items-center rounded-xs border border-caution/50 bg-caution-soft px-1 text-[10px] leading-4 font-medium tracking-wide text-caution uppercase">
          Assumption
        </span>
      </ProvenanceQuote>
    );
  }

  if (!citation.quote) {
    return (
      <ProvenanceQuote
        quote={citation.claim}
        source={sourceLabel}
        sourceDate={citation.quoteDate}
        grade={citation.evidenceGrade ?? undefined}
        supports={
          citation.factKeys.length > 0
            ? citation.factKeys.join(', ')
            : citation.projectionKeys.join(', ')
        }
      />
    );
  }

  return (
    <ProvenanceQuote
      quote={citation.quote}
      source={sourceLabel}
      sourceDate={citation.quoteDate}
      grade={citation.evidenceGrade ?? undefined}
      supports={citation.claim}
    />
  );
}

// ---------------------------------------------------------------------------
// Block
// ---------------------------------------------------------------------------

type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'bullets'; items: string[] }
  | { kind: 'numbers'; items: string[]; start: number }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'rule' }
  | { kind: 'table'; head: string[]; align: Array<'left' | 'right' | 'center'>; rows: string[][] };

const TABLE_ROW = /^\s*\|(.+)\|\s*$/;
const TABLE_DIVIDER = /^\s*\|?[\s:|-]+\|?\s*$/;

function splitRow(line: string): string[] {
  const match = TABLE_ROW.exec(line);
  const body = match ? match[1] : line;

  return body.split('|').map((cell) => cell.trim());
}

export function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (trimmed === '') {
      index += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: 'rule' });
      index += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      blocks.push({
        kind: 'heading',
        level: heading[1].length,
        text: heading[2].trim(),
      });
      index += 1;
      continue;
    }

    // Table: a pipe row followed by a divider row.
    if (
      TABLE_ROW.test(line) &&
      index + 1 < lines.length &&
      TABLE_DIVIDER.test(lines[index + 1]) &&
      lines[index + 1].includes('-')
    ) {
      const head = splitRow(line);
      const align = splitRow(lines[index + 1]).map((cell) => {
        const left = cell.startsWith(':');
        const right = cell.endsWith(':');
        if (left && right) return 'center' as const;
        if (right) return 'right' as const;
        return 'left' as const;
      });

      index += 2;
      const rows: string[][] = [];

      while (index < lines.length && TABLE_ROW.test(lines[index])) {
        rows.push(splitRow(lines[index]));
        index += 1;
      }

      blocks.push({ kind: 'table', head, align, rows });
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];

      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*[-*+]\s+/, '').trim());
        index += 1;
      }

      blocks.push({ kind: 'bullets', items });
      continue;
    }

    const numbered = /^(\d{1,3})[.)]\s+/.exec(trimmed);
    if (numbered) {
      const items: string[] = [];
      const start = Number(numbered[1]);

      while (index < lines.length && /^\s*\d{1,3}[.)]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*\d{1,3}[.)]\s+/, '').trim());
        index += 1;
      }

      blocks.push({ kind: 'numbers', items, start });
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];

      while (index < lines.length && lines[index].trim().startsWith('>')) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/, ''));
        index += 1;
      }

      blocks.push({ kind: 'quote', lines: quoteLines });
      continue;
    }

    const paragraph: string[] = [];

    while (
      index < lines.length &&
      lines[index].trim() !== '' &&
      !/^(#{1,6})\s+/.test(lines[index].trim()) &&
      !/^\s*[-*+]\s+/.test(lines[index]) &&
      !/^\s*\d{1,3}[.)]\s+/.test(lines[index]) &&
      !lines[index].trim().startsWith('>') &&
      !TABLE_ROW.test(lines[index])
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }

    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
    } else {
      // Nothing consumed — a lone pipe row without a divider. Keep it as text.
      blocks.push({ kind: 'paragraph', text: trimmed });
      index += 1;
    }
  }

  return blocks;
}

const HEADING_CLASS: Record<number, string> = {
  2: 'mt-8 text-xl font-semibold tracking-tight text-ink-strong first:mt-0',
  3: 'mt-6 text-base font-semibold text-ink-strong first:mt-0',
  4: 'mt-5 text-sm font-semibold text-ink-strong first:mt-0',
  5: 'mt-4 text-sm font-medium text-ink first:mt-0',
  6: 'mt-4 text-xs font-semibold tracking-wide text-ink-muted uppercase first:mt-0',
};

export interface MarkdownProps extends MarkdownOptions {
  markdown: string;
  className?: string;
}

/**
 * Render one artifact section. Server Component — the provenance affordance is
 * a `<details>` element, so it works without JavaScript and prints open.
 */
export function Markdown({
  markdown,
  provenance = [],
  showProvenance = true,
  baseHeadingLevel = 3,
  className,
}: MarkdownProps) {
  const citations = new Map(
    provenance.map((citation) => [citation.id, citation]),
  );
  const blocks = parseBlocks(markdown);

  const inline = (text: string, key: string) =>
    renderInline(text, citations, showProvenance, key);

  return (
    <div className={cx('text-sm leading-relaxed text-ink', className)}>
      {blocks.map((block, position) => {
        const key = `b${position}`;

        switch (block.kind) {
          case 'rule':
            return <hr key={key} className="my-6 border-t border-line" />;

          case 'heading': {
            const level = Math.min(6, baseHeadingLevel + block.level - 1);
            const Tag = `h${level}` as 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

            return (
              <Tag key={key} className={HEADING_CLASS[level]}>
                {inline(block.text, key)}
              </Tag>
            );
          }

          case 'paragraph':
            return (
              <p key={key} className="mt-3 max-w-prose first:mt-0">
                {inline(block.text, key)}
              </p>
            );

          case 'bullets':
            return (
              <ul
                key={key}
                className="mt-3 max-w-prose list-disc space-y-1.5 pl-5 marker:text-ink-faint"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{inline(item, `${key}-${itemIndex}`)}</li>
                ))}
              </ul>
            );

          case 'numbers':
            return (
              <ol
                key={key}
                start={block.start}
                className="mt-3 max-w-prose list-decimal space-y-1.5 pl-5 marker:text-ink-faint marker:tabular-nums"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{inline(item, `${key}-${itemIndex}`)}</li>
                ))}
              </ol>
            );

          case 'quote':
            return (
              <blockquote
                key={key}
                data-print="block"
                className="mt-4 max-w-prose border-l-2 border-accent/40 bg-surface-sunken px-4 py-3 text-ink italic"
              >
                {block.lines.map((line, lineIndex) => (
                  <p key={lineIndex} className={lineIndex > 0 ? 'mt-2' : undefined}>
                    {inline(line, `${key}-${lineIndex}`)}
                  </p>
                ))}
              </blockquote>
            );

          case 'table':
            return (
              <div key={key} className="scroll-x mt-4 overflow-x-auto">
                <Table>
                  <THead>
                    <Tr>
                      {block.head.map((cell, cellIndex) => (
                        <Th
                          key={cellIndex}
                          align={block.align[cellIndex] ?? 'left'}
                        >
                          {inline(cell, `${key}-h${cellIndex}`)}
                        </Th>
                      ))}
                    </Tr>
                  </THead>
                  <TBody>
                    {block.rows.map((row, rowIndex) => (
                      <Tr key={rowIndex}>
                        {row.map((cell, cellIndex) => (
                          <Td
                            key={cellIndex}
                            align={block.align[cellIndex] ?? 'left'}
                          >
                            {inline(cell, `${key}-${rowIndex}-${cellIndex}`)}
                          </Td>
                        ))}
                      </Tr>
                    ))}
                  </TBody>
                </Table>
              </div>
            );
        }
      })}
    </div>
  );
}

/** Markdown with every construct removed. Used for length and leak checks. */
export function markdownToPlainText(markdown: string): string {
  return markdown
    .replace(/\[\[\s*c\d{1,3}\s*\]\]/gi, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d{1,3}[.)]\s+/gm, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/\*([^*]*)\*/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\|/g, ' ')
    .replace(/^[\s:-]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Rough word count, for "this section is thin" warnings. */
export function wordCount(markdown: string): number {
  const text = markdownToPlainText(markdown);
  if (text === '') return 0;

  return text.split(/\s+/).filter(Boolean).length;
}
