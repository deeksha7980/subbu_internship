"use strict";

(() => {
  const canvas = document.getElementById("particle-canvas");
  const context = canvas.getContext("2d", { alpha: false });
  const pointer = { x: 0, y: 0, active: false };
  const particles = [];
  const ripples = [];

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let particleTarget = 0;
  let animationFrame = 0;

  class Particle {
    constructor() {
      this.reset(true);
    }

    reset(randomPosition = false) {
      this.x = randomPosition ? Math.random() * width : width + 20;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.38;
      this.vy = (Math.random() - 0.5) * 0.38;
      this.radius = 1.2 + Math.random() * 1.9;
      this.phase = Math.random() * Math.PI * 2;
    }

    update(time) {
      const dx = pointer.x - this.x;
      const dy = pointer.y - this.y;
      const distance = Math.hypot(dx, dy);

      if (pointer.active && distance < 160) {
        const force = (1 - distance / 160) * 0.018;
        this.vx += dx * force;
        this.vy += dy * force;
      }

      this.vx += Math.sin(time * 0.00035 + this.phase) * 0.002;
      this.vy += Math.cos(time * 0.0003 + this.phase) * 0.002;
      this.vx *= 0.985;
      this.vy *= 0.985;
      this.x += this.vx;
      this.y += this.vy;

      if (this.x < -24) this.x = width + 24;
      if (this.x > width + 24) this.x = -24;
      if (this.y < -24) this.y = height + 24;
      if (this.y > height + 24) this.y = -24;
    }

    draw(time) {
      const glow = 0.55 + Math.sin(time * 0.0012 + this.phase) * 0.22;
      const hue = 205 + Math.sin(time * 0.00025 + this.phase) * 22;

      context.beginPath();
      context.fillStyle = `hsla(${hue}, 100%, 72%, ${0.72 + glow * 0.2})`;
      context.shadowColor = `hsla(${hue}, 100%, 62%, 0.82)`;
      context.shadowBlur = 16;
      context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
    }
  }

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    particleTarget = Math.round(Math.min(118, Math.max(48, (width * height) / 14500)));

    while (particles.length < particleTarget) {
      particles.push(new Particle());
    }

    particles.length = particleTarget;
  }

  function drawConnections(time) {
    const maxDistance = Math.min(145, Math.max(105, width / 11));

    for (let a = 0; a < particles.length; a += 1) {
      for (let b = a + 1; b < particles.length; b += 1) {
        const first = particles[a];
        const second = particles[b];
        const dx = first.x - second.x;
        const dy = first.y - second.y;
        const distance = Math.hypot(dx, dy);

        if (distance < maxDistance) {
          const opacity = (1 - distance / maxDistance) * 0.34;
          const hue = 204 + Math.sin(time * 0.00022 + a) * 18;
          context.beginPath();
          context.strokeStyle = `hsla(${hue}, 100%, 68%, ${opacity})`;
          context.lineWidth = 0.72;
          context.shadowColor = `hsla(${hue}, 100%, 62%, ${opacity})`;
          context.shadowBlur = 10;
          context.moveTo(first.x, first.y);
          context.lineTo(second.x, second.y);
          context.stroke();
          context.shadowBlur = 0;
        }
      }
    }
  }

  function drawRipples() {
    for (let index = ripples.length - 1; index >= 0; index -= 1) {
      const ripple = ripples[index];
      ripple.radius += 3.2;
      ripple.opacity *= 0.94;

      context.beginPath();
      context.strokeStyle = `rgba(128, 221, 255, ${ripple.opacity})`;
      context.lineWidth = 1.4;
      context.shadowColor = `rgba(88, 166, 255, ${ripple.opacity})`;
      context.shadowBlur = 18;
      context.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
      context.stroke();
      context.shadowBlur = 0;

      if (ripple.opacity < 0.02) {
        ripples.splice(index, 1);
      }
    }
  }

  function animate(time) {
    context.fillStyle = "#0d1117";
    context.fillRect(0, 0, width, height);

    particles.forEach((particle) => particle.update(time));
    drawConnections(time);
    particles.forEach((particle) => particle.draw(time));
    drawRipples();

    animationFrame = window.requestAnimationFrame(animate);
  }

  function updatePointer(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  }

  function releasePointer() {
    pointer.active = false;
  }

  function createRipple(event) {
    ripples.push({
      x: event.clientX,
      y: event.clientY,
      radius: 4,
      opacity: 0.52,
    });
  }

  function initParticles() {
    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", updatePointer, { passive: true });
    window.addEventListener("pointerleave", releasePointer, { passive: true });
    window.addEventListener("click", createRipple);
    animationFrame = window.requestAnimationFrame(animate);
  }

  window.addEventListener("beforeunload", () => {
    window.cancelAnimationFrame(animationFrame);
  });

  initParticles();
})();
