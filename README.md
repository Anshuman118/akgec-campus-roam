# AKGEC Campus Roam

Unofficial student portfolio project: an interactive browser-based 3D campus exploration and layout editor, inspired by reference photographs supplied by the student. The models and campus dimensions are approximations, not a surveyed or official campus map.

**Live demo:** https://anshuman118.github.io/akgec-campus-roam/

## Features
- First-person exploration with WASD, arrow keys, mouse drag, Shift sprint and Space jump.
- Custom WebGL geometry renderer with a Canvas 2D fallback, collision checks and minimap fast travel.
- Four reference-based architectural models, garden and roadway.
- 36 plots in a 6×6 grid, retaining the original A–P positions.
- Editor for positioning and resizing models, adding buildings, trees and roads, and adjusting architecture.
- Import photo façades; local browser persistence; JSON layout export and import.

## Run locally (Mac or any computer with Python 3)
Open Terminal in this extracted directory and run:
```sh
python3 -m http.server 8000
```
Open http://localhost:8000/ in a browser. No npm install, API key or external service is required.

## Manage the public layout
- Open the site and choose **Edit campus**. Arrange the buildings as desired.
- Choose **Save layout** to save your personal copy to your current browser.
- Export the layout JSON in the editor. Rename the exported file to **campus-layout.json** and replace the source file of that name to set the default for new visitors after deploying your changes.
- Users with existing saved layouts keep their own copies until they choose Reset layout; other visitors cannot alter the published default.
- Edit `campus.js` for rendering, movement, layout and architecture; edit `index.html`, `editor.css` and `photo.css` for appearance. The geometry is generated in the browser.

## Publish with GitHub Pages
1. Create a repository in your own GitHub account (a public repository if using GitHub Free).
2. Upload the extracted files, including `index.html`, into the repository root. Do not upload the ZIP itself.
3. In repository Settings > Pages, choose Deploy from a branch and select your main branch and the root folder. The project uses relative paths and needs no build.
4. When GitHub publishes the site, copy the URL shown in Pages settings. Subsequent commits to the selected publishing branch update the deployed version.
5. Add the repository and live demo URLs to your résumé and pin the repo on your profile.

GitHub documentation: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site

## Project scope and attribution
This project was developed with AI-assisted coding and student-provided layout specifications and photo references. It is an exterior visualization, not a photogrammetry scan or a navigation/survey product. The project is unofficial and does not represent or imply endorsement by the college. Original photographs are not included in this source package; only share photo assets you have the right to use. The exported source is standalone static HTML, CSS, JavaScript and JSON.
