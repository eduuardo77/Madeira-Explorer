/**
 * Replacing modules by name when testing the impure half in Node (tests only).
 *
 * Shared by `fakePhone.ts` and `fakeDatabase.ts`. Uses Node's module hooks, so
 * no app code is written for the tests' sake. ⚠ Call it before anything it
 * fakes is loaded, and load the module under test with `await import(...)`: a
 * static import would be resolved before the hooks exist.
 *
 * A package neither faked nor Node's own stops the test by name rather than
 * being guessed at.
 */

import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const fakes: Record<string, object> = {};
let hooked = false;

/**
 * `more` maps a module's file name without extension, or a package, to its
 * exports. Called again, it adds to the fakes or replaces them. A module that
 * is faked is still reached as itself with a query: `./thing.ts?real`.
 */
export function installFakes(more: Record<string, object>): void {
  Object.assign(fakes, more);
  if (hooked) return;
  hooked = true;
  Object.assign(globalThis, { moduleFakes: fakes });

  registerHooks({
    resolve(specifier, context, next) {
      const name = path.basename(specifier).replace(/\.ts$/, '');
      if (name in fakes) return { url: `fake:${name}`, shortCircuit: true };
      if (specifier.startsWith('node:')) return next(specifier, context);
      if (!specifier.startsWith('.')) {
        // The test runner's own entry comes with no parent; only imports are judged.
        if (context.parentURL === undefined || /^(file:|[A-Za-z]:|\/)/.test(specifier)) return next(specifier, context);
        throw new Error(`installFakes: ${specifier} has no fake (from ${context.parentURL})`);
      }
      // Metro adds a missing extension and Node does not.
      const url = new URL(`${specifier}.ts`, context.parentURL).href;
      return next(existsSync(fileURLToPath(url)) ? url : specifier, context);
    },
    load(url, context, next) {
      // Metro reads JSON as a module; Node wants an import attribute for it.
      if (url.startsWith('file:') && url.endsWith('.json')) {
        const source = `export default ${readFileSync(fileURLToPath(url), 'utf8')};`;
        return { format: 'module', source, shortCircuit: true };
      }
      if (!url.startsWith('fake:')) return next(url, context);
      const name = url.slice('fake:'.length);
      const source = Object.keys(fakes[name])
        .map((key) => `export const ${key} = globalThis.moduleFakes['${name}'].${key};`)
        .join('\n');
      return { format: 'module', source, shortCircuit: true };
    },
  });
}
