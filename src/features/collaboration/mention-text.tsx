import { Fragment } from 'react';

import type { OrgPerson } from './comment-model';

/**
 * Renders a comment body with `@handle` tokens highlighted when they match a
 * member of this organization. Unmatched tokens are left as plain text — we do
 * not want a typo to look like a real person was notified.
 */
export function MentionText({
  body,
  people,
}: {
  body: string;
  people: readonly OrgPerson[];
}) {
  const pattern = /@([a-z0-9][a-z0-9-]*)/gi;
  const nodes: React.ReactNode[] = [];

  let cursor = 0;
  let index = 0;

  for (const match of body.matchAll(pattern)) {
    const start = match.index ?? 0;
    const handle = match[1].toLowerCase();
    const person = people.find((candidate) => candidate.handle === handle);

    if (start > cursor) {
      nodes.push(
        <Fragment key={`t-${index}`}>{body.slice(cursor, start)}</Fragment>,
      );
    }

    if (person) {
      nodes.push(
        <span
          key={`m-${index}`}
          className="rounded-xs bg-info-soft px-1 font-medium text-info-ink"
        >
          @{person.displayName}
        </span>,
      );
    } else {
      nodes.push(<Fragment key={`m-${index}`}>{match[0]}</Fragment>);
    }

    cursor = start + match[0].length;
    index += 1;
  }

  if (cursor < body.length) {
    nodes.push(<Fragment key="tail">{body.slice(cursor)}</Fragment>);
  }

  return (
    <p className="text-sm leading-relaxed whitespace-pre-wrap text-ink">
      {nodes}
    </p>
  );
}
