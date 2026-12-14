# Sanskruti Sawant · Developer Portfolio

[Open the live portfolio](https://sanskruti-sawant.vercel.app/)

This repository preserves the published **version 15** as a self-contained static website. The homepage, project case studies, JavaScript, styles, images, fonts and résumé are in `dist/`. The editable Next.js project is separate.

## Run locally

With Node.js 22 or newer and Python 3, run these commands from the repository root.

```sh
node scripts/export.mjs
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000/). Serve the site at the domain root so the project pages and assets resolve correctly.

## Deploy

Vercel reads `vercel.json` and publishes `dist/` after verifying its contents against the SHA-256 checksums in `snapshot.json`. A normal build uses the checked-in files and does not depend on the original host.

## Version history

The source revision of the original Sites publication was `cb42fc77851bd76804e21212b1b4f2ada6cc8b49`. The deployed edition includes portrait A4 case studies, wine-red Skills, a RepoAtlas live demo and an email dialog in `dist/contact.js`. Keep the snapshot and its manifest together. Re-exporting the original site will overwrite these updates unless they are first applied to the editable project.
