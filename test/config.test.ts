import type { Linter } from 'eslint';
import { builtinRules } from 'eslint/use-at-your-own-risk';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { config } from '../dist/index.js';
import { describeMessages, FIXTURES, lint, linterFor, type ConfigType } from './helpers.ts';

describe('config()', () => {
  for (const type of ['typescript', 'react', 'nextjs'] satisfies ConfigType[]) {
    it(`returns a non-empty flat config array for "${type}"`, () => {
      const result = config(type);

      assert.ok(Array.isArray(result), 'expected an array');
      assert.ok(result.length > 0, 'expected at least one config object');
    });
  }

  it('throws on an unknown type', () => {
    assert.throws(() => config('svelte' as ConfigType), /Unknown config type: svelte/);
  });
});

/**
 * The one place a rule id is asserted on purpose.
 *
 * Everywhere else the suite matches on messages, so that swapping the plugin behind a check does not
 * break the tests. This rule is ours, and its id is public API: consumers name it in `eslint-disable`
 * comments and when re-configuring it. Renaming the namespace is therefore a breaking change, and this
 * pins which namespace is shipped.
 */
describe('custom rule namespace', () => {
  for (const type of ['react', 'nextjs'] satisfies ConfigType[]) {
    it(`reports the forbidden-prop rule as "@smartive-eslint/..." in "${type}"`, async () => {
      const messages = await lint(type, 'forbidden-component-props.tsx');

      const ruleIds = [
        ...new Set(
          messages.filter((message) => message.message.includes('forbidden on components')).map((message) => message.ruleId),
        ),
      ];

      assert.deepEqual(
        ruleIds,
        ['@smartive-eslint/forbid-component-props'],
        `expected the rule to report under the "@smartive-eslint" namespace, got:\n${describeMessages(messages)}`,
      );
    });
  }
});

/**
 * The accessibility rules' prefix is public API for the same reason: consumers name it in `eslint-disable`
 * comments. It changed from `jsx-a11y` to `jsx-a11y-x` in v10; this pins it.
 */
describe('accessibility rule namespace', () => {
  for (const type of ['react', 'nextjs'] satisfies ConfigType[]) {
    it(`reports accessibility rules as "jsx-a11y-x/..." in "${type}"`, async () => {
      const messages = await lint(type, 'a11y.tsx');

      const ruleIds = [
        ...new Set(
          messages
            .filter((message) => message.line === 5 && message.message.includes('alt'))
            .map((message) => message.ruleId),
        ),
      ];

      assert.deepEqual(
        ruleIds,
        ['jsx-a11y-x/alt-text'],
        `expected the "jsx-a11y-x" prefix, got:\n${describeMessages(messages)}`,
      );
    });
  }
});

/**
 * ESLint and the plugins mark rules they are about to drop as `meta.deprecated`. A deprecated rule keeps
 * working until its removal, and then the rule set fails to load with `Definition for rule … was not
 * found` — so none may be switched on. Rules that are switched off, such as the formatting rules
 * `eslint-config-prettier` turns off, do no harm and are left alone.
 */
describe('deprecated rules', () => {
  for (const type of ['typescript', 'react', 'nextjs'] satisfies ConfigType[]) {
    for (const file of ['clean.ts', 'clean-component.tsx', 'clean.mjs', 'jsx-in-js.js']) {
      it(`switches on no deprecated rule for ${file} in "${type}"`, async () => {
        const resolved = (await linterFor(type).calculateConfigForFile(join(FIXTURES, file))) as Linter.Config | undefined;

        const deprecated = Object.entries(resolved?.rules ?? {})
          .filter(([, entry]) => {
            const severity = Array.isArray(entry) ? entry[0] : entry;

            return severity !== 0 && severity !== 'off';
          })
          .map(([id]) => id)
          .filter((id) => {
            const slash = id.lastIndexOf('/');
            const rule =
              slash === -1 ? builtinRules.get(id) : resolved?.plugins?.[id.slice(0, slash)]?.rules?.[id.slice(slash + 1)];

            return Boolean(rule?.meta?.deprecated);
          });

        assert.deepEqual(deprecated, [], `expected no deprecated rule to be switched on, got: ${deprecated.join(', ')}`);
      });
    }
  }
});
