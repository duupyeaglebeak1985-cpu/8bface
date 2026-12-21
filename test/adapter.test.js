const assert = require("assert");
const { VISEMES, EMOTIONS, textToVisemes, adaptModelOutput } = require("../adapter.js");

const events = textToVisemes("Hi there");
assert.ok(events.length > 0, "viseme timeline is not empty");
assert.ok(events.every((e) => VISEMES.includes(e.viseme)), "visemes come from the known set");
assert.ok(events.every((e) => e.start <= e.end), "each event has positive duration");
assert.ok(events.every((e, i) => i === 0 || e.start >= events[i - 1].start), "timeline is ordered");
assert.ok(events[events.length - 1].end > 0, "timeline has duration");

const feared = adaptModelOutput({ text: "I am afraid of the storm" });
assert.strictEqual(feared.emotion.label, "afraid", "keyword detection finds fear");
assert.strictEqual(feared.durationMs, feared.visemes[feared.visemes.length - 1].end);
assert.ok(feared.visemes.length > 0);

const hinted = adaptModelOutput({ text: "hello", emotion: "angry" });
assert.strictEqual(hinted.emotion.label, "angry", "explicit hint wins over detection");

const calm = adaptModelOutput("Calm water");
assert.strictEqual(calm.emotion.label, "calm", "string input is accepted");

for (const preset of Object.values(EMOTIONS)) {
  assert.strictEqual(typeof preset.valence, "number");
  assert.strictEqual(typeof preset.arousal, "number");
  assert.strictEqual(typeof preset.hue, "number");
}

console.log("adapter tests passed");
