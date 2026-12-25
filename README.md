# Arnold Henning · Mechanical Engineering Portfolio

[arnoldhenning.com](https://arnoldhenning.com/) · GitHub Pages serves the root of the main branch. The site is static HTML, CSS and a small progressive enhancement script. The build uses Node 18 or later and has no package dependencies.

## Change a project

1. Edit its JSON file under `src/projects/`. Keep the filename for the same project so links from applications continue to work.
2. To add a project, duplicate a record with a new descriptive filename such as `pump-test-rig.json`. To replace a different project, remove the old record. Use a unique numeric `order` to rank the work. Keep at least one project.
3. Replace all content, including the image references, test data, dates, role, limitations and source notes. Use `evidence` keys for the skills the project supports. The available keys are `design`, `analysis`, `build` and `testing`. Each value describes work demonstrated on the page. Use only the applicable keys.
4. Run `npm run build`. This rebuilds every page, including the homepage hero, four selected cards, capability links, project navigation, related work, social metadata, sitemap and 404. Five or more records also produce a filterable directory at `/projects/`. The generator removes retired pages listed in `src/generated.json`. Review unused public media separately.
5. Run `npm start` with Python 3 installed. Visit http://localhost:3000 and check the new project, download, links, zoom and mobile layout. Commit source and generated changes together and push to main. GitHub Pages publishes that commit. Editing the JSON in GitHub alone does not regenerate the HTML.

## Images and technical evidence

Keep the source reports, student records, contact details of collaborators, private test logs and unapproved images outside the repository. All files in this repository are public. Verify permission and remove identifying details before preparing media.

With ImageMagick installed, run `bash src/import-media.sh /path/to/public-image.png pump`. Choose a new name for each image. This produces a WebP, a compact variant, a JPEG fallback and a 1200 × 630 sharing image. The script strips metadata. Check drawings for visible sensitive details before export.

- An image record is an array of image name, descriptive alt text and caption. For example, `["pump", "Section through the pump housing", "The shoulder locates the bearing axially."]`. Omit extensions.
- `cover` supplies the card and social thumbnail. An optional `hero` can show a second view. In that case the cover appears again in the contribution section. The line robot uses a custom clip path and leader lines in `src/robot.html` for its specific CAD image. Other featured projects use their own image automatically.
- `systemFigure` shows the assembly. Each `design` entry has a heading, explanation and optional image record. `testFigure` is optional. Only use `readings` for the original ten-trial bottle opener chart, whose axes and units are specific to that experiment.
- The source fields in each case study identify the course reports. Keep personal work separate from team outcomes, and label calculated, measured and proposed values accurately.

## Site maintenance

The shared template and homepage copy live in `src/build.js`. Edit the contact details there and replace `Arnold_Henning_Resume.pdf` with a reviewed one-page version as needed. Homepage credentials, availability and résumé dates require a personal review each term. Keep the custom domain in `CNAME`. Fonts and icons are self-hosted, with notices in `assets/licenses.txt`.

After a release, check the Pages build, open a direct project URL, test the email and LinkedIn links and verify the résumé on desktop and mobile. Retain previous commits so the site can be restored.
