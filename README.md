# TWIST

An interactive 3D look at the Woodley Infinity Subtraction Twist, a theory by Dr Michael Woodley.

- **Journey**: ride the answer, then see where it comes from, slice by slice.
- **The Mountain**: the same volumes as sand.
- **The Lab**: any angle, any view, any slice.

## Folders

| Folder | What it is |
|---|---|
| `twist-site/` | The website. Plain HTML, CSS and JavaScript: open `index.html`, no build step. |
| `android/` | Android app. Carries `twist-site/` inside it and works offline. |
| `ios/` | iPhone and iPad app. Carries `twist-site/` inside it and works offline. |

A change in `twist-site/` reaches both apps on their next build.

## Build the apps

Actions tab, **Build the apps**, **Run workflow**. It builds both apps, opens every page on a virtual phone and saves the screenshots and the Android install file (`.apk`).

3D drawing by [three.js](https://threejs.org) (MIT).
