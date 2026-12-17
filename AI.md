# @wawjs/3d-asset-schema: guide for coding agents

The engine-independent asset data contract (models, materials, textures, sounds) of the IT Kamianets 3D Engine (3D ITKP), as JSON Schema 2020-12.
Unity packages (`3d-unity-assets`) and the Three.js packages (`@wawjs/3d-threejs-assets`) read the same files, so a
library made for one loads in the other. A scene object points at an asset by id (scene schema 1.1.0). The package ships JSON only: no JavaScript, no types.

## What is in the package

| Path                                  | What it is                                                              |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `schema/v1/asset-library.schema.json` | root document: `schemaVersion`, `libraryId`, `units`, `assets`        |
| `schema/v1/asset.schema.json`         | one asset: `kind`, `source`, `material`, `bounds`, `placeholder`        |
| `schema/v1/common.schema.json`        | shared primitives (`Vector3`, `Bounds3D`, `Color`, `AssetId`, `Metadata`) |
| `examples/*.json`                     | valid example library (CI validates each one)                           |
| `README.md`, `AI.md`, `BREAKING.md`   | docs                                                                    |

Import a file by the export path: `@wawjs/3d-asset-schema/v1/<name>.schema.json` (and
`@wawjs/3d-asset-schema/examples/<name>.json`). The `$id` of each schema is its file name
(`asset-library.schema.json`), and `$ref`s use file names too, so add all files of one `v<n>` folder to one Ajv instance
(`ajv/dist/2020.js` plus `ajv-formats`, option `strictRequired: false`: `asset.schema.json` requires `material` inside an if/then branch) and compile the root schema. Never rewrite `$id` or `$ref`. The binary sample files in `examples/files/` (crate.glb, wood.png,
footstep.wav) stay in the repository and are not published.

## Validate

```text
npm install
npm test        compiles every schema (Ajv 2020-12, strict), validates every file in examples/,
                checks that the package version matches the newest schemaVersion
```

## Change a schema

The schema files are the source of truth; the Unity C# models and the Three.js types follow them. Their paths on
GitHub are linked from the Unity side, so never move or rename a file.

- **Additive change** (a new optional field, a new enum value, a new type): edit the file in the current
  `schema/v{n}/`, add the new version to the `schemaVersion` enum of the root schema, update its description, add
  or extend an example, and raise the minor of `schemaVersion` and of the package together (1.0.0 to 1.1.0).
  Every older document must stay valid. Add a changeset with `minor`.
- **Breaking change** (a removed or renamed field, a narrower type): never edit `schema/v{n}/` in place. Copy it to
  `schema/v{n+1}/`, change the copy, start its `schemaVersion` at `{n+1}.0.0`, and release the package as the next
  major (`{n+1}.0.0`). Keep the old folder in the package. Describe the migration in `BREAKING.md`.
- **Rule:** the major and minor of the package version MUST equal the `schemaVersion` of the newest schema
  directory (the last value of the `schemaVersion` enum of the root schema). `npm test` checks it, except while a
  changeset is pending: the release pull request bumps the package, so do not bump `package.json` by hand in a
  feature pull request. The patch is free for documentation and example fixes.
- Releases go through Changesets and a pull request (see `CONTRIBUTING.md`); agents never publish or tag. The
  version in `package.json` is set by hand for the first release only.
- Keep the schema files byte for byte as authored (`.prettierignore` covers `schema/` and `examples/`).
