import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';

// Vercel runs the version `engines.node` allows, and CI tests the one `.nvmrc` names:
// both must be the same major, so CI tests what production runs.
const nvmrc = readFileSync(new URL('../../.nvmrc', import.meta.url), 'utf8').trim();
const ci = readFileSync(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');

describe('the Node.js version', () => {
  it('is one major version in .nvmrc', () => {
    expect(nvmrc).toMatch(/^\d+$/);
  });

  it('is pinned to that major in engines, which Vercel follows', () => {
    expect(pkg.engines.node).toBe(`${nvmrc}.x`);
  });

  it('is the one CI installs', () => {
    expect(ci).toMatch(/^\s+node-version-file: \.nvmrc$/m);
    expect(ci).not.toMatch(/^\s+node-version:/m);
  });

  it('is the one running the tests', () => {
    expect(
      process.versions.node.split('.')[0],
      `Node ${process.versions.node} runs the tests: switch to Node ${nvmrc}, the major .nvmrc names`,
    ).toBe(nvmrc);
  });
});
