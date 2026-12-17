(() => {
  "use strict";
  // Self-contained canvas implementation of the supplied crystal-orb study.
  // No React, WebGL, or external runtime imports are required.
  const mount = document.getElementById("crystalizedBallMount");
  if (!mount) return;
  mount.classList.add("crystalized-ball");

  const canvas = document.createElement("canvas");
  canvas.className = "crystalized-ball__canvas";
  canvas.setAttribute("aria-hidden", "true");
  mount.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) {
    mount.classList.add("crystalized-ball--fallback");
    return;
  }

  const TAU = Math.PI * 2;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const palette = ["#C58A5C", "#F1B77A", "#E6D5C0", "#A96B43", "#F4D7A8"];
  const compact = window.matchMedia("(max-width: 640px)").matches;
  const particleCount = compact ? 1250 : 2200;
  let seed = 28741;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let width = 1, height = 1, dpr = 1, radius = 80;
  let frame = 0, time = 0, lastTime = 0, visible = true, alive = true;
  let points = [], pulses = [];
  const pointer = { x: 0, y: 0, active: false, strength: 0 };
  const orb = { x: 0, y: 0 };

  function seedParticles() {
    points = Array.from({ length: particleCount }, () => {
      const z = random() * 2 - 1;
      const a = random() * TAU;
      const ring = Math.sqrt(1 - z * z);
      return {
        x: Math.cos(a) * ring, y: Math.sin(a) * ring, z,
        depth: Math.cbrt(random()), phase: random() * TAU,
        speed: 0.18 + random() * 0.62,
        size: 0.45 + random() * 1.1,
        tint: Math.floor(random() * palette.length),
        twinkle: 0.35 + random() * 0.65
      };
    });
  }

  function resize() {
    const rect = mount.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2600000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    radius = Math.max(54, Math.min(height * 0.445, width * 0.37, 122));
    orb.x = width * 0.5;
    orb.y = height * 0.49;
    draw(performance.now());
    wake();
  }

  function glow(x, y, outer, rgbaColor, strength) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, outer);
    grad.addColorStop(0, rgbaColor.replace("A", String(strength)));
    grad.addColorStop(1, rgbaColor.replace("A", "0"));
    ctx.fillStyle = grad;
    ctx.fillRect(x - outer, y - outer, outer * 2, outer * 2);
  }

  function drawShell() {
    const x = orb.x, y = orb.y, r = radius;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glow(x, y, r * 1.55, "rgba(197,138,92,A)", 0.18);
    glow(x - r * 0.12, y - r * 0.18, r * 0.92, "rgba(241,183,122,A)", 0.10);

    const inner = ctx.createRadialGradient(x - r * 0.28, y - r * 0.32, r * 0.04, x, y, r * 1.04);
    inner.addColorStop(0, "rgba(43,31,24,.44)");
    inner.addColorStop(0.52, "rgba(15,13,12,.62)");
    inner.addColorStop(0.86, "rgba(8,9,9,.25)");
    inner.addColorStop(1, "rgba(197,138,92,.025)");
    ctx.beginPath();
    ctx.arc(x, y, r * 0.965, 0, TAU);
    ctx.fillStyle = inner;
    ctx.fill();

    // Seven imperfect luminous strands form a crystalline edge.
    for (let strand = 0; strand < 7; strand++) {
      const phase = strand * 1.71;
      ctx.beginPath();
      for (let i = 0; i <= 260; i++) {
        const a = i / 260 * TAU;
        const wave =
          Math.sin(a * (5 + strand % 3) + time * (0.7 + strand * 0.06) + phase) * 0.012 +
          Math.sin(a * 17 - time * 0.9 + phase * 2) * 0.004 +
          Math.sin(a * 39 + time * 0.45 + phase) * 0.0025;
        const rr = r * (0.955 + wave + (strand - 3) * 0.0015);
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = strand % 2 ? "rgba(241,183,122,.25)" : "rgba(197,138,92,.36)";
      ctx.lineWidth = strand === 0 ? 1.45 : 0.7;
      ctx.shadowColor = strand % 2 ? "#E6B17E" : "#C58A5C";
      ctx.shadowBlur = strand === 0 ? 17 : 9;
      ctx.stroke();
    }

    // Translucent orbital filaments make the volume read as a sphere.
    for (let band = 0; band < 4; band++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * (band % 2 ? -0.055 : 0.07) + band * 0.84);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * (0.77 + band * 0.035), r * (0.26 + band * 0.025), 0, 0, TAU);
      ctx.strokeStyle = band % 2 ? "rgba(230,213,192,.11)" : "rgba(197,138,92,.15)";
      ctx.lineWidth = 0.75;
      ctx.shadowColor = "#C58A5C";
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.restore();
    }

    // Small electrical flickers travel around the perimeter.
    for (let i = 0; i < 9; i++) {
      const a = time * 0.12 + i * TAU / 9 + Math.sin(time * 1.4 + i) * 0.12;
      const len = r * (0.035 + 0.035 * (0.5 + 0.5 * Math.sin(time * 3 + i * 4)));
      const sx = x + Math.cos(a) * r * 0.94;
      const sy = y + Math.sin(a) * r * 0.94;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a + 0.22) * len, sy + Math.sin(a + 0.22) * len);
      ctx.strokeStyle = "rgba(241,183,122,.65)";
      ctx.lineWidth = 0.9;
      ctx.shadowColor = "#F1B77A";
      ctx.shadowBlur = 12;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles() {
    const spin = time * 0.19;
    const cos = Math.cos(spin), sin = Math.sin(spin);
    const tilt = -0.18, ct = Math.cos(tilt), st = Math.sin(tilt);
    const projected = [];

    for (const p of points) {
      const rx = p.x * cos + p.z * sin;
      const rz = -p.x * sin + p.z * cos;
      const ry = p.y * ct - rz * st;
      const depth = p.y * st + rz * ct;
      const perspective = 0.78 + (depth + 1) * 0.11;
      let px = orb.x + rx * radius * p.depth * perspective;
      let py = orb.y + ry * radius * p.depth * perspective;

      if (pointer.active) {
        const dx = px - pointer.x, dy = py - pointer.y;
        const distance = Math.hypot(dx, dy) || 1;
        const influence = Math.exp(-(distance * distance) / (radius * radius * 0.11)) * pointer.strength;
        const swirl = 5.5 * influence;
        px += dx / distance * (9 * influence) - dy / distance * swirl;
        py += dy / distance * (9 * influence) + dx / distance * swirl;
      }
      const pulse = 0.68 + 0.32 * Math.sin(time * (1.1 + p.speed) + p.phase);
      const front = Math.max(0, (depth + 1) * 0.5);
      projected.push({
        x:px, y:py, z:depth,
        size:p.size * (0.65 + front * 0.65),
        alpha:(0.16 + front * 0.66) * pulse * p.twinkle,
        tint:p.tint
      });
    }

    projected.sort((a, b) => a.z - b.z);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of projected) {
      if (p.z < -0.78 && p.size < 1.2) continue;
      ctx.fillStyle = palette[p.tint];
      ctx.globalAlpha = p.alpha;
      const size = p.size;
      ctx.shadowBlur = size > 1.25 && p.z > 0.22 ? 5 : 0;
      if (ctx.shadowBlur) ctx.shadowColor = palette[p.tint];
      ctx.fillRect(p.x - size * 0.5, p.y - size * 0.5, size, size);
    }
    ctx.restore();

    // Brighter facets create points of focus on the near surface.
    for (let i = 0; i < 42; i++) {
      const p = points[(i * 47) % points.length];
      const a = p.phase + time * p.speed * 0.22;
      const px = orb.x + Math.cos(a) * radius * (0.18 + p.depth * 0.66);
      const py = orb.y + Math.sin(a * 1.17) * radius * (0.16 + p.depth * 0.62);
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.8 + p.phase));
      ctx.beginPath();
      ctx.arc(px, py, 0.7 + p.size * 0.35, 0, TAU);
      ctx.fillStyle = "rgba(255,224,188," + alpha + ")";
      ctx.shadowColor = "#E5A66D";
      ctx.shadowBlur = 7;
      ctx.fill();
    }
  }

  function drawPulses(now) {
    pulses = pulses.filter(p => now - p.born < 1050);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const pulse of pulses) {
      const age = Math.max(0, Math.min(1, (now - pulse.born) / 1050));
      const r = radius * (0.12 + age * 1.52);
      const alpha = (1 - age) * 0.78;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, r, 0, TAU);
      ctx.strokeStyle = "rgba(241,183,122," + alpha + ")";
      ctx.lineWidth = 1.2 + (1 - age) * 1.2;
      ctx.shadowColor = "#F1B77A";
      ctx.shadowBlur = 18 * (1 - age);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, r * 0.94, -0.8 + age, 0.8 + age);
      ctx.strokeStyle = "rgba(255,229,196," + alpha * 0.72 + ")";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(now) {
    ctx.clearRect(0, 0, width, height);
    drawShell();
    drawParticles();
    drawPulses(now);
  }

  function animate(now) {
    frame = 0;
    if (!alive || !visible || document.hidden) return;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    if (!reduceMotion.matches) time += dt;
    pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * Math.min(1, dt * 5);
    draw(now);
    if (!reduceMotion.matches || Math.abs(pointer.strength) > 0.01 || pulses.length) {
      frame = requestAnimationFrame(animate);
    }
  }

  function wake() {
    if (!alive || !visible || document.hidden) return;
    if (reduceMotion.matches) {
      draw(performance.now());
      return;
    }
    if (!frame) {
      lastTime = 0;
      frame = requestAnimationFrame(animate);
    }
  }

  function localPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x:event.clientX - rect.left, y:event.clientY - rect.top };
  }

  canvas.addEventListener("pointermove", event => {
    const p = localPoint(event);
    pointer.x = p.x; pointer.y = p.y; pointer.active = true;
    wake();
  }, { passive:true });
  canvas.addEventListener("pointerleave", () => {
    pointer.active = false;
    wake();
  }, { passive:true });
  canvas.addEventListener("pointerdown", event => {
    const p = localPoint(event);
    pointer.x = p.x; pointer.y = p.y; pointer.active = true;
    pulses.push({ x:p.x, y:p.y, born:performance.now() });
    if (pulses.length > 4) pulses.shift();
    wake();
  }, { passive:true });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(mount);
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
    else if (frame) { cancelAnimationFrame(frame); frame = 0; }
  }, { threshold:0.02 });
  intersectionObserver.observe(mount);

  const onVisibility = () => {
    if (!document.hidden) wake();
    else if (frame) { cancelAnimationFrame(frame); frame = 0; }
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", () => {
    alive = false;
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
  }, { once:true });

  seedParticles();
  resize();
})();
