# Coat by Coat

Turn a nail design into painting steps, colours and life-size outlines. Built with React Native and Expo.

## Run it

```bash
npm install
npm start
```

Press `i` for the iOS simulator, or scan the code with Expo Go on your phone.

### Let an AI find and redraw the nails

Without this, the phone reads photos by itself. To try AI drawings, copy `.env.example` to `.env.local`, which git
ignores, and choose who draws:

- **Gemini:** set `EXPO_PUBLIC_AI_DRAWING=gemini` and put a key from
  [Google AI Studio](https://aistudio.google.com/apikey) in `GEMINI_API_KEY`. On the free plan Google may use the
  photos to improve its products and people may look at them.
- **Claude:** set `EXPO_PUBLIC_AI_DRAWING=claude`. Then run `ant auth login` or set `ANTHROPIC_API_KEY`
  ([ant CLI](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart)).

Run `npm start` again and reload the app. Every photo you choose is then sent to that company, which finds the nails and
redraws them, so only use photos that you are happy to share.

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
