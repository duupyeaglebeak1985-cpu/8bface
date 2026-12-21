# 8bface
Face for 8b

## Cascade Mask demo

A floating holographic head built from falling glyphs. Density, not fixed features,
defines the face, so no identity is bound to the avatar.

Open `index.html` in a browser. Type something and press **Speak** (or Enter).
The mouth follows a viseme timeline; the face shifts hue, fall speed, turbulence
and brow tilt with the detected emotion. Use the Emotion menu to force a mood and
the Intensity slider for theatrical range. Enable **Voice audio** for speech synthesis.

## Model adapter

`adapter.js` is the model-agnostic spine. Any model plugs in by returning text
(and optionally an emotion hint):

```js
const result = adaptModelOutput({ text: "I am afraid of the storm", emotion: "afraid" });
// result: { text, visemes: [{ viseme, start, end, char }], emotion, durationMs }
```

`emotion` presets carry `valence`, `arousal` and `hue`. The avatar consumes only
this event stream, so models can be swapped without changing the renderer.

## Test

```
npm test
```
