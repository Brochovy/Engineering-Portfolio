# Maintaining arnoldhenning.com

## Local setup

Use Node.js 18 or newer with npm, plus Python 3 for the preview server. No package installation is required. Run commands at the repository root.

```sh
node .github/check.mjs
npm start
```

Open [localhost:3000](http://localhost:3000/). The server serves the entire checkout on all interfaces. Keep private material outside the repository and stop the server with Ctrl+C.

| Task | File or command |
| --- | --- |
| Change a case study | [Project records](../src/projects/) |
| Update templates, contact links or homepage text | [Site generator](../src/build.js) |
| Adjust styles or behaviour | [CSS](../assets/site.css) · [JavaScript](../assets/site.js) |
| Regenerate published files after edits | `npm run build` |
| Check the build and internal links without rewriting the checkout | `node .github/check.mjs` |

## Change a project

1. Edit its JSON file under `src/projects/`. Keep the filename for the same project so links from applications continue to work.
2. To add a project, duplicate a record with a new descriptive filename such as `pump-test-rig.json`. Use a unique numeric `order` to rank the work. The first four engineering records, lowest number first, appear on the homepage. The first also supplies the hero. Keep at least one engineering record.
   - To replace a homepage project, give the new record its rank and move the previous record below the top four. Keep the old record, filename and media. It will appear at `/projects/archive/` with a standard card and its original project URL.
   - Set `"kind": "non-engineering"` for work listed only at `/projects/non-engineering/`. Omit `kind` for engineering projects. Both lists use the same small cards. The filenames `archive.json` and `non-engineering.json` are reserved.
   - For a YouTube project, copy [Fallen Heroes](../src/projects/fallen-heroes.json) and update the title, category, order, video ID, cover, short objective, description, skills and credits. Its card opens a page at `/projects/non-engineering/<filename-without-extension>/` with a YouTube player. Skip step 3 for these cards.
3. Replace all content, including the image references, test data, dates, role, limitations and source notes. Use `evidence` keys for the skills the project supports. The available keys are `design`, `analysis`, `build` and `testing`. Each value describes work demonstrated on the page. Use only the applicable keys.
4. Run `npm run build`. This rebuilds every page, including the homepage hero, four selected cards, capability links, project navigation, related work, social metadata, sitemap and 404. Both project lists are built even when empty. The generator removes retired pages listed in `src/generated.json`. Review unused public media separately.
5. Update the [GitHub project gallery](../README.md) when the featured work changes. Use the existing sharing images. Keep the links, figures and individual contributions consistent with the case studies.
6. Run `node .github/check.mjs` and review the preview on desktop and mobile. Check the new project, image zoom, navigation and résumé download.

### Section 10 — What I learned

Add a `lessons` paragraph after `reflection` in the project JSON. Describe what the evidence taught you and how it changed a design decision. The template adds **10 What I learned** after **09 What I would do next** and links to it from the project navigation. Omit `lessons` or leave it blank to hide both the section and its link.

## Images and technical evidence

Keep the source reports, student records, contact details of collaborators, private test logs and unapproved images outside the repository. All files in this repository are public. Verify permission and remove identifying details before preparing media.

With ImageMagick installed, run `bash src/import-media.sh /path/to/public-image.png pump`. Choose a new name for each image. This produces a WebP, a compact variant, a JPEG fallback and a 1200 × 630 sharing image. The script strips metadata. Check drawings for visible sensitive details before export.

- An image record is an array of image name, descriptive alt text and caption. For example, `["pump", "Section through the pump housing", "The shoulder locates the bearing axially."]`. Omit extensions.
- `cover` supplies the card and social thumbnail. An optional `hero` can show a second view. In that case the cover appears again in the contribution section. The line robot uses a custom clip path and leader lines in `src/robot.html` for its specific CAD image. Other featured projects use their own image automatically.
- `systemFigure` shows the assembly. Each `design` entry has a heading, explanation and optional image record. `testFigure` is optional. Only use `readings` for the original ten-trial bottle opener chart, whose axes and units are specific to that experiment.
- The source fields in each case study identify the course reports. Keep personal work separate from team outcomes, and label calculated, measured and proposed values accurately.

## Site maintenance

The shared template and homepage copy live in `src/build.js`. Edit the contact details there and replace `Arnold_Henning_Resume.pdf` with a reviewed one-page version as needed. Homepage credentials, availability and résumé dates require a personal review each term. Keep the custom domain in `CNAME`. Fonts and icons are self-hosted, with notices in `assets/licenses.txt`.

### Publish

Review `git status --short` and the staged diff. Commit the source and generated files together. GitHub Pages serves the root of `main` directly. A push to `main` publishes files as committed. Editing a JSON record alone leaves the published HTML unchanged. Preserve `.nojekyll` and `CNAME`.

After a release, check the Pages build, open a direct project URL, test the email and LinkedIn links and verify the résumé on desktop and mobile. Retain previous commits so the site can be restored.

## Interactive assemblies

Add a self-contained, uncompressed GLB in `assets/models/` with the same basename as the project JSON, then run `npm run build`. The generator adds the hero shortcut and viewer when it finds the file. Remove unused GLBs when retiring a project. Published models are publicly downloadable.

The viewer in `assets/model.js` fits the model automatically. Use the optional `views` entry to set the opening camera direction. Check the starting view, touch controls and fullscreen using `npm start`. Loading the viewer requires HTTP or HTTPS and WebGL 2.

The site serves a prebuilt Three.js bundle. To rebuild only that library, run `npm ci --prefix src/three` and `npm run bundle --prefix src/three`. When upgrading Three.js, update the versioned filename in the bundle script and viewer, refresh the licence and commit the new bundle.
