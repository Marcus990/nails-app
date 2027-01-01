# Architecture

Coat by Coat turns a nail design into painting steps, colours and life-size outlines.
Everything runs on the phone, except that an AI model can redraw the nails of a photo. That goes through one
small server route, because the model's key must not be in the app.

## Modules

| Folder                | Responsibility                                                         | Public API (`index.ts`)                                                                                           |
| --------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/domain`          | Shared types and validation. No framework imports.                     | `types`, `labels`, `fingers`, `setProgress`, `stepText`, `validateGuide`, `guards`                                |
| `src/theme`           | Colours, spacing and type                                              | `useTheme`, tokens                                                                                                |
| `src/components`      | Shared UI: `Screen`, `ListScreen`, `Notice`, `ChipGroup`, `Button`…    | components                                                                                                        |
| `src/nail-art`        | Pure geometry (`geometry/`) that returns SVG path data, and Skia views | `NailView`, `NailSet`, `NailCanvas`, `NailSetScene`, `fitNailSet`, `nailAspect`, `nailOutlinePath`, `markPath`    |
| `src/photo-analysis`  | Pure pixel analysis (`core/`), and loading pixels from a photo         | `preparePhoto`, `loadPixels`, `analyzeNailsInParts`, `parseNailDrawing`, `analyzeDrawing`, `buildPhotoGuide`      |
| `src/drawing-service` | What the app and the route say to each other; `server/` asks the model | `DRAWING_PATH`, `isDrawingRequest`; for routes only: `handleDrawingRequest`, `createGeminiArtist`                 |
| `src/catalogue`       | Built-in guides                                                        | `guides`, `getGuide`, `filterGuides`, `themes`                                                                    |
| `src/library`         | Saved sets and settings, stored on the phone                           | `LibraryProvider`, `useLibrary`, `useSettings`, `DEFAULT_SETTINGS`                                                |
| `src/measure`         | Millimetres to screen points                                           | `pointsPerMm`, `useDeviceScreen`, `calibrationStatus`, `calibrateFromCard`, `nailSizePresets`, `nailSizeInPoints` |
| `src/features/*`      | One folder per user flow; composes the modules above                   | screens                                                                                                           |
| `src/app`             | Routes only. Each file renders a feature screen.                       | –                                                                                                                 |

## Rules

- Features import a module through its `index.ts`, never its internals.
- Features do not import each other. They navigate by route.
- `domain`, `nail-art/geometry` and `photo-analysis/core` stay free of React and native imports,
  which lint enforces, so they can be tested quickly and moved to a server later.
- Nail coordinates are defined once, at the top of `src/domain/types.ts`.
- A `NailDrawing` is a design redrawn from a photo by an AI model, whichever one. Its answer goes through
  `parseNailDrawing`, and the app must keep working without one. Screens get it from a `PhotoArtist`, which also
  says in plain words what happens to the photo. Change those words with the provider behind it.
- `EXPO_PUBLIC_AI_DRAWING=1` turns on `serverArtist`. It sends the marked nails, cut out of the photo, to the
  drawing service. Without it photos never leave the phone.
- `src/drawing-service/server` and `src/app/api` run on the server and may read secrets from `.env.local`. Lint
  keeps the rest of the app from importing them. During development `npm start` serves the route, to every device
  on the same network. Before it goes on the internet it needs a limit per user.
- To try another model, write another `DrawNails` function beside `createGeminiArtist`.
- The shared picture (`features/set/share`) is always drawn with the fonts in `assets/fonts`, so it looks the
  same on every phone and can be checked in tests.
- Step text refers to colours by swatch id in braces, such as "Add the {cherry} tips". Pass it through `stepText`
  before showing or speaking it, so it follows a colour that was changed.
- Saved data has a version. To change its shape, raise the version in its `src/library` document and add
  a migration from the previous one. Data that cannot be read is copied to a backup key, never dropped.
