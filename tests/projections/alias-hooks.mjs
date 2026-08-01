/**
 * A module-resolution hook so `node --test` can run TypeScript test files that
 * import through the `@/*` path alias in tsconfig.json.
 *
 * Node strips types natively; it does not read tsconfig `paths`. This maps
 * `@/x` to `<repo>/src/x`, trying the exact path, then `.ts`, then
 * `/index.ts` — the same order the bundler resolves in.
 *
 * Not part of the app. Nothing here ships.
 */

import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const srcRoot = path.join(repoRoot, 'src');

function firstExistingFile(candidates) {
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function candidatesFor(base) {
  return [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
  ];
}

export async function resolve(specifier, context, nextResolve) {
  // `@/x` → `<repo>/src/x`
  if (specifier.startsWith('@/')) {
    const resolved = firstExistingFile(
      candidatesFor(path.join(srcRoot, specifier.slice(2))),
    );

    if (resolved) return nextResolve(pathToFileURL(resolved).href, context);
  }

  // Extensionless relative imports inside the TypeScript sources.
  if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolved = firstExistingFile(
      candidatesFor(path.resolve(parentDir, specifier)),
    );

    if (resolved) return nextResolve(pathToFileURL(resolved).href, context);
  }

  return nextResolve(specifier, context);
}
