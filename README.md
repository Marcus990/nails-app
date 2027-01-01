# Coat by Coat

Turn a nail design into painting steps, colours and life-size outlines. Built with React Native and Expo.

## Run it

```bash
npm install
npm start
```

Press `i` for the iOS simulator, or scan the code with Expo Go on your phone.

### Let an AI redraw the nails

Without this, the phone reads photos by itself. To try the more exact AI drawings:

1. Get a key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env.local` and put the key in it. Git ignores that file.
3. Run `npm start` again and reload the app.

The nails marked in a photo are then sent to Google. On the free plan Google may use them to improve its
products and people may look at them, so only use photos that you are happy to share.

## Check your work

```bash
npm run check
```

This runs formatting, lint, types and tests. CI runs the same checks and an iOS bundle on every pull request.

The app icon and launch images in `assets` are drawn by `scripts/app-icon`. Run `npm run icons` after changing it.

## How we work

- Branch from `main` using `feat/`, `fix/`, `chore/` or `docs/`.
- Keep commits small, with [Conventional Commits](https://www.conventionalcommits.org) messages.
- Open a pull request for every change. It merges once CI passes and it has been reviewed.

See [docs/architecture.md](docs/architecture.md) for how the code is organised.
