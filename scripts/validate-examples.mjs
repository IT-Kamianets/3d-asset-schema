// `npm test`: compiles every schema with Ajv 2020-12 (strict) and validates every file under examples/ against
// the root schema of its schemaVersion. Also checks that the package version follows the newest schema.
//
// Generic: the root schema is `rootSchema` of package.json, or named after the package (`@wawjs/3d-scene-schema`
// gives `scene.schema.json`). The schemas are `schema/v<n>/*.schema.json` and the examples are `examples/*.json`. Nothing else is repo-specific.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = file =>
	JSON.parse(readFileSync(path.join(rootDir, file), 'utf8').replace(/^﻿/, ''));
const pkg = readJson('package.json');
const rootFile =
	pkg.rootSchema ?? `${pkg.name.replace(/^@wawjs\/3d-/, '').replace(/-schema$/, '')}.schema.json`;
const errors = [];

const versions = readdirSync(path.join(rootDir, 'schema'))
	.map(name => /^v(\d+)$/.exec(name))
	.filter(Boolean)
	.map(match => Number(match[1]))
	.sort((a, b) => a - b);

if (!versions.length) {
	console.error('No schema/v<n> directory found.');
	process.exit(1);
}

// One Ajv per schema directory: the $ids ("scene.schema.json") repeat between major versions.
const validators = new Map();

for (const major of versions) {
	const dir = `schema/v${major}`;
	const ajv = new Ajv2020({
		strict: true,
		// asset.schema.json requires a property in an if/then branch (`then: { required: ["material"] }`) that is declared
		// in the parent schema, which strictRequired rejects. The schema files are byte for byte as authored.
		strictRequired: false,
		allErrors: true,
	});
	addFormats(ajv);

	for (const file of readdirSync(path.join(rootDir, dir)).filter(f =>
		f.endsWith('.schema.json'),
	)) {
		try {
			ajv.addSchema(readJson(`${dir}/${file}`));
		} catch (error) {
			errors.push(`${dir}/${file}: ${error.message}`);
		}
	}

	try {
		const validate = ajv.getSchema(rootFile);

		if (!validate) throw new Error(`root schema ${rootFile} not found`);

		validators.set(major, validate);
		console.log(`schema/v${major}: all schemas compile (Ajv 2020-12, strict).`);
	} catch (error) {
		errors.push(`${dir}: ${error.message}`);
	}
}

// Package version = newest schema version (major and minor; the patch is free for documentation fixes).
// While a changeset is pending the release pull request has not bumped the version yet, so the check waits for it:
// that pull request runs this test again with the bumped package.json.
const pending = readdirSync(path.join(rootDir, '.changeset')).filter(
	f => f.endsWith('.md') && f !== 'README.md',
);
const newest = versions[versions.length - 1];
const rootSchema = readJson(`schema/v${newest}/${rootFile}`);
const documented = rootSchema.properties?.schemaVersion?.enum?.at(-1);
const minorOf = version => version.split('.').slice(0, 2).join('.');

if (!documented) {
	errors.push(`schema/v${newest}/${rootFile} has no schemaVersion enum.`);
} else if (pending.length) {
	console.log(
		`Version check skipped: ${pending.length} pending changeset(s) will bump ${pkg.version}.`,
	);
} else if (minorOf(pkg.version) !== minorOf(documented)) {
	errors.push(
		`package.json version ${pkg.version} does not match the newest schemaVersion ${documented} (see AI.md).`,
	);
}

for (const file of readdirSync(path.join(rootDir, 'examples')).filter(f => f.endsWith('.json'))) {
	const example = readJson(`examples/${file}`);
	const major = Number(String(example.schemaVersion).split('.')[0]);
	const validate = validators.get(major);

	if (!validate) {
		errors.push(
			`examples/${file}: no schema/v${major} for schemaVersion ${example.schemaVersion}.`,
		);
		continue;
	}

	if (validate(example)) {
		console.log(`examples/${file}: valid (schemaVersion ${example.schemaVersion}).`);
		continue;
	}

	for (const e of validate.errors) {
		errors.push(`examples/${file}: ${e.instancePath || '/'} ${e.message}`);
	}
}

if (errors.length) {
	console.error(`\n${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
	process.exit(1);
}

console.log('\nAll schemas compile and all examples are valid.');
