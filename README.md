# 8bface
Face for 8b

## Rook Cascade demo

A floating holographic rook head drawn entirely on canvas: black feathers made of
fine gold light strands, a war-hat silhouette, a riveted chest plate, orange
emotion eyes that blink, and a sharp beak that opens for speech. Storm-cloud
background, one gold window glow behind, sparks rising, and gold armor seams that
pulse with breathing.

Open `index.html` in a browser. Type something and press **Speak** (or Enter).
The beak follows a viseme timeline; emotion reads at a glance — happy eyes bright
and beak up, sad dim and drooped, afraid eyes wide, wonder starlit, angry brow
plates down, calm slow breathing. The Intensity slider scales the effect.

Rendering is device-pixel-ratio aware and resizes cleanly. With
`prefers-reduced-motion: reduce` it renders a still version instead of animating.
No external assets and no network requests.

Both scripts are IIFEs with no shared globals: `adapter.js` exposes `window.Adapter`,
`avatar.js` exposes `window.CascadeMask`.

## Browser API

```js
CascadeMask.speak("Hello there", "wonder"); // text + optional emotion hint
CascadeMask.setEmotion("sad");              // force a mood
CascadeMask.stop();                         // end speech, cancel voice
```

Invalid emotion hints (for example `__proto__`) fall back to `neutral`.
Voice audio is off by default and uses only the browser's local `speechSynthesis`
when enabled.

## Model adapter

`adapter.js` is the model-agnostic spine. Any model plugs in by returning text
(and optionally an emotion hint):

```js
const result = adaptModelOutput({ text: "I am afraid of the storm", emotion: "afraid" });
// result: { text, visemes: [{ viseme, start, end, char }], emotion, durationMs }
```

`emotion` presets carry `valence`, `arousal` and `hue`. The avatar consumes only
this event stream, so models can be swapped without changing the renderer.

## Tests

```
npm test               # adapter unit tests, including prototype-hint fallbacks
npm run test:browser   # loads index.html in headless Chromium with both scripts:
                       # checks the emotion menu, non-blank canvas, the CascadeMask
                       # API, a reduced-motion still render, and writes proof
                       # screenshots to docs/rook-front.png, rook-happy.png,
                       # rook-sad.png and rook-wonder.png
```

Browser test setup: `npm i -D playwright && npx playwright install chromium`.
