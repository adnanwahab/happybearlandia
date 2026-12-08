# HappyBearLandia / SimTube

URL: `/tools/simtube/`; simulator details: `/tools/simtube/simulator.html?id=city`.

Hosted as static files under the existing `/tools` file server. No backend, database migration or remote API key. Stylized Canvas 2D prototypes, not calibrated predictive models. Engine exports contain editable, approximated **static 3D snapshots** (GLB and import kits); original live behavior is not exported and the browser cannot launch native editors.

# SimTube — playable simulations and editor export

SimTube is a standalone, local-first web prototype with nine browser simulations and a dedicated simulator detail page. No API key or sign-in is required.

## Start the demo

Open `index.html` in a browser. Click a simulation to open its `simulator.html?id=...` detail page. You can also start on `simulator.html?id=city`, or pick one of these IDs: `city`, `flock`, `space`, `eco`, `traffic`, `life`, `ocean`, `particles`, `voting`.

The UI is plain HTML/CSS/JavaScript and works without CDN access. For a local HTTP server instead of `file://`, run:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080/index.html`.

## Simulator detail page

- Interactive Canvas 2D simulation, playback and timeline scrubbing, pause/reset and screenshot
- Population, speed, interaction and palette controls
- Reproducible URL settings, share, remix, and recommended worlds
- Export current scene as structured JSON and a *3D interpretation* as `.glb`
- **Open in Unity / Unreal Engine / Godot / Blender / Three.js** buttons, each creating an engine-specific import ZIP of the current settings and 3D snapshot

### Import kit behavior

**Unity:** Import ZIP into an existing project. `Assets/SimTube/Editor/SimTubeImporter.cs` adds `Tools → SimTube → Import snapshot`, recreating cubes/spheres with colors using Unity built-in primitives.

**Unreal Engine 5.x:** Enable the Python Editor Script Plugin; extract kit; run `scripts/import_unreal.py` in the editor to create static mesh actors (position and scale converted from meters/Y-up to centimeters/Z-up). Included `.glb` retains vertex colors but may require material setup/import support for best appearance.

**Godot 4:** Minimal native Godot project with `project.godot`, `main.tscn`, imported `.glb`, camera and lighting.

**Blender:** Import the `.glb` via File → Import → glTF 2.0, or optionally use the helper Python script.

**Three.js:** Static 3D viewer requiring CDN Three.js; serve the extracted kit over HTTP with internet access.

### Technical limitations

The original simulations are **procedural art/demonstrations in Canvas 2D**. Their exports are **editable, approximate, static 3D snapshots**, not an exact migration of the browser simulation's algorithms, physics, shaders, interactions, or animation. An installed engine must be opened and used locally; a web page cannot directly launch Unity or Unreal.

The demo has no backend, cloud hosting, uploads or persistent accounts. Shared links use client-side URL settings; liking/saving in the original library only persists until reload.

## Files

- `index.html` — browse simulations
- `simulator.html` — detail page
- `simulator.css` — detail page styles
- `sim-core.js` — shared scenarios and Canvas 2D visualizer
- `simulator.js` — detail player, controls, navigation, links
- `sim-export.js` — snapshot generator, glTF exporter, ZIP builder, import kits