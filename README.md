# Study Buddy

Homework and study planner by Misha.

Add homework by subject and due date, tick it off, use the study timer, and ask "Stuck?" for a hint, then one step at a time. It teaches, it does not give away the answer.

Live site: https://lewyorx.github.io/study-buddy/

## Project structure

- `index.html` - page structure
- `css/styles.css` - styles
- `js/app.js` - planner, timer, and Stuck helper logic
- `CHANGELOG.md` - version history, newest version first
- `assets/share-preview.png` - picture shown when the link is posted

## Saving

Homework, ticks, and studied minutes are saved in the browser with `localStorage`, free and with no account. That means the list is saved in that one browser on that one device. A different device will not see the same list, and clearing browser data will erase it.

## Run locally

Open `index.html` in a browser, or serve the folder with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/

## Deploy

GitHub Pages, Deploy from a branch: `main`, root `/`. No build step is needed. Pushing to `main` publishes a new version.
