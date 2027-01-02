// Run by the release workflow before anything is published: `node scripts/check-release.mjs v0.1.0`.
// The tag and package.json must name the same version, CHANGELOG.md must have a heading for it, and a version that is
// on npm already can never be published again.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

/**
 * @param {{ tag: string, version: string, changelog: string, published: boolean, dependencies?: Record<string, Record<string, string> | undefined> }} input
 * @returns {string[]} what is wrong, in words; empty when the release may go on
 */
export function checkRelease({ tag, version, changelog, published, dependencies = {} }) {
  /** @type {string[]} */
  const problems = [];
  // A package of this family must be installed from npm, never from a file or a path: a release that names a local
  // file breaks a customer's install
  for (const [section, entries] of Object.entries(dependencies)) {
    for (const [name, spec] of Object.entries(entries ?? {})) {
      if (/^(file:|link:|\.{1,2}\/|\/)/.test(spec) || spec.includes('dev-packages')) {
        problems.push(`${section} installs ${name} from ${spec}: name the version that is on npm.`);
      }
    }
  }
  if (tag !== `v${version}`) problems.push(`The tag is ${tag} but package.json says ${version}.`);
  if (published)
    problems.push(`Version ${version} is already on npm. Choose a new version number.`);
  const heading = new RegExp(`^## ${version.replace(/[.+*?^${}()|[\]\\]/g, '\\$&')} - `, 'm');
  if (!heading.test(changelog)) problems.push(`CHANGELOG.md has no heading for ${version}.`);
  return problems;
}

/** `npm view` prints the version when it exists, and nothing (exit 1) when it does not. */
function isPublished(/** @type {string} */ name, /** @type {string} */ version) {
  const view = spawnSync('npm', ['view', `${name}@${version}`, 'version'], { encoding: 'utf8' });
  return view.status === 0 && view.stdout.trim() !== '';
}

function main() {
  const tag = process.argv[2];
  if (tag === undefined || tag === '') {
    console.error('Usage: node scripts/check-release.mjs <tag>');
    process.exit(2);
  }
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
  /** @type {{ name: string, version: string, dependencies?: Record<string, string>, devDependencies?: Record<string, string>, peerDependencies?: Record<string, string>, optionalDependencies?: Record<string, string> }} */
  const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  const changelog = readFileSync(resolve(root, 'CHANGELOG.md'), 'utf8');

  // `--published true|false` stands in for the look-up, so that a test does not reach the registry. The workflow
  // never passes it.
  const given = process.argv.indexOf('--published');
  const published =
    given === -1
      ? isPublished(manifest.name, manifest.version)
      : process.argv[given + 1] === 'true';

  const problems = checkRelease({
    tag,
    version: manifest.version,
    changelog,
    published,
    dependencies: {
      dependencies: manifest.dependencies,
      devDependencies: manifest.devDependencies,
      peerDependencies: manifest.peerDependencies,
      optionalDependencies: manifest.optionalDependencies,
    },
  });
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) process.exit(1);
  console.log(`${manifest.name}@${manifest.version} may be published from ${tag}.`);
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main();
