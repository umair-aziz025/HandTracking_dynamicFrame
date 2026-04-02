# HandTracking Dynamic Frame

![Build](https://img.shields.io/badge/Build-Vite%20%2B%20TypeScript-646CFF?style=flat-square&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-Custom-lightgrey?style=flat-square)
![Tech](https://img.shields.io/badge/Tech-React%2018%20%7C%20R3F%20%7C%20MediaPipe-0ea5e9?style=flat-square&logo=react&logoColor=white)

Interactive webcam app built with React, React Three Fiber, WebGL shaders, and MediaPipe hand tracking.

When two hands are detected, the app creates a dynamic box between the hands. Inside that box, a shader effect is applied to the live camera feed. Outside the box, the normal mirrored camera feed is shown.

Bringing both hands together (clap or prayer gesture) switches to the next effect.

## Demo GIF

![Dynamic Frame Demo](./public/demo.gif)

If the preview does not show, add your short screen recording gif at `public/demo.gif` and push again.

## Features

- Real-time hand detection using MediaPipe Tasks Vision
- 2D hand skeleton overlay (white nodes and silver links)
- Dynamic shader box between two hands
- 6 shader modes:
  - Burning
  - Glow
  - Thermal Vision
  - Pixelated
  - Glitch
  - Neon Edges (Sobel)
- Gesture-based effect switching with cooldown

## Tech Stack

- React 18 + Vite + TypeScript
- Tailwind CSS
- three + @react-three/fiber
- @mediapipe/tasks-vision

## Requirements

- Node.js 18+ (recommended Node.js 20 LTS)
- A webcam
- Browser with WebGL support (Chrome/Edge recommended)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start development server:

```bash
npm run dev
```

3. Open the local URL shown by Vite (usually http://localhost:5173).

4. Allow camera permission when prompted.

## Build and Preview

```bash
npm run build
npm run preview
```

## How to Use

1. Show one hand to confirm skeleton tracking.
2. Show both hands.
3. Keep hands separated to create the dynamic effect frame.
4. Move hands to reposition and resize the frame.
5. Bring hands close together to switch to the next effect.

Notes:

- Clap switch has a 1000ms cooldown to avoid rapid switching.
- While clapping, the frame is intentionally hidden.

## Project Structure

```text
dynamic-frame/
  src/
    App.tsx            # Camera init, MediaPipe loop, gesture logic, overlay canvas
    EffectsCanvas.tsx  # Full-screen shader plane and visual effects
    index.css          # Tailwind directives and root sizing
  public/
  package.json
```

## Troubleshooting

- Black screen:
  - Ensure camera permissions are granted.
  - Hard refresh the page.
  - Check browser console for WebGL or camera errors.
- No hand detection:
  - Improve lighting.
  - Keep hands fully visible in frame.
  - Avoid motion blur by moving slower.
- Performance issues:
  - Close other camera-using apps.
  - Lower browser tab load.

## Scripts

- `npm run dev` - start local dev server
- `npm run build` - type-check and build production bundle
- `npm run preview` - preview built app locally
- `npm run lint` - run lint checks

## Contributing

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening pull requests.

## License

For personal and educational use unless you define a separate license.
