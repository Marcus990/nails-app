# Coat by Coat

Turn a nail design into painting steps, colours and life-size outlines. Built with React Native and Expo.

## Run it

```bash
npm install
npm start
```

Press `i` for the iOS simulator, or scan the code with Expo Go on your phone.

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
