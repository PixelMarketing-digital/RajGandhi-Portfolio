# Raj Gandhi — Astro portfolio

This one-page site builds to static files. Use Node.js 22.23.4 or newer and npm. Run these commands from the directory containing package.json.

    npm ci
    npm run dev

Open the address printed by Astro, normally http://localhost:4321/. The Work section is at /#work. The content carousel opens directly at /#content-strategy.

## Production

Cloudflare Pages builds main and serves https://rajgandhi-portfolio.pages.dev/ from dist.
The original workers.dev address uses legacy-redirect.js to forward existing links to Pages.
Astro generates responsive images from src/assets/raj-color.webp.

    npm run build
    npm test
    npm run preview

Serve the generated dist directory at the site root. Use npm run build as the hosting build command and dist as the output directory. No server adapter, API key or database is required.

## Editing

- src/pages/index.astro controls section order. The layout, title and metadata live in src/layouts/Portfolio.astro.
- src/components contains the individual sections, navigation, loader and dialog.
- src/data/platforms.json contains the three advertising platforms and their reports. Each reported campaign has a period, four KPI pairs, image path, dimensions and alt text. Reports with example data retain their demo label.
- src/data/brands.js lists the Content Strategy cards and media. A duration marks a video and its matching poster.
- src/data/calendar.json supplies the linked workbook URL, inline calendar snapshot and legacy CSV export.
- public/assets holds the original site media. The Download CV button links to the public PDF at public/assets/Raj-Gandhi-CV.pdf. Replace this file to update the CV. Use the same filenames when replacing files or change the matching references in src.
- The interview video is stored in three parts under media/. Astro assembles them as public/assets/mehta-interview.mp4 on a fresh checkout. To replace the interview, update the parts and remove the generated copy before rebuilding.
- src/styles/global.css holds the theme and responsive rules. src/scripts contains navigation, tabs, the carousel and GSAP motion.

Build again after editing. The dist directory is generated and may be overwritten.
