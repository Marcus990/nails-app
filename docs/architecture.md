# Architecture

Coat by Coat turns a nail design into painting steps, colours and life-size outlines.
Everything runs on the phone, except that an AI model can find and redraw the nails of a photo. That goes through one
small server route, because the model's key must not be in the app.

## Modules

| Folder                | Responsibility                                                         | Public API (`index.ts`)                                                                                                                                                                                                                |
| --------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain`          | Shared types and validation. No framework imports.                     | `types`, `labels`, `fingers`, `setProgress`, `stepText`, `validateGuide`, `guards`                                                                                                                                                     |
| `src/theme`           | Colours, spacing and type                                              | `useTheme`, tokens                                                                                                                                                                                                                     |
| `src/components`      | Shared UI: `Screen`, `ListScreen`, `Notice`, `ChipGroup`, `Button`…    | components                                                                                                                                                                                                                             |
| `src/nail-art`        | Pure geometry (`geometry/`) that returns SVG path data, and Skia views | `NailView`, `NailSet`, `NailCanvas`, `NailSetScene`, `fitNailSet`, `nailAspect`, `nailOutlinePath`, `markPath`                                                                                                                         |
| `src/photo-analysis`  | Pure pixel analysis (`core/`), and loading pixels from a photo         | `preparePhoto`, `loadPixels`, `analyzeNailsInParts`, `parseFoundNails`, `parseNailDrawing`, `analyzeDrawing`, `buildPhotoGuide`                                                                                                        |
| `src/drawing-service` | What the app and the route say to each other; `server/` asks the model | `POLISHES_PATH`, `DRAWING_PATH`, `CHECKING_PATH`, `FINDING_PATH`, `artistNamed`, request guards; for routes only: `handlePolishesRequest`, `handleDrawingRequest`, `handleCheckingRequest`, `handleFindingRequest`, `configuredArtist` |
| `src/catalogue`       | Built-in guides                                                        | `guides`, `getGuide`, `filterGuides`, `themes`                                                                                                                                                                                         |
| `src/library`         | Saved sets and settings, stored on the phone                           | `LibraryProvider`, `useLibrary`, `useSettings`, `DEFAULT_SETTINGS`                                                                                                                                                                     |
| `src/measure`         | Millimetres to screen points                                           | `pointsPerMm`, `useDeviceScreen`, `calibrationStatus`, `calibrateFromCard`, `nailSizePresets`, `nailSizeInPoints`                                                                                                                      |
| `src/features/*`      | One folder per user flow; composes the modules above                   | screens                                                                                                                                                                                                                                |
| `src/app`             | Routes only. Each file renders a feature screen.                       | –                                                                                                                                                                                                                                      |

## Rules

- Features import a module through its `index.ts`, never its internals.
- Features do not import each other. They navigate by route.
- `domain`, `nail-art/geometry` and `photo-analysis/core` stay free of React and native imports,
  which lint enforces, so they can be tested quickly and moved to a server later.
- Nail coordinates are defined once, at the top of `src/domain/types.ts`.
- A `NailDrawing` is a design redrawn from a photo by an AI model, whichever one. Its answer goes through
  `parseNailDrawing`, and the outlines it places on a new photo through `parseFoundNails`. The app must keep working
  without either: the user can always place the outlines, and the phone can read the colours. Screens get both from
  a `PhotoArtist`, which also says in plain words what happens to the photo. Change those words with the provider
  behind it.
- `EXPO_PUBLIC_AI_DRAWING` names the company that finds and redraws nails: `gemini`, `claude`, or `claude-code` for a
  developer's own tests. The app and the
  server read the same setting, so the words on the photo screen always match where the pictures go. Without it
  photos never leave the phone.
- `src/drawing-service/server` and `src/app/api` run on the server and may read secrets from `.env.local`. Lint
  keeps the rest of the app from importing them. During development `npm start` serves the route, to every device
  on the same network. Before it goes on the internet it needs a limit per user.
- On the server, an `Artist` is a company's model and knows nothing about nails. What to ask it lives in `drawNails`,
  `checkDrawing` and `findNails`, so each question works with every company. To add a company, add its name to `ArtistName`; the
  compiler then asks for its `Artist` and its privacy words. Models differ in how they give positions best, so each
  has its own `Positions`.
- The phone asks for every nail in a request of its own, all at the same time, and shows each one as it is finished.
  First it asks which polishes the whole set uses: without that, nails drawn apart got different shades of one polish.
  An easier version is drawn in one request, as what to leave out has to fit the whole set.
- Every model sometimes draws something that looks wrong, and rules about shapes cannot tell. So the phone paints each
  drawing, and the same model compares it with the photo and redraws the nails that are off before anyone sees them.
  If that check fails, the first drawing stands.
- An easier version of a design is a drawing of its own (`DrawingLevel`), asked for only when someone wants it. Leaving
  shapes out of the full drawing was tried first: it left gaps and saved little time.
- The shared picture (`features/set/share`) is always drawn in the light colours and with the fonts of the app, which
  Skia loads itself, so it looks the same on every phone and can be checked in tests.
- Step text refers to colours by swatch id in braces, such as "Add the {cherry} tips". Pass it through `stepText`
  before showing or speaking it, so it follows a colour that was changed.
- Saved data has a version. To change its shape, raise the version in its `src/library` document and add
  a migration from the previous one. Data that cannot be read is copied to a backup key, never dropped.
