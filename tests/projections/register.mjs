/**
 * Preload for the projection tests.
 *
 *   node --import ./tests/projections/register.mjs --test "tests/projections/*.test.ts"
 */

import { register } from 'node:module';

register('./alias-hooks.mjs', import.meta.url);
