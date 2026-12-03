# Site Search

A Windows desktop app for searching the source code of every client website at once. Find out which sites still show an old phone number, address or sentence from the terms, and jump straight to the line.

## Features

- **Search every site at once.** Register each site's folder, then search all of them together, or filter to one site.
- **Phone numbers match in any format.** Searching `5551234567` also finds `(555) 123-4567`, `555.123.4567` and `555-123-4567`.
- **Text wrapped across lines still matches.** A sentence split over several lines in JSX or Markdown is found as one result.
- **See which page a match is on.** Results in Next.js `app/` and `pages/` folders show the page's route, like `/contact`. Anything else is labeled as a shared file.
- **Open in VS Code.** Double-click a result to open the file at that exact line.

The app searches `.html`, `.js`, `.jsx`, `.ts`, `.tsx`, `.json`, `.md`, `.mdx` and `.mjs` files. It skips `node_modules`, build output and `.git`. It only reads files and never changes them. Removing a site from the list doesn't touch its folder.

## Install

1. Open this repository's **Releases** page and download `Site Search Setup <version>.exe`.
2. Run it. The app installs and adds shortcuts to your desktop and Start menu.

The installer isn't code-signed yet, so Windows warns about it:

- **"Windows protected your PC" (SmartScreen):** click **More info → Run anyway**.
- **Blocked by Smart App Control:** Windows doesn't allow unsigned apps while Smart App Control is on. You'll need to turn it off in **Windows Security → App & browser control** to install the app. On many Windows versions it can't be turned back on afterwards without resetting Windows.

To update, download and run the newer installer. Your list of sites is kept.

## Usage

1. Click **Add site**, enter the client's name and choose the site's folder.
2. Type at least 2 characters in the search bar.
3. Click a result to preview it, or double-click it to open the file in VS Code.

The `demo-sites` folder has two small example sites you can add to try it out.

## Development

Requires Node.js 24.

```sh
npm install
npm run dev        # run the app with hot reload
npm run typecheck
npm run lint
npm run dist       # build the Windows installer into release/
```

## Releasing

Pushing a version tag builds the installer on GitHub Actions and publishes it as a GitHub release:

```sh
git tag v0.1.0
git push origin v0.1.0
```

Update `version` in `package.json` to match the tag first.
