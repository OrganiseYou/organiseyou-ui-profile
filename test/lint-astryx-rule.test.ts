// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import realConfig from '../eslint.config.js';
import { astryxImportRules } from '../eslint/astryx-imports.js';

const root = fileURLToPath(new URL('..', import.meta.url));

// The rule alone, with a parser that needs no project, so that the text of a file that does not exist can be linted
const eslint = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: [
    { files: ['**/*.{ts,tsx}'], languageOptions: { parser: tseslint.parser } },
    ...astryxImportRules,
  ],
});

async function problems(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: `${root}${filePath}` });
  return (result?.messages ?? []).map((message) => message.ruleId ?? 'parse error');
}

describe('the lint rule that keeps Astryx out of this repository', () => {
  it.each([
    ["import { Button } from '@astryxdesign/core/Button';", 'no-restricted-imports'],
    ["import type { ButtonProps } from '@astryxdesign/core/Button';", 'no-restricted-imports'],
    ["import '@astryxdesign/theme-neutral/theme.css';", 'no-restricted-imports'],
    ["export { Button } from '@astryxdesign/core/Button';", 'no-restricted-imports'],
    ["export * from '@astryxdesign/core/Button';", 'no-restricted-syntax'],
    ["const load = () => import('@astryxdesign/core/Button');", 'no-restricted-syntax'],
    ["const Button = require('@astryxdesign/core/Button');", 'no-restricted-syntax'],
  ])('refuses %s, in every folder', async (code, rule) => {
    for (const file of [
      'src/hooks/x.ts',
      'src/components/x.tsx',
      'src/index.ts',
      'test/x.test.tsx',
      // There is no folder where Astryx may be imported: that is `organiseyou-ui`
      'src/astryx/Anything.tsx',
      'example/src/x.tsx',
    ]) {
      expect(await problems(code, file), file).toContain(rule);
    }
  });

  it.each([
    ['const html = <div dangerouslySetInnerHTML={{ __html: text }} />;', 'tsx'],
    ['element.innerHTML = text;', 'ts'],
    ['element.outerHTML = text;', 'ts'],
    ["element.insertAdjacentHTML('beforeend', text);", 'ts'],
    ["element['innerHTML'] = text;", 'ts'],
    ['const props = { dangerouslySetInnerHTML: { __html: text } };', 'ts'],
  ])('refuses writing HTML into the page: %s', async (code, extension) => {
    for (const file of ['src/hooks/x', 'src/components/X', 'src/index', 'test/x.test']) {
      expect(await problems(code, `${file}.${extension}`), file).toContain('no-restricted-syntax');
    }
  });

  it('does not touch other imports', async () => {
    expect(await problems("import { useState } from 'react';", 'src/hooks/x.ts')).toEqual([]);
    expect(await problems("import '@organiseyou/sdk';", 'src/hooks/x.ts')).toEqual([]);
    expect(
      await problems("import { Card } from '@organiseyou/ui';", 'src/components/x.tsx'),
    ).toEqual([]);
  });

  it("is part of the repository's own ESLint configuration", () => {
    const configs = realConfig as unknown[];
    for (const rule of astryxImportRules) expect(configs).toContain(rule);
  });
});
