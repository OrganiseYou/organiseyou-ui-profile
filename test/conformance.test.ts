// @vitest-environment node
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const folder = join(process.cwd(), 'test', 'interactions');
const source = JSON.parse(readFileSync(join(folder, 'source.json'), 'utf8')) as {
  set: number;
  source: string;
  files: Record<string, string>;
};

describe('the copy of the conformance set', () => {
  it('is set 11, the one with the profile calls', () => {
    expect(source.set).toBe(11);
    expect(source.source).toContain('SDK 1.4.3');
  });

  it('holds exactly the files that source.json lists, each with its SHA-256', () => {
    const files = readdirSync(folder)
      .filter((name) => name.endsWith('.json') && name !== 'source.json')
      .sort();
    expect(files).toEqual(Object.keys(source.files).sort());
    for (const name of files) {
      const sha = createHash('sha256')
        .update(readFileSync(join(folder, name)))
        .digest('hex');
      expect(sha, name).toBe(source.files[name]);
    }
  });

  it('has the profile interactions the package is written against', () => {
    const names = Object.keys(source.files);
    for (const name of [
      'me-profile.json',
      'me-email-pending.json',
      'profile-update-ok.json',
      'profile-update-invalid.json',
      'profile-password-ok.json',
      'profile-password-wrong.json',
      'profile-email-ok.json',
      'profile-email-invalid.json',
      'profile-email-cancel-ok.json',
      'profile-no-password.json',
      'profile-machine-refused.json',
    ]) {
      expect(names, name).toContain(name);
    }
  });
});
