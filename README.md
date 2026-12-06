<div align="center">

<a href="https://bigo47025.github.io/cover-letter-builder/"><img src="docs/hero.png" alt="Cover Letter Builder screenshot" width="100%"></a>

# Cover Letter Builder

**Hook, why me, why them, closing. Four tones, idea starters and a PDF that matches your resume.**

<a href="https://bigo47025.github.io/cover-letter-builder/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-0d9488?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live app →](https://bigo47025.github.io/cover-letter-builder/)

</div>

A free, guided cover letter builder that runs in your browser. Fill in four short boxes (**opening hook, why me, why them, closing**), pick a tone, and download a clean **text PDF** that matches your resume. No sign-up, nothing uploaded.

## Features

| Area | What you get |
| --- | --- |
| **Guided fields** | Opening hook, why me, why them and closing, each with a one-line tip on what to write |
| **4 tones** | Professional, Warm, Confident and Concise. Each tone has its own greeting, sign-off and three **idea starters** per paragraph that fill in the company and role for you. Tone never rewrites what you typed |
| **Checks** | Word count against the 250–400 sweet spot, a warning if the letter never names the company, leftover `[placeholders]`, no numbers, too many sentences starting with “I” |
| **Matches your resume** | Same five templates, fonts and accent colors as [Resume Builder](https://bigo47025.github.io/resume-builder/). If you used it in this browser, your contact details and style are pulled in automatically (read-only) |
| **Live preview + fit check** | Same layout engine as the PDF, with a one-page check |
| **Export** | Real text PDF (US Letter or A4) with embedded fonts, **Copy as plain text** for online application forms, JSON backup and restore |
| **Everywhere** | Phone-friendly Edit / Preview tabs, keyboard accessible, labeled fields |

## Screenshots

Screenshots use the built-in sample letter. **Every name, company and detail in it is invented.**

<p align="center"><img src="docs/screenshots/templates.png" alt="Classic, Modern and Two-column cover letters rendered from real PDF exports" width="100%"></p>

| Tones and idea starters | On a phone |
| :---: | :---: |
| <img src="docs/screenshots/tones-and-ideas.png" width="430" alt="Tone buttons and idea starters for the opening hook"> | <img src="docs/screenshots/phone.png" width="400" alt="Editor and preview on a phone"> |

## How it works

- Shares `doc-engine.js` with Resume Builder: the letter becomes a small layout description in points, rendered to HTML for the preview and to a [pdfmake](https://pdfmake.github.io/) document for the PDF, using the same bundled fonts. The “fits on one page” check builds the real PDF in a background worker, so typing never stutters on phones.
- Idea starters live in `data/starters.json` (four tones × four paragraphs × three ideas). `{company}`, `{role}` and `{to}` are filled from the job details as you type.
- Both apps are served from `bigo47025.github.io`, so they share one browser storage area. This app reads Resume Builder's `resume-builder:v1` key and never writes to it; its own letter lives under `cover-letter-builder:v1`.

## Privacy

No server, no account, no analytics, no third-party requests. Your letter stays in this browser until you clear it with **Start over**.

## Tech

- JavaScript (ES modules)
- pdfmake
- localStorage
- No build step, no framework, no server: static files on GitHub Pages

## Run locally

```sh
git clone https://github.com/Bigo47025/cover-letter-builder.git
cd cover-letter-builder
```

```sh
python3 -m http.server 8080   # then open http://localhost:8080
```

#### Tests

```sh
npm test                                   # unit tests: tones, checks, plain text, read-only resume import, every template
npm i --no-save puppeteer-core
node tests/e2e.cjs http://127.0.0.1:8080/  # 60 end-to-end checks in headless Chrome (needs poppler-utils)
```

The browser test exports every template at Letter and A4 and checks page size, one page, **extractable text** and embedded fonts; then tone switching, idea insertion, checks, copy to clipboard, pulling details from Resume Builder **without changing them**, JSON backup/restore, labels, the phone layout, console errors and outside requests.

## Project structure

```text
cover-letter-builder/
├── assets/
│   ├── css/  # styles
│   │   ├── app.css
│   │   ├── base.css
│   │   ├── fonts.css
│   │   └── letter.css
│   ├── img/  # icons and images
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── icon.svg
│   ├── js/  # app code
│   │   ├── app.js
│   │   ├── doc-engine.js
│   │   ├── letter-model.js
│   │   └── sample.js
│   └── vendor/  (22 files)
├── data/  # data files the app reads
│   └── starters.json
├── docs/
│   ├── screenshots/  # screenshots used in this README
│   │   ├── phone.png
│   │   ├── templates.png
│   │   └── tones-and-ideas.png
│   ├── hero.png  # README hero image
│   └── social-preview.png  # 1280×640 link preview image
├── tests/  # automated tests
│   ├── e2e.cjs
│   └── letter.test.mjs
├── index.html  # the page (GitHub Pages serves it from the repo root)
├── LICENSE  # MIT
└── package.json
```

## Credits and sources

### Credits

- [pdfmake](https://github.com/bpampuch/pdfmake) 0.2 (MIT), vendored in `assets/vendor/`.
- Fonts under the SIL Open Font License 1.1: Inter, Roboto, Lato, Source Serif 4 and PT Serif (`assets/vendor/fonts/OFL-LICENSES.txt`).

## Part of a free career toolkit

All six run in the browser with no sign-up and cross-link in their footers:
[Resume Builder](https://bigo47025.github.io/resume-builder/) · [Cover Letter Builder](https://bigo47025.github.io/cover-letter-builder/) · [Job Application Tracker](https://bigo47025.github.io/job-application-tracker/) · [Job Finder add-on](https://bigo47025.github.io/job-finder-extension/) · [Job Post Decoder](https://bigo47025.github.io/job-post-decoder/) · [Interview Prep Cards](https://bigo47025.github.io/interview-prep-cards/)

## License

Released under the [MIT License](LICENSE).
