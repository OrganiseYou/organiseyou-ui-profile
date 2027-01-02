// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { checkRelease } from '../scripts/check-release.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path: string) => readFileSync(`${root}${path}`, 'utf8');
const ci = read('.github/workflows/ci.yml');
const release = read('.github/workflows/release.yml');

/** The text of each job of a workflow, by name. */
function jobs(workflow: string): Record<string, string> {
  const body = workflow.slice(workflow.indexOf('\njobs:') + 6);
  const result: Record<string, string> = {};
  for (const block of body.split(/\n(?= {2}[a-z][a-z0-9-]*:\n)/)) {
    const name = /^\s*([a-z][a-z0-9-]*):\n/.exec(block)?.[1];
    if (name !== undefined) result[name] = block;
  }
  return result;
}

describe('CI', () => {
  it('runs on pull requests that are ready for review, and on nothing else', () => {
    const triggers = ci.slice(ci.indexOf('\non:'), ci.indexOf('\npermissions:'));
    expect(triggers).toContain('pull_request:');
    expect(triggers).toContain('types: [opened, synchronize, reopened, ready_for_review]');
    for (const other of ['push:', 'schedule:', 'workflow_dispatch:', 'pull_request_target:']) {
      expect(triggers, other).not.toContain(other);
    }
  });

  it('skips every job of a draft pull request', () => {
    const all = jobs(ci);
    expect(Object.keys(all).sort()).toEqual([
      'e2e',
      'gitleaks',
      'lint',
      'size',
      'test',
      'typecheck',
    ]);
    for (const [name, text] of Object.entries(all)) {
      expect(text, name).toContain('if: github.event.pull_request.draft == false');
    }
  });

  it('tests on Node 22 and 24', () => {
    expect(jobs(ci)['test']).toContain('node-version: [22, 24]');
  });

  it('checks the size, the build and the browser', () => {
    expect(jobs(ci)['size']).toContain('npm run size');
    expect(jobs(ci)['typecheck']).toContain('npm run test:dist');
    expect(jobs(ci)['e2e']).toContain('npm run e2e');
  });

  it('proves the secret scan with a planted token, built at run time, and scans commits and files', () => {
    const scan = jobs(ci)['gitleaks'] ?? '';
    expect(scan).toContain('Self-test (a planted secret must be found)');
    expect(scan).toContain('/dev/urandom');
    expect(scan).toContain('did not find the planted token');
    expect(scan).toContain('git /repo');
    expect(scan).toContain('dir /repo');
    // The file holds no token of its own
    expect(ci).not.toMatch(/\boy[a-z]_[A-Za-z0-9_-]{43}\b/);
  });
});

describe('the release workflow', () => {
  it('starts on a version tag and nothing else', () => {
    const triggers = release.slice(release.indexOf('\non:'), release.indexOf('\npermissions:'));
    expect(triggers).toContain("- 'v*'");
    for (const other of ['pull_request', 'schedule:', 'workflow_dispatch:', 'branches:']) {
      expect(triggers, other).not.toContain(other);
    }
  });

  it('publishes through trusted publishing: an approval, a proof of identity, and no stored token', () => {
    expect(release).toContain('environment: npm');
    expect(release).toContain('id-token: write');
    expect(release).not.toMatch(/secrets\./);
    expect(release).not.toMatch(/NODE_AUTH_TOKEN|NPM_TOKEN/);
  });

  it('checks the tag against package.json and CHANGELOG.md before anything else', () => {
    const check = release.indexOf('node scripts/check-release.mjs');
    expect(check).toBeGreaterThan(-1);
    expect(check).toBeLessThan(release.indexOf('npm ci'));
    expect(check).toBeLessThan(release.indexOf('npm publish'));
  });

  it('sends a pre-release to the next tag', () => {
    expect(release).toContain('dist_tag=next');
  });
});

describe('checkRelease', () => {
  const ok = {
    tag: 'v0.1.0',
    version: '0.1.0',
    changelog: '## 0.1.0 - 2027-01-10\n',
    published: false,
  };

  it('lets a matching, unpublished, described version go', () => {
    expect(checkRelease(ok)).toEqual([]);
    expect(
      checkRelease({
        ...ok,
        tag: 'v0.1.0-next.0',
        version: '0.1.0-next.0',
        changelog: '## 0.1.0-next.0 - 2027-01-02',
      }),
    ).toEqual([]);
  });

  it('refuses a tag that differs from package.json', () => {
    expect(checkRelease({ ...ok, tag: 'v0.2.0' })).toEqual([
      'The tag is v0.2.0 but package.json says 0.1.0.',
    ]);
    expect(checkRelease({ ...ok, tag: '0.1.0' })).toHaveLength(1);
    expect(checkRelease({ ...ok, tag: 'v0.1.0-next.0' })).toHaveLength(1);
  });

  it('refuses a version that is on npm already', () => {
    expect(checkRelease({ ...ok, published: true })).toEqual([
      'Version 0.1.0 is already on npm. Choose a new version number.',
    ]);
  });

  it('refuses a version that CHANGELOG.md does not describe', () => {
    expect(checkRelease({ ...ok, changelog: '## 0.0.9 - 2027-01-01\n' })).toEqual([
      'CHANGELOG.md has no heading for 0.1.0.',
    ]);
    // A heading of another version that starts the same is not this version's
    expect(checkRelease({ ...ok, changelog: '## 0.1.01 - 2027-01-01\n' })).toHaveLength(1);
    // The dots are dots
    expect(checkRelease({ ...ok, changelog: '## 0x1y0 - 2027-01-01\n' })).toHaveLength(1);
  });

  it('refuses a release that still installs a package of this family from a local file', () => {
    const dependencies = {
      devDependencies: {
        '@organiseyou/ui': 'file:dev-packages/organiseyou-ui-0.1.0-next.0.tgz',
        vite: '8.4.6',
      },
    };
    expect(checkRelease({ ...ok, dependencies })).toEqual([
      'devDependencies installs @organiseyou/ui from file:dev-packages/organiseyou-ui-0.1.0-next.0.tgz: name the version that is on npm.',
    ]);
    expect(
      checkRelease({
        ...ok,
        dependencies: { devDependencies: { '@organiseyou/ui': '0.1.0-next.0' } },
      }),
    ).toEqual([]);
  });

  it('exits with an error for the tag of the wrong version (the script, run as the workflow runs it)', () => {
    const result = spawnSync(
      process.execPath,
      [`${root}scripts/check-release.mjs`, 'v9.9.9', '--published', 'false'],
      {
        encoding: 'utf8',
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('The tag is v9.9.9 but package.json says');
  });
});
