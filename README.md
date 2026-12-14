# OpenRubik

OpenRubik is a web-based tool for solving and scrambling twisty puzzles: 2×2, 3×3, 4×4, Pyraminx and Skewb. It also includes Rem-Level, a colour memory game. The application runs entirely in your browser. It needs no server-side processing and no external dependencies.

**Online Version:** [unercloaddatapacked-spec.github.io/OpenRubik](https://unercloaddatapacked-spec.github.io/OpenRubik/)

## Features

- Solver for 2×2, 3×3, 4×4, Pyraminx and Skewb
- Sticker colour editing on a flat net, with undo
- Manual moves and algorithm input
- Validation of the entered state: wrong colour counts, mirrored colour order, duplicated pieces, twisted corners, flipped edges. Piece names in the message are buttons that highlight the piece on the net and turn the 3D model to it
- Solving a cube with one twisted corner: the cube is solved as far as possible, then the page names the corner that stays wrong and the direction to turn it
- Comparison with the previous solution: enter the result you got on a real cube and the page points to the move that was most likely turned the wrong way
- Step-by-step solution player with adjustable speed
- Play section for every puzzle: a 3D model you can rotate with the mouse, move buttons that highlight the layer about to turn, instant scramble
- Shared timer with records per puzzle: best, worst, mean, ao5, ao12, recent times
- Rem-Level memory game: 2 to 10 colours, adjustable speed, mistake limit, answer time limit, statistics that can be copied or downloaded
- Accent colour picker: a 3D cube next to the theme switch, each click turns it to the next face and that face colour becomes the accent
- Editable face colours for the cubes and Pyraminx
- Favicon that changes with the selected puzzle
- Light and dark theme
- Responsive interface for desktop and mobile
- Web Workers for background computation

## Usage

### Solver

1. Pick a puzzle in the top menu.
2. Colour the stickers on the net, or enter an algorithm in the input field.
3. Use the move buttons to turn the model.
4. Click **Solve**.
5. Step through the solution with the player controls. **Back** returns to editing.

Cube moves: `U`, `D`, `L`, `R`, `F`, `B`, with `'` and `2` (for example `R'`, `R2`). On 4×4 wide moves are written `Rw`, `Uw` and so on. Pyraminx uses `U`, `L`, `R`, `B` for a tip with its middle layer and `u`, `l`, `r`, `b` for a tip only. Skewb uses `U`, `R`, `L`, `B`, each turning around the named corner.

The solver expects the cube held with white on top, green in front and red on the right.

### Play

1. Click **Scramble** to mix the puzzle, or turn layers with the move buttons.
2. Drag the model to rotate it.
3. Click **To solver** to send the current state to the Solver section.

### Timer

Click the timer or press Space to start and stop. Records are stored in the browser separately for every puzzle.

### Rem-Level

Press the logo in the centre to start. Repeat the growing colour sequence; every new colour is a new level. A click outside the statistics returns to the settings.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Web Workers
- CSS 3D transforms and SVG
- GitHub Pages
- GitHub Actions

No external libraries are used. The cube solver, the Pyraminx and Skewb engine, state validation and scramble generation are in [`scripts.js`](scripts.js).

## Running Locally

Clone the repository:

```bash
git clone https://github.com/unercloaddatapacked-spec/OpenRubik.git
cd OpenRubik
```

Open `index.html` directly in your browser, or start a static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Project Structure

```text
.
├── .github/workflows/static.yml
├── favicon.ico
├── icon.png
├── 1-icon.png
├── 2-icon.png
├── 3-icon.png
├── 4-icon.png
├── 5-icon.png
├── index.html
├── styles.css
├── scripts.js
└── .gitignore
```

Icons: `icon.png` is 2×2, `1-icon.png` is 3×3, `2-icon.png` is 4×4, `3-icon.png` is Rem-Level, `4-icon.png` is Pyraminx, `5-icon.png` is Skewb.

## Browser Support

A current version of Chrome, Firefox, Edge or Safari is recommended.
