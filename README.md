# Only Reya

A small romantic-creepy visual-novel page for Reya. It is plain HTML, CSS, and JavaScript: no frameworks, no backend, no copyrighted characters or game assets. The pink heart, the eyes, and the poem are original.

It opens cute, glitches, and ends soft. Press **Only Reya** to start. Music begins on that click.

## Controls

- **Click**, **Space**, or **Enter** — advance dialogue (a second press finishes a line, the next one continues)
- **M** — mute or unmute
- **Esc** — a fake “you can’t leave” message (click or Space dismisses it; it does not trap the browser tab)
- The error window’s **OK** button dodges the pointer a few times, then stays still

On a phone the page fills the screen instead of the 16:9 frame, and the custom cursor is hidden.

## Edit the words

Every line on screen is in the `STORY` array at the top of `script.js`. Change the dialogue, the poem, the file names, the ending, or the Esc lines there. Keep each object’s `type` the same (`landing`, `boot`, `dialogue`, `error`, `files`, `poem`, `ending`, `shutdown`, `escape`) so the page still knows what to do with it.

## Music

`assets/music.mp3` is a short original placeholder loop so the page is not silent. Replace that file with any royalty-free track you have rights to, and keep the file name `music.mp3`. A seamless loop sounds best. The page slows and roughens the track in the middle, then lets it play normally at the end.

The mute button is the ♪ in the corner after the story starts.

## Try it on your computer

Browsers block sound on a page opened as a bare file, and GitHub Pages will serve it properly. For a local preview, from this folder run:

```powershell
python -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080).

## Put it on GitHub Pages

You need a free GitHub account. The repository should be **public** (free GitHub Pages for a personal site uses a public repo).

### 1. Create the repository

1. Go to [https://github.com/new](https://github.com/new).
2. Name it `justreya` (or any name you like).
3. Set it to **Public**.
4. Leave “Add a README” unchecked if you are about to upload this folder, which already has one.
5. Click **Create repository**.

### 2. Upload the files

On the new repository page, choose **uploading an existing file**.

Upload these, keeping the same shape (the audio file must stay inside `assets`):

```
index.html
style.css
script.js
README.md
assets/music.mp3
```

Commit the upload. You can also use Git from this folder:

```powershell
git init
git add index.html style.css script.js README.md assets
git commit -m "Add the Only Reya page"
git branch -M main
git remote add origin https://github.com/YOUR_NAME/justreya.git
git push -u origin main
```

Replace `YOUR_NAME` and the repository name with yours.

### 3. Turn on Pages

1. Open the repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Set the branch to **main** and the folder to **/ (root)**.
5. Save.

### 4. Open the site

GitHub shows the URL on that same Pages screen. It looks like:

```
https://YOUR_NAME.github.io/justreya/
```

The first deploy can take a minute. Refresh if you see a 404.

### 5. Change the music or the text later

Edit `script.js` (or replace `assets/music.mp3`) and commit again. Pages republishes the `main` branch on its own. Keep the audio file named `music.mp3`.

## Notes

- The first click can ask the browser to go fullscreen. If that is blocked, the story still plays inside the centered window.
- Esc may also leave fullscreen. That is the browser, not a broken page. The creepy line still appears.
- Do not drop copyrighted music or art into `assets`. The placeholder track is original and meant to be replaced with something you are allowed to use.
