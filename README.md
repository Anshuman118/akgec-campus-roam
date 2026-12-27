# AKGEC Free Roam

[Play AKGEC Free Roam](https://anshuman118.github.io/akgec-campus-roam/)

Explore a student-built recreation of Ajay Kumar Garg Engineering College in Ghaziabad. Start on the main driveway and follow the students around campus, or select **Faith Centre** to arrive outside the gate. Walk straight along the tiled passage to enter the pavilion. The shops on Sanchi Street have two upper floors with balconies. Upstairs rooms are scenery only.

## Controls

| Action | Controls |
| --- | --- |
| Walk | WASD, arrow keys or on-screen arrows |
| Sprint | Hold Shift while walking |
| Jump | Space or Jump |
| Look around | Drag across the scene |
| Travel | Choose a destination or select the minimap |
| Return to the start | Reset |

Switch between daylight and dusk or open Overview for a bird’s-eye view. WebGL provides the detailed lighting, moving clouds and textures. A simpler Canvas renderer is available when WebGL is unavailable.

## Run and edit

Run `python3 -m http.server 8000` from the repository root and open [localhost:8000](http://localhost:8000/). No build step is needed.

- The main link opens directly in play mode. Use [the editor](https://anshuman118.github.io/akgec-campus-roam/?editor=1) to work on a personal browser-local layout. Saving edits does not change the public game.
- Export a layout from the editor and replace `campus-map-layout.json` to change the published map. Check any imported photos before publishing. [Recover a previous local draft](recover.html) in the same browser used to save it.
- The game logic and fixed Sanchi Street landmarks are in `campus.js`. The interface and active styles are in `index.html`. The legacy grid is available with `?layout=legacy`.
- GitHub Pages can serve the root of the main branch directly.

## Credits

Unofficial student project developed with AI-assisted coding. Campus geometry and dimensions are approximate. The Faith Centre uses student-supplied reference photos, including an embedded image of the moorti. The college does not endorse this project.
