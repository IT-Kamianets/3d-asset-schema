# 3d-asset-schema: agent guide

`IT-Kamianets/3d-asset-schema` is the JSON Schema repository of the asset data contract (models, materials, textures,
sounds) of the IT Kamianets 3D Engine (3D ITKP), published to npm as `@wawjs/3d-asset-schema`. One package at the repository root, JSON only.

Rule order: `../../AGENTS.md` (workspace), `../../app/AGENTS.md` section 12 (every `@wawjs` package repository),
`../roadmap.md` (3D family), then this file. `AI.md` explains the files and how to change a schema.

## Source of truth

The files under `schema/v{n}/` are the source of truth for asset data: Unity (`3d-unity-assets`) and Three.js
(`@wawjs/3d-threejs-assets`) follow them. Change the schema first, then the consumers. Never move or rename a
schema file (the Unity side links to their GitHub paths) and never rewrite `$id` or `$ref`.

## Versions

The package version is the `schemaVersion` of the newest schema directory (major and minor equal, patch free).
Additive change: minor. Breaking change: a new `schema/v{n+1}/` directory and the next major. `npm test` checks it.

## Commands

```text
npm install                                   once (Node 24)
npm test                                      compile every schema, validate every example
npm run format:check                          prettier (schema/ and examples/ are ignored: never reformat them)
node scripts/release.mjs --dry-run            what the release would publish
npm pack --dry-run                            the files of the tarball
```

## Pull requests and releases (agents open them, the owner merges)

1. `git switch master && git pull`, then `git switch -c <type>/<topic>`. Never commit or push `master`.
2. Change, update the examples, `README.md` and `AI.md`. Run `npm test` and `npm run format:check`.
3. Write `.changeset/<topic>.md` by hand (see `.changeset/README.md`) when shipped files changed.
4. Plain conventional commit, push, `gh pr create --base master` with the template filled in. No AI trailer.
5. Ask Codex to review by commenting `@codex review`. Fix each comment or reply with a one-line reason.
6. Watch CI to the end (`gh pr checks <n> --watch`). The Preview job publishes a pkg.pr.new build.
7. The owner merges. The Release workflow opens "chore(release): publish"; merging it publishes with npm trusted
   publishing (OIDC, provenance, no token), tags `@wawjs/3d-asset-schema@<version>` and creates a GitHub release.
   Agents never merge, publish or tag.

## Rules

- Writing: plain short sentences. Never the em dash, in code, docs, comments, commit messages or pull requests.
- Never commit secrets, `node_modules` or local tool settings.
- GitHub topics: `3d-itkp`, `json-schema`.

## Layout

```text
schema/v<n>/*.schema.json   the schemas (published)
examples/*.json             valid examples (published, validated by npm test)
examples/files/*            binary sample files (glb, png, wav) the example points to; not published
scripts/validate-examples.mjs   npm test (root schema: `rootSchema` in package.json)
scripts/release.mjs         publishes the version npm does not have, tags it (run by release.yml)
```
