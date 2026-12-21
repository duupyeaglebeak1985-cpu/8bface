(function () {
  const { EMOTIONS, adaptModelOutput } = window.Adapter;

  const canvas = document.getElementById("face");
  const ctx = canvas.getContext("2d");
  const LOGICAL = 600;
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = motionQuery.matches;
  let scale = 1;

  const VISEME_OPEN = { rest: 0.05, closed: 0.02, open: 0.85, wide: 0.35, round: 0.6, tongue: 0.3 };
  const BROW_TILT = { angry: 18, sad: -12, afraid: -10, happy: -4, excited: -6, wonder: -6, calm: 0, neutral: 0 };
  const BEAK_LIFT = { happy: -8, sad: 8, afraid: -4, excited: -6, wonder: -3, calm: 0, neutral: 0, angry: 4 };

  const state = {
    emotion: EMOTIONS.neutral,
    intensity: 0.85,
    viseme: "rest",
    mouthOpen: 0.05,
    blink: 1,
    nextBlink: 2500,
    speaking: null,
  };

  const bg = document.createElement("canvas");
  bg.width = 1200;
  bg.height = 1200;

  const strands = [];
  const sparks = [];

  function buildBackground() {
    const b = bg.getContext("2d");
    b.setTransform(2, 0, 0, 2, 0, 0);
    b.fillStyle = "#05070d";
    b.fillRect(0, 0, 600, 600);
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * 600;
      const y = Math.random() * 600;
      const r = 60 + Math.random() * 160;
      const shade = 20 + Math.random() * 25;
      const g = b.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${shade},${shade + 8},${shade + 18},0.22)`);
      g.addColorStop(1, "rgba(5,7,13,0)");
      b.fillStyle = g;
      b.beginPath();
      b.arc(x, y, r, 0, Math.PI * 2);
      b.fill();
    }
    const w = b.createRadialGradient(180, 210, 10, 180, 210, 240);
    w.addColorStop(0, "rgba(255,180,70,0.32)");
    w.addColorStop(1, "rgba(255,180,70,0)");
    b.fillStyle = w;
    b.fillRect(0, 0, 600, 600);
    b.strokeStyle = "rgba(5,7,13,0.8)";
    b.lineWidth = 10;
    b.beginPath();
    b.moveTo(180, 60);
    b.lineTo(180, 360);
    b.moveTo(60, 210);
    b.lineTo(300, 210);
    b.stroke();
    b.strokeStyle = "rgba(255,190,90,0.25)";
    b.lineWidth = 2;
    b.strokeRect(70, 70, 220, 280);
  }

  function buildStrands() {
    for (let i = 0; i < 90; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x0 = 300 + side * (20 + Math.random() * 120);
      const y0 = 140 + Math.random() * 40;
      const x1 = 300 + side * (70 + Math.random() * 110);
      const y1 = 300 + Math.random() * 90;
      strands.push({
        x0,
        y0,
        cx: (x0 + x1) / 2 + side * 30,
        cy: (y0 + y1) / 2,
        x1,
        y1,
        w: 0.5 + Math.random() * 0.8,
        a: 0.08 + Math.random() * 0.16,
      });
    }
  }

  function buildSparks() {
    for (let i = 0; i < 36; i++) {
      sparks.push({
        x: 60 + Math.random() * 480,
        y: Math.random() * 600,
        vy: 20 + Math.random() * 45,
        r: 0.8 + Math.random() * 1.8,
        a: Math.random() * 0.7,
      });
    }
  }

  function breathSpeed() {
    const label = state.emotion.label;
    if (label === "calm") return 0.8;
    if (label === "angry") return 2.2;
    return 1.2;
  }

  function eyeStyle() {
    const k = state.intensity;
    const label = state.emotion.label;
    const base = { glow: 1, ry: 1, y: 0, wide: 1, pupil: 1, star: false };
    const map = {
      happy: { glow: 1.35, ry: 0.75, y: -2, wide: 1.05, pupil: 1, star: false },
      sad: { glow: 0.5, ry: 0.8, y: 8, wide: 0.95, pupil: 1, star: false },
      afraid: { glow: 1.15, ry: 1.3, y: -4, wide: 1.2, pupil: 0.55, star: false },
      wonder: { glow: 1.2, ry: 1.05, y: -2, wide: 1, pupil: 1, star: true },
      angry: { glow: 1.3, ry: 0.7, y: 4, wide: 1.05, pupil: 0.8, star: false },
      excited: { glow: 1.35, ry: 0.85, y: -3, wide: 1.1, pupil: 1, star: false },
      calm: { glow: 0.85, ry: 0.9, y: 0, wide: 1, pupil: 1, star: false },
      neutral: base,
    };
    const t = map[label] || base;
    const out = {};
    for (const key of ["glow", "ry", "y", "wide", "pupil"]) {
      out[key] = base[key] + (t[key] - base[key]) * k;
    }
    out.star = t.star && k > 0.4;
    return out;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const css = canvas.clientWidth || 600;
    canvas.width = Math.round(css * dpr);
    canvas.height = Math.round(css * dpr);
    scale = canvas.width / LOGICAL;
    if (reducedMotion) draw(performance.now());
  }

  function update(now, dt) {
    if (!reducedMotion) {
      if (now > state.nextBlink) {
        state.blink = 0;
        state.nextBlink = now + 2500 + Math.random() * 3000;
      }
      state.blink = Math.min(1, state.blink + dt * 5);
      for (const s of sparks) {
        s.y -= s.vy * dt;
        if (s.y < -10) {
          s.y = 610;
          s.x = 60 + Math.random() * 480;
        }
        s.a = Math.max(0, Math.min(0.85, (s.y / 600) * 0.85));
      }
    }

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

    const target = VISEME_OPEN[state.viseme] ?? 0.05;
    state.mouthOpen += (target - state.mouthOpen) * Math.min(1, dt * 18);
  }

  function drawSparks() {
    ctx.globalCompositeOperation = "lighter";
    for (const s of sparks) {
      ctx.fillStyle = `rgba(255,190,90,${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function drawChest(breath) {
    for (let i = 0; i < 7; i++) {
      const x = 240 + i * 20;
      ctx.beginPath();
      ctx.moveTo(x, 390);
      ctx.quadraticCurveTo(x, 430, x + (i - 3) * 4, 470);
      ctx.strokeStyle = `rgba(255,200,90,${0.1 + 0.1 * breath})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    const y = 470;
    ctx.beginPath();
    ctx.moveTo(150, y);
    ctx.quadraticCurveTo(300, y + 90, 450, y);
    ctx.lineTo(450, 600);
    ctx.lineTo(150, 600);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, y, 0, 600);
    g.addColorStop(0, "#141a24");
    g.addColorStop(1, "#05070a");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = `rgba(255,200,90,${0.25 + 0.35 * breath})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(170, y + 18);
    ctx.quadraticCurveTo(300, y + 95, 430, y + 18);
    ctx.strokeStyle = `rgba(255,210,110,${0.2 + 0.4 * breath})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const x = 165 + i * 34;
      const ry = y + 12 + Math.sin((i / 8) * Math.PI) * 38;
      ctx.beginPath();
      ctx.arc(x, ry, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#2a303c";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,210,120,0.5)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  function drawHead(breath) {
    ctx.beginPath();
    ctx.moveTo(300, 120);
    ctx.bezierCurveTo(200, 120, 160, 200, 165, 280);
    ctx.bezierCurveTo(170, 350, 220, 400, 300, 405);
    ctx.bezierCurveTo(380, 400, 430, 350, 435, 280);
    ctx.bezierCurveTo(440, 200, 400, 120, 300, 120);
    ctx.closePath();
    const hg = ctx.createLinearGradient(0, 120, 0, 405);
    hg.addColorStop(0, "#10141c");
    hg.addColorStop(1, "#05070a");
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.strokeStyle = `rgba(255,200,90,${0.18 + 0.25 * breath})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = 300 + side * (60 + i * 16);
        ctx.beginPath();
        ctx.moveTo(x, 180 + i * 10);
        ctx.quadraticCurveTo(x + side * 30, 260 + i * 8, x + side * 10, 360 + i * 6);
        ctx.quadraticCurveTo(x - side * 12, 280 + i * 8, x, 180 + i * 10);
        ctx.fillStyle = "rgba(3,5,8,0.85)";
        ctx.fill();
        ctx.strokeStyle = `rgba(255,200,90,${0.08 + 0.08 * breath})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    for (const s of strands) {
      ctx.beginPath();
      ctx.moveTo(s.x0, s.y0);
      ctx.quadraticCurveTo(s.cx, s.cy, s.x1, s.y1);
      ctx.strokeStyle = `rgba(255,205,110,${s.a * (0.6 + 0.4 * breath)})`;
      ctx.lineWidth = s.w;
      ctx.stroke();
    }
  }

  function drawHat(breath) {
    ctx.beginPath();
    ctx.moveTo(190, 185);
    ctx.quadraticCurveTo(300, 60, 410, 185);
    ctx.closePath();
    const hg = ctx.createLinearGradient(0, 80, 0, 185);
    hg.addColorStop(0, "#1a2130");
    hg.addColorStop(1, "#080b11");
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.strokeStyle = `rgba(255,210,120,${0.3 + 0.35 * breath})`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(300, 185, 125, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#0a0e15";
    ctx.fill();
    ctx.strokeStyle = `rgba(255,210,120,${0.25 + 0.3 * breath})`;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(300, 92, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#2a303c";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,210,120,0.6)";
    ctx.stroke();
  }

  function drawBrows() {
    const tilt = (BROW_TILT[state.emotion.label] || 0) * state.intensity;
    for (const ex of [235, 365]) {
      ctx.save();
      ctx.translate(ex, 218);
      ctx.rotate((tilt * (ex < 300 ? 1 : -1) * Math.PI) / 180);
      ctx.fillStyle = "#11161f";
      ctx.fillRect(-38, -9, 76, 18);
      ctx.strokeStyle = "rgba(255,210,120,0.55)";
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-38, -9, 76, 18);
      ctx.beginPath();
      ctx.arc(ex < 300 ? -28 : 28, 0, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#2a303c";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,210,120,0.6)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawStar(x, y, r) {
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(255,240,200,0.9)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,240,200,0.95)";
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  function drawEyes() {
    const es = eyeStyle();
    const blink = reducedMotion ? 1 : state.blink;
    for (const ex of [235, 365]) {
      const ey = 265 + es.y;
      const rx = 26 * es.wide;
      const ry = Math.max(1.5, 26 * es.ry * blink);

      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(ex, ey, 2, ex, ey, 60 * es.glow);
      g.addColorStop(0, `rgba(255,150,40,${0.55 * es.glow})`);
      g.addColorStop(1, "rgba(255,120,20,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ex, ey, 60 * es.glow, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";

      ctx.beginPath();
      ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
      const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, rx);
      eg.addColorStop(0, "#ffd27a");
      eg.addColorStop(0.5, "#ff9a1f");
      eg.addColorStop(1, "#7a3200");
      ctx.fillStyle = eg;
      ctx.globalAlpha = Math.min(1, 0.5 + 0.5 * es.glow);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.ellipse(ex, ey, 4 * es.pupil, Math.max(1, ry * 0.7), 0, 0, Math.PI * 2);
      ctx.fillStyle = "#1a0d02";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex - 6, ey - 6, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,240,200,0.9)";
      ctx.fill();

      if (es.star) drawStar(ex + 8, ey - 8, 7);

      if (blink < 0.2) {
        ctx.beginPath();
        ctx.moveTo(ex - rx, ey);
        ctx.lineTo(ex + rx, ey);
        ctx.strokeStyle = "#05070a";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }

  function drawBeak(breath) {
    const open = state.mouthOpen;
    const lift = (BEAK_LIFT[state.emotion.label] || 0) * state.intensity;
    const baseY = 315 + lift;

    if (open > 0.08) {
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(300, baseY + 40 + open * 20, 2, 300, baseY + 40 + open * 20, 20 + open * 45);
      g.addColorStop(0, `rgba(255,150,50,${0.5 * open})`);
      g.addColorStop(1, "rgba(255,120,20,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(300, baseY + 40 + open * 20, 20 + open * 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }

    ctx.beginPath();
    ctx.moveTo(278, baseY + 15);
    ctx.lineTo(322, baseY + 15);
    ctx.lineTo(300, baseY + 75 + open * 50);
    ctx.closePath();
    ctx.fillStyle = "#0d1118";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,200,90,0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(265, baseY);
    ctx.lineTo(335, baseY);
    ctx.lineTo(300, baseY + 70);
    ctx.closePath();
    const bg2 = ctx.createLinearGradient(0, baseY, 0, baseY + 70);
    bg2.addColorStop(0, "#1a2130");
    bg2.addColorStop(1, "#070a10");
    ctx.fillStyle = bg2;
    ctx.fill();
    ctx.strokeStyle = `rgba(255,210,120,${0.4 + 0.3 * breath})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(300, baseY + 5);
    ctx.lineTo(300, baseY + 65);
    ctx.strokeStyle = "rgba(255,210,120,0.3)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function draw(now) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(bg, 0, 0, 600, 600);
    const breath = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin((now / 1000) * breathSpeed());

    const glow = ctx.createRadialGradient(180, 200, 20, 180, 200, 260);
    glow.addColorStop(0, `rgba(255,180,70,${0.1 + 0.08 * breath})`);
    glow.addColorStop(1, "rgba(255,180,70,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 600, 600);

    drawSparks();
    drawChest(breath);
    drawHead(breath);
    drawHat(breath);
    drawBrows();
    drawEyes();
    drawBeak(breath);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(now, dt);
    draw(now);
    if (!reducedMotion) requestAnimationFrame(frame);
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
    if (reducedMotion) {
      const mid = result.visemes[Math.floor(result.visemes.length / 2)];
      state.viseme = mid ? mid.viseme : "rest";
      state.mouthOpen = VISEME_OPEN[state.viseme] ?? 0.05;
      state.speaking = null;
      status.textContent = result.emotion.label + " · speaking (still)";
      draw(performance.now());
    } else {
      state.speaking = {
        visemes: result.visemes,
        durationMs: result.durationMs,
        start: performance.now(),
      };
      status.textContent = result.emotion.label + " · speaking";
    }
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
    if (reducedMotion) draw(performance.now());
    return state.emotion;
  }

  function stop() {
    state.speaking = null;
    state.viseme = "rest";
    if (reducedMotion) {
      state.mouthOpen = 0.05;
      draw(performance.now());
    }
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

  motionQuery.addEventListener("change", (event) => {
    reducedMotion = event.matches;
    if (reducedMotion) draw(performance.now());
    else {
      last = performance.now();
      requestAnimationFrame(frame);
    }
  });

  window.addEventListener("resize", resize);
  buildBackground();
  buildStrands();
  buildSparks();
  resize();
  if (reducedMotion) draw(performance.now());
  else requestAnimationFrame(frame);
})();
