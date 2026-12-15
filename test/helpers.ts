import { ESLint, type Linter } from 'eslint';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, type ConfigType } from '../dist/index.js';

export type { ConfigType };

export const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');

/**
 * `eslint-import-resolver-typescript` finds its `tsconfig.json` relative to `process.cwd()`, not to the
 * `cwd` handed to `ESLint` — so without this the fixtures' `paths` aliases are resolved against this
 * repo's own tsconfig, which has none, and `alias-import.ts` looks unresolvable.
 *
 * Linting a real project always runs with the project root as the working directory; this makes the
 * fixture directory behave like one. Safe as a module-level side effect because `node --test` runs each
 * test file in its own process, and safe before `config()` is ever called because `linterFor` is lazy.
 */
process.chdir(FIXTURES);

const linters = new Map<string, ESLint>();

export const linterFor = (type: ConfigType, fix = false): ESLint => {
  const key = `${type}:${fix}`;
  let linter = linters.get(key);

  if (!linter) {
    linter = new ESLint({ cwd: FIXTURES, overrideConfigFile: true, overrideConfig: config(type), fix });
    linters.set(key, linter);
  }

  return linter;
};

/**
 * Lints a single fixture and returns its messages.
 *
 * Assertions built on this deliberately never look at `ruleId`: the point of these tests is to survive a
 * plugin swap, where the rule reporting a given problem changes its name.
 */
export const lint = async (type: ConfigType, fixture: string): Promise<Linter.LintMessage[]> => {
  const [result] = await linterFor(type).lintFiles([join(FIXTURES, fixture)]);

  return result?.messages ?? [];
};

/**
 * Lints a single fixture with `--fix` and returns the fixed source, split into lines. Nothing is written
 * to disk. If no fix applied, the source comes back unchanged.
 */
export const fixedLines = async (type: ConfigType, fixture: string): Promise<string[]> => {
  const path = join(FIXTURES, fixture);
  const [result] = await linterFor(type, true).lintFiles([path]);

  return (result?.output ?? (await readFile(path, 'utf8'))).split('\n');
};

/** Problems on a given 1-based line, ignoring which rule produced them. */
export const problemsOnLine = (messages: Linter.LintMessage[], line: number): Linter.LintMessage[] =>
  messages.filter((message) => message.line === line);

export const describeMessages = (messages: Linter.LintMessage[]): string =>
  messages
    .map((message) => `  ${message.line}:${message.column} [${message.ruleId ?? 'fatal'}] ${message.message}`)
    .join('\n');

/** Whether the rule set ignores a path, relative to the fixtures. The file need not exist. */
export const isIgnored = (type: ConfigType, path: string): Promise<boolean> =>
  linterFor(type).isPathIgnored(join(FIXTURES, path));
