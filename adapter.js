(function (global) {
  const VISEMES = ["rest", "closed", "open", "wide", "round", "tongue"];

  const EMOTIONS = {
    neutral: { label: "neutral", valence: 0, arousal: 0.3, hue: 120 },
    happy: { label: "happy", valence: 0.9, arousal: 0.6, hue: 90 },
    excited: { label: "excited", valence: 0.8, arousal: 0.95, hue: 50 },
    calm: { label: "calm", valence: 0.4, arousal: 0.1, hue: 170 },
    sad: { label: "sad", valence: -0.7, arousal: 0.25, hue: 210 },
    afraid: { label: "afraid", valence: -0.6, arousal: 0.9, hue: 15 },
    angry: { label: "angry", valence: -0.8, arousal: 1, hue: 0 },
    wonder: { label: "wonder", valence: 0.5, arousal: 0.5, hue: 270 },
  };

  const KEYWORDS = [
    [/afraid|fear|scared|terror|panic/i, "afraid"],
    [/angry|anger|rage|fury|furious/i, "angry"],
    [/sad|sorrow|grief|lonely|heartbreak/i, "sad"],
    [/happy|joy|delight|cheer/i, "happy"],
    [/excited|thrill|electric/i, "excited"],
    [/wonder|amazing|mystery|marvel/i, "wonder"],
    [/calm|peace|quiet|serene/i, "calm"],
  ];

  function charViseme(ch) {
    if (/[bmpfv]/i.test(ch)) return "closed";
    if (ch === "a" || ch === "A") return "open";
    if (/[eiy]/i.test(ch)) return "wide";
    if (/[ou]/i.test(ch)) return "round";
    if (/[a-z]/i.test(ch)) return "tongue";
    return "rest";
  }

  function textToVisemes(text) {
    const events = [];
    let t = 0;
    for (const ch of text) {
      const dur = ch === " " ? 140 : /[.,!?;:]/.test(ch) ? 260 : 90;
      events.push({ viseme: charViseme(ch), start: t, end: t + dur, char: ch });
      t += dur;
    }
    return events;
  }

  function detectEmotion(text) {
    for (const [pattern, label] of KEYWORDS) {
      if (pattern.test(text)) return EMOTIONS[label];
    }
    return EMOTIONS.neutral;
  }

  function resolveEmotion(hint, text) {
    if (hint === undefined || hint === null) return detectEmotion(text);
    if (typeof hint === "string" && Object.hasOwn(EMOTIONS, hint)) return EMOTIONS[hint];
    return EMOTIONS.neutral;
  }

  function adaptModelOutput(output) {
    const text = typeof output === "string" ? output : (output && output.text) || "";
    const hint = output && typeof output === "object" ? output.emotion : undefined;
    const emotion = resolveEmotion(hint, text);
    const visemes = textToVisemes(text);
    const durationMs = visemes.length ? visemes[visemes.length - 1].end : 0;
    return { text, visemes, emotion, durationMs };
  }

  const api = { VISEMES, EMOTIONS, textToVisemes, detectEmotion, resolveEmotion, adaptModelOutput };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.Adapter = api;
})(typeof window !== "undefined" ? window : globalThis);
