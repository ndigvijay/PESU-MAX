# Contributing to PESU-MAX

Thanks for your interest in improving PESU-MAX! Please read this before you start.

## Who can contribute

You need to be a student at PES University to contribute.

## How to contribute

### 1. Create an issue

Open an issue for any bug fix, feature request or general feedback:

- **Features and general feedback:** use either the [Chrome repo](https://github.com/ndigvijay/PESU-MAX/issues) or the [Firefox repo](https://github.com/ndigvijay/PESU-MAX-firefox/issues).
- **Browser-specific bugs:** use the repo for that browser.
- **Bugs in both browsers:** use either repo, and mention that both are affected.

For bugs, include:

- Your browser and its version
- The PESU-MAX version
- Steps to reproduce the bug
- A screenshot or video, if possible

### 2. Discuss it on Discord

Before writing code, discuss your solution with me on the [PESU Academy Discord server](https://discord.gg/BJuyDHBm52).

For new features, or for removing existing ones, also ask some users on the server whether the change would make things better.

Always discuss new browser permissions, host permissions or npm dependencies before adding them.

### 3. Make your changes

- Create your branch from `dev`.
- Follow [AGENTS.md](AGENTS.md), which covers the architecture, UI and coding conventions. Each repo has its own copy.
- Don't add telemetry, external servers or databases, or send student data or credentials to them. User data stays in the browser.
- Don't change the version number or `change_log.json`. I update these when I release.

### 4. Test your changes

If your change applies to both browsers, clone both the [Chrome repo](https://github.com/ndigvijay/PESU-MAX) and the [Firefox repo](https://github.com/ndigvijay/PESU-MAX-firefox), and test it in each, starting from the `dev` branch. For a browser-specific bug fix, testing in that browser is enough.

The codebases aren't identical, so port your change to the other repo instead of copying whole files, especially `manifest.json` and `webpack.config.cjs`.

Run this in each repo:

```bash
npm i
npm run build
```

Then load the build:

- **Chrome:** open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select `dist/`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select `dist/manifest.json`.

Check UI changes in both light and dark mode.

### 5. Create a pull request

Open your pull request against **`dev`**, not `main`. Features can go in either repo, but a browser-specific bug fix must go in that browser's repo.

In your pull request:

- Keep it to one fix or feature, with no unrelated changes.
- Link the related issue.
- Explain what you changed and why.
- Add an image or video showing the bug fix or feature.
- Confirm that you tested it in both browsers (if applicable for both).

> **Issues and pull requests are public.** Hide names, SRNs, marks, attendance and other personal details in your screenshots and videos.

## Using AI tools

AI-assisted tools are allowed, as long as you understand what you are doing and aren't just vibecoding for the sake of it.

Make sure your tool follows [AGENTS.md](AGENTS.md) for the most part. You are still responsible for reviewing, understanding and testing the code it writes.

## Need help with Git?

If you get stuck on a rebase or merge, reach out to me on [Discord](https://discord.gg/BJuyDHBm52).

## Reviews and decisions

I work full time and this is a hobby open source project, so it may take me a while to reply and verify your changes locally.

I'm open to ideas, criticism and feedback. If something feels unnecessary or isn't a priority right now, my decision is final.
