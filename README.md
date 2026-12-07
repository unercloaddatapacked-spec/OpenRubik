# OpenRubik

OpenRubik is a web-based tool for solving and scrambling 2×2 and 3×3 Rubik’s Cubes. The application runs entirely within your browser; it requires no server-side processing and no external dependencies.

**Online Version:** [unercloaddatapacked-spec.github.io/OpenRubik](https://unercloaddatapacked-spec.github.io/OpenRubik/)

## Features

- Solver for 2×2 and 3×3 cubes
- Sticker color editing via a cube layout (net)
- Manual application of moves and algorithms
- Validation of the entered cube state
- Scrambling with adjustable algorithm length
- Automated solution generation with step-by-step playback
- Interactive, rotatable 3D model
- Adjustable solution playback speed
- Light and dark theme toggle
- Responsive interface for desktop and mobile devices
- Web Workers for background computation

## Usage

### Solver

1. Select the cube size: **2×2** or **3×3**.
2. Color the stickers on the layout or enter an algorithm into the input field.
3. Use the move buttons to manipulate the cube.
4. Click **Solve** to generate a solution.
5. Use the playback controls to view the solution step-by-step.

Supported moves include `U`, `D`, `L`, `R`, `F`, and `B`, as well as notations like `R'` and `R2`.

### Scrambling

1. Select the cube size.
2. Set the number of moves.
3. Click **Scramble**. 4. Copy the algorithm or send the state to a solver.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Web Workers
- CSS 3D transforms
- GitHub Pages
- GitHub Actions

No external libraries are used. The core logic resides in [`index.html`](index.html): cube rotation algorithms, state validation, scramble generation, and solution searching are all implemented within a single static file.

## Running Locally

Clone the repository:

```bash
git clone https://github.com/unercloaddatapacked-spec/OpenRubik.git
cd OpenRubik
```

Open `index.html` directly in your browser, or launch a static server:

```bash
python3 -m http.server 8000
```

Then, navigate to `http://localhost:8000`.

## Project Structure

```text
.
├── .github/workflows/static.yml
├── favicon.ico
├── index.html
└── .gitignore
```

## Browser Support

A current version of Chrome, Firefox, Edge, or Safari is recommended for running the application.
