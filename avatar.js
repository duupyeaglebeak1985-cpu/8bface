(function () {
  const { EMOTIONS, adaptModelOutput } = window.Adapter;

  const canvas = document.getElementById("face");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const CX = W / 2;
  const CY = H / 2;
  const RX = 190;
  const RY = 230;
  const MOUTH_Y = CY + 110;

  const GLYPHS = "アイウエオカキクケコ01011010<>[]/+*#";

  const VISEME_MOUTH = {
    rest: { open: 0.05, width: 1 },
    closed: { open: 0.02, width: 0.85 },
    open: { open: 0.85, width: 0.9 },
    wide: { open: 0.35, width: 1.3 },
    round: { open: 0.6, width: 0.6 },
    tongue: { open: 0.3, width: 0.95 },
  };

  const BROW_TILT = {
    angry: 18,
    sad: -12,
    afraid: -8,
    happy: -4,
    excited: -6,
    wonder: -6,
    calm: 0,
    neutral: 0,
  };

  const state = {
    emotion: EMOTIONS.neutral,
    intensity: 0.85,
    viseme: "rest",
    mouth: { open: 0.05, width: 1, curve: 0 },
    blink: 1,
    nextBlink: 2500,
    speaking: null,
  };

  function randomInHead() {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random());
    return { x: CX + Math.cos(a) * RX * r, y: CY + Math.sin(a) * RY * r };
  }

  const particles = [];
  for (let i = 0; i < 1500; i++) {
    const p = randomInHead();
    particles.push({
      x: p.x,
      y: p.y,
      glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      speed: 25 + Math.random() * 45,
      phase: Math.random() * Math.PI * 2,
      size: 10 + Math.random() * 6,
    });
  }

  function emotionParams() {
    const e = state.emotion;
    const k = state.intensity;
    return {
      hue: 120 + (e.hue - 120) * k,
      speed: 0.6 + e.arousal * 1.4 * k,
      turbulence: (0.3 + e.arousal) * k * 30,
      alpha: 0.35 + 0.45 * k,
      curve: e.valence * k,
    };
  }

  function update(now, dt) {
    if (now > state.nextBlink) {
      state.blink = 0;
      state.nextBlink = now + 2500 + Math.random() * 3000;
    }
    state.blink = Math.min(1, state.blink + dt * 5);

    if (state.speaking) {
      const elapsed = now - state.speaking.start;
      if (elapsed >= state.speaking.durationMs) {
        state.speaking = null;
        state.viseme = "rest";
        document.getElementById("status").textContent = "idle · " + state.emotion.label;
      } else {
        const event = state.speaking.visemes.find((e) => elapsed >= e.start && elapsed < e.end);
        if (event) state.viseme = event.viseme;
      }
    }

    const params = emotionParams();
    const shape = VISEME_MOUTH[state.viseme] || VISEME_MOUTH.rest;
    const target = { open: shape.open, width: shape.width, curve: params.curve };
    const ease = Math.min(1, dt * 18);
    for (const key of ["open", "width", "curve"]) {
      state.mouth[key] += (target[key] - state.mouth[key]) * ease;
    }
  }

  function drawParticles(now, dt, params) {
    ctx.textAlign = "center";
    const eyeY = CY - 70;
    const eyeRX = 42;
    const eyeRY = 22 * state.blink + 2;
    const mouthRX = 70 * state.mouth.width;
    const mouthRY = 12 + 55 * state.mouth.open;

    for (const p of particles) {
      p.y += p.speed * params.speed * dt;
      p.x += Math.sin(now / 500 + p.phase) * params.turbulence * dt;
      if (p.y > CY + RY) {
        p.y = CY - RY;
        p.x = CX + (Math.random() - 0.5) * 2 * RX * 0.9;
      }
      const dy = (p.y - CY) / RY;
      const maxX = RX * Math.sqrt(Math.max(0, 1 - dy * dy));
      p.x = CX + Math.max(-maxX, Math.min(maxX, p.x - CX));

      let alpha = params.alpha * (0.5 + 0.5 * Math.sin(now / 300 + p.phase));

      for (const ex of [CX - 70, CX + 70]) {
        const exN = (p.x - ex) / eyeRX;
        const eyN = (p.y - eyeY) / eyeRY;
        if (exN * exN + eyN * eyN < 1) alpha = Math.min(1, alpha + 0.55 * state.blink);
      }

      const mx = (p.x - CX) / mouthRX;
      const my = (p.y - MOUTH_Y) / mouthRY;
      if (mx * mx + my * my < 1) {
        alpha *= 1 - 0.95 * Math.min(1, state.mouth.open * 1.2);
      }

      alpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = `hsla(${params.hue}, 95%, ${55 + alpha * 20}%, ${alpha})`;
      ctx.font = `${p.size}px monospace`;
      ctx.fillText(p.glyph, p.x, p.y);
    }
  }

  function drawBrows(params) {
    const tilt = (BROW_TILT[state.emotion.label] || 0) * state.intensity;
    const browY = CY - 125 - state.emotion.arousal * 8 * state.intensity;
    ctx.font = "14px monospace";
    ctx.fillStyle = `hsla(${params.hue}, 95%, 70%, 0.9)`;
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const x = side === 0 ? CX - 110 + t * 80 : CX + 110 - t * 80;
        const y = browY + tilt * t;
        ctx.fillText(GLYPHS[(i * 3 + side) % GLYPHS.length], x, y);
      }
    }
  }

  function drawLips(params) {
    const rx = 70 * state.mouth.width;
    const ry = 12 + 55 * state.mouth.open;
    ctx.font = "14px monospace";
    ctx.fillStyle = `hsla(${params.hue}, 95%, 72%, 0.95)`;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const x = CX + Math.cos(a) * rx;
      const y = MOUTH_Y + Math.sin(a) * ry - state.mouth.curve * 16 * Math.cos(a) * Math.cos(a);
      ctx.fillText(GLYPHS[(i * 5) % GLYPHS.length], x, y);
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(now, dt);
    const params = emotionParams();
    ctx.fillStyle = "#020604";
    ctx.fillRect(0, 0, W, H);
    drawParticles(now, dt, params);
    drawBrows(params);
    drawLips(params);
    requestAnimationFrame(frame);
  }

  const speechInput = document.getElementById("speech");
  const emotionSelect = document.getElementById("emotion");
  const intensityInput = document.getElementById("intensity");
  const intensityValue = document.getElementById("intensity-value");
  const audioToggle = document.getElementById("audio");
  const status = document.getElementById("status");

  const autoOption = document.createElement("option");
  autoOption.value = "auto";
  autoOption.textContent = "auto (from text)";
  emotionSelect.appendChild(autoOption);
  for (const key of Object.keys(EMOTIONS)) {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = key;
    emotionSelect.appendChild(option);
  }

  function speak(text, emotion) {
    const result = adaptModelOutput({ text, emotion });
    state.emotion = result.emotion;
    state.speaking = {
      visemes: result.visemes,
      durationMs: result.durationMs,
      start: performance.now(),
    };
    status.textContent = result.emotion.label + " · speaking";
    if (audioToggle.checked && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
    return result;
  }

  function setEmotion(emotion) {
    const result = adaptModelOutput({ text: "", emotion });
    state.emotion = result.emotion;
    status.textContent = "mood · " + state.emotion.label;
    return state.emotion;
  }

  function stop() {
    state.speaking = null;
    state.viseme = "rest";
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    status.textContent = "idle · " + state.emotion.label;
  }

  window.CascadeMask = { speak, setEmotion, stop };

  document.getElementById("speak").addEventListener("click", () => {
    const hint = emotionSelect.value === "auto" ? undefined : emotionSelect.value;
    speak(speechInput.value, hint);
  });
  speechInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const hint = emotionSelect.value === "auto" ? undefined : emotionSelect.value;
      speak(speechInput.value, hint);
    }
  });
  emotionSelect.addEventListener("change", () => {
    if (emotionSelect.value !== "auto") setEmotion(emotionSelect.value);
  });
  intensityInput.addEventListener("input", () => {
    state.intensity = Number(intensityInput.value) / 100;
    intensityValue.textContent = intensityInput.value;
  });

  requestAnimationFrame(frame);
})();
