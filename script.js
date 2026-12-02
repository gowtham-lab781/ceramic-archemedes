(() => {
  "use strict";

  const GAME_WIDTH = 960;
  const GAME_HEIGHT = 540;
  const STEP_SECONDS = 1 / 60;
  const MAX_FRAME_SECONDS = 0.1;
  const MAX_PIXEL_RATIO = 2;

  const canvas = document.getElementById("game-canvas");
  const context = canvas.getContext("2d", { alpha: false });

  if (!context) {
    throw new Error("Unable to create the game canvas rendering context.");
  }

  let previousTime = 0;
  let accumulator = 0;
  let animationFrame = 0;
  let resizeFrame = 0;

  function resizeCanvas() {
    resizeFrame = 0;
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const pixelWidth = Math.max(1, Math.round(bounds.width * pixelRatio));
    const pixelHeight = Math.max(1, Math.round(bounds.height * pixelRatio));

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    context.setTransform(
      pixelWidth / GAME_WIDTH,
      0,
      0,
      pixelHeight / GAME_HEIGHT,
      0,
      0
    );
  }

  function scheduleResize() {
    if (!resizeFrame) {
      resizeFrame = window.requestAnimationFrame(resizeCanvas);
    }
  }

  function update(_deltaSeconds) {
    // Add game simulation here.
  }

  function render() {
    context.fillStyle = "#10151c";
    context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    context.fillStyle = "#dce6f2";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "600 28px system-ui, sans-serif";
    context.fillText("Game canvas ready", GAME_WIDTH / 2, GAME_HEIGHT / 2);
  }

  function gameLoop(timestamp) {
    animationFrame = 0;
    const elapsed = previousTime
      ? Math.min((timestamp - previousTime) / 1000, MAX_FRAME_SECONDS)
      : 0;
    previousTime = timestamp;
    accumulator += elapsed;

    while (accumulator >= STEP_SECONDS) {
      update(STEP_SECONDS);
      accumulator -= STEP_SECONDS;
    }

    render();
    animationFrame = window.requestAnimationFrame(gameLoop);
  }

  function start() {
    resizeCanvas();
    previousTime = 0;
    accumulator = 0;
    if (!animationFrame) {
      animationFrame = window.requestAnimationFrame(gameLoop);
    }
  }

  function stop() {
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
    previousTime = 0;
    accumulator = 0;
  }

  window.addEventListener("resize", scheduleResize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  start();
})();