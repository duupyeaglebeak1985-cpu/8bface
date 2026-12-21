# 8bface
Face for 8b

## Cascade Mask demo

A floating holographic head built from falling glyphs. Density, not fixed features,
defines the face, so no identity is bound to the avatar.

Open `index.html` in a browser. Type something and press **Speak** (or Enter).
The mouth follows a viseme timeline; the face shifts hue, fall speed, turbulence
and brow tilt with the detected emotion. Use the Emotion menu to force a mood and
the Intensity slider for theatrical range.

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
npm run test:browser   # loads index.html in headless Chromium: checks the emotion
                       # menu, non-blank canvas pixels, the CascadeMask API, and
                       # writes the rendered face to docs/cascade-mask.png
```

Browser test setup: `npm i -D playwright && npx playwright install chromium`.
