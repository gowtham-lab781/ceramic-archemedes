(() => {
  "use strict";

  const GAME_WIDTH = 960;
  const GAME_HEIGHT = 540;
  const STEP_SECONDS = 1 / 60;
  const MAX_FRAME_SECONDS = 0.1;
  const MAX_PIXEL_RATIO = 2;

  const canvas = document.getElementById("game-canvas");
  const context = canvas.getContext("2d", { alpha: false });
  const sceneCanvas = document.createElement("canvas");
  sceneCanvas.width = GAME_WIDTH;
  sceneCanvas.height = GAME_HEIGHT;
  const sceneContext = sceneCanvas.getContext("2d", { alpha: false });

  if (!context || !sceneContext) {
    throw new Error("Unable to create the game canvas rendering context.");
  }

  let previousTime = 0;
  let accumulator = 0;
  let animationFrame = 0;
  let resizeFrame = 0;
  let gameTime = 0;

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

  function drawEnvironment(scene) {
    const wall = scene.createLinearGradient(0, 60, 0, 440);
    wall.addColorStop(0, "#593b35");
    wall.addColorStop(0.52, "#875345");
    wall.addColorStop(1, "#49322f");
    scene.fillStyle = wall;
    scene.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const ceiling = scene.createLinearGradient(0, 0, 0, 94);
    ceiling.addColorStop(0, "#111b23");
    ceiling.addColorStop(1, "#29343a");
    scene.fillStyle = ceiling;
    scene.fillRect(0, 0, GAME_WIDTH, 86);
    scene.fillStyle = "#182329";
    scene.fillRect(0, 0, GAME_WIDTH, 13);

    scene.fillStyle = "#372b2c";
    scene.fillRect(26, 76, 908, 368);
    scene.fillStyle = wall;
    scene.fillRect(36, 82, 888, 350);

    for (let row = 0; row < 8; row += 1) {
      const y = 94 + row * 42;
      const offset = row % 2 ? 48 : 0;
      scene.strokeStyle = "rgba(36, 25, 27, 0.34)";
      scene.lineWidth = 2;
      scene.beginPath();
      scene.moveTo(37, y);
      scene.lineTo(923, y);
      scene.stroke();
      for (let x = 36 + offset; x < 930; x += 96) {
        scene.beginPath();
        scene.moveTo(x, y - 40);
        scene.lineTo(x, y);
        scene.stroke();
      }
    }

    const tileColors = ["#256b70", "#b26a43", "#d0a563", "#38636a"];
    for (let i = 0; i < 10; i += 1) {
      const x = 58 + i * 86;
      const color = tileColors[i % tileColors.length];
      scene.fillStyle = "#392b2b";
      scene.fillRect(x, 109, 72, 76);
      scene.fillStyle = color;
      scene.fillRect(x + 4, 113, 64, 68);
      scene.strokeStyle = "rgba(244, 202, 139, 0.64)";
      scene.lineWidth = 1.5;
      scene.strokeRect(x + 9, 118, 54, 58);
      scene.beginPath();
      scene.arc(x + 36, 147, 15, 0, Math.PI * 2);
      scene.stroke();
      scene.beginPath();
      scene.moveTo(x + 36, 128);
      scene.lineTo(x + 36, 166);
      scene.moveTo(x + 17, 147);
      scene.lineTo(x + 55, 147);
      scene.stroke();
      scene.fillStyle = "#f0c77c";
      scene.beginPath();
      scene.arc(x + 36, 147, 3, 0, Math.PI * 2);
      scene.fill();
    }

    scene.fillStyle = "#372a29";
    scene.fillRect(48, 203, 202, 228);
    scene.fillStyle = "#a86e4c";
    scene.fillRect(55, 208, 188, 219);
    scene.fillStyle = "#49332e";
    scene.fillRect(69, 222, 160, 205);
    scene.fillStyle = "#c18a57";
    scene.fillRect(74, 226, 150, 195);
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const y = 288 + shelf * 56;
      scene.fillStyle = "#714632";
      scene.fillRect(77, y, 143, 7);
      scene.fillStyle = "#d09b61";
      scene.fillRect(77, y, 143, 2);
    }

    drawPot(scene, 108, 281, 0.63, "#c77e4b");
    drawPot(scene, 173, 281, 0.5, "#3c7777");
    drawPot(scene, 126, 337, 0.45, "#d5a160");
    drawPot(scene, 189, 337, 0.67, "#985b3e");
    drawPot(scene, 110, 393, 0.48, "#3d7775");
    drawPot(scene, 173, 393, 0.55, "#c98a50");

    scene.fillStyle = "#392c2b";
    scene.fillRect(723, 57, 178, 142);
    scene.fillStyle = "#b88055";
    scene.fillRect(731, 63, 162, 127);
    scene.fillStyle = "#4c382e";
    scene.fillRect(742, 74, 140, 103);
    const water = scene.createLinearGradient(0, 112, 0, 174);
    water.addColorStop(0, "#5eb4a8");
    water.addColorStop(0.2, "#2c827e");
    water.addColorStop(1, "#174c57");
    scene.fillStyle = water;
    scene.fillRect(748, 117, 128, 52);
    scene.fillStyle = "rgba(191, 237, 203, 0.7)";
    scene.fillRect(751, 119, 122, 2);
    scene.fillStyle = "#d9b477";
    scene.fillRect(735, 171, 154, 9);
    scene.fillRect(751, 86, 5, 28);
    scene.fillRect(868, 86, 5, 28);
    scene.fillStyle = "#dfbd81";
    scene.fillRect(735, 60, 154, 6);

    scene.fillStyle = "#876047";
    scene.fillRect(803, 190, 12, 57);
    scene.fillStyle = "#c39161";
    scene.fillRect(801, 190, 16, 5);
    scene.fillStyle = "#3e948b";
    scene.fillRect(807, 195, 4, 50);

    scene.fillStyle = "#312a2b";
    scene.beginPath();
    scene.moveTo(297, 430);
    scene.lineTo(311, 261);
    scene.quadraticCurveTo(322, 184, 398, 170);
    scene.lineTo(563, 170);
    scene.quadraticCurveTo(640, 185, 652, 261);
    scene.lineTo(668, 430);
    scene.closePath();
    scene.fill();

    const kiln = scene.createLinearGradient(303, 210, 662, 420);
    kiln.addColorStop(0, "#d29a5e");
    kiln.addColorStop(0.42, "#9d603e");
    kiln.addColorStop(1, "#623e34");
    scene.fillStyle = kiln;
    scene.beginPath();
    scene.moveTo(307, 426);
    scene.lineTo(320, 268);
    scene.quadraticCurveTo(331, 193, 401, 180);
    scene.lineTo(560, 180);
    scene.quadraticCurveTo(631, 193, 642, 268);
    scene.lineTo(658, 426);
    scene.closePath();
    scene.fill();
    scene.strokeStyle = "#e2b574";
    scene.lineWidth = 4;
    scene.stroke();

    scene.strokeStyle = "rgba(64, 39, 32, 0.72)";
    scene.lineWidth = 2;
    for (let y = 230; y < 407; y += 34) {
      const halfWidth = 128 + (y - 230) * 0.12;
      scene.beginPath();
      scene.moveTo(480 - halfWidth, y);
      scene.lineTo(480 + halfWidth, y);
      scene.stroke();
    }
    for (let row = 0; row < 5; row += 1) {
      const y = 244 + row * 34;
      const halfWidth = 118 + row * 6;
      const offset = row % 2 ? 24 : 0;
      for (let x = 480 - halfWidth + offset; x < 480 + halfWidth; x += 48) {
        scene.beginPath();
        scene.moveTo(x, y - 34);
        scene.lineTo(x, y);
        scene.stroke();
      }
    }

    scene.fillStyle = "#402d2a";
    scene.fillRect(452, 127, 56, 57);
    scene.fillStyle = "#bd8050";
    scene.fillRect(460, 137, 40, 48);
    scene.fillStyle = "#392c2a";
    scene.fillRect(467, 144, 26, 41);
    scene.fillStyle = "#2a2527";
    scene.fillRect(464, 185, 32, 14);
    scene.fillStyle = "#cc9255";
    scene.fillRect(456, 123, 48, 8);

    scene.fillStyle = "#674637";
    scene.beginPath();
    scene.moveTo(385, 426);
    scene.lineTo(385, 351);
    scene.quadraticCurveTo(385, 288, 480, 288);
    scene.quadraticCurveTo(575, 288, 575, 351);
    scene.lineTo(575, 426);
    scene.closePath();
    scene.fill();
    scene.fillStyle = "#171b1c";
    scene.beginPath();
    scene.moveTo(402, 426);
    scene.lineTo(402, 352);
    scene.quadraticCurveTo(402, 305, 480, 305);
    scene.quadraticCurveTo(558, 305, 558, 352);
    scene.lineTo(558, 426);
    scene.closePath();
    scene.fill();
    scene.fillStyle = "#d39a56";
    scene.fillRect(399, 421, 162, 8);
    scene.fillStyle = "#f0c47a";
    scene.fillRect(404, 421, 152, 2);

    scene.fillStyle = "#4b3730";
    scene.fillRect(296, 419, 372, 15);
    scene.fillStyle = "#c39a68";
    scene.fillRect(290, 430, 385, 14);
    scene.fillStyle = "#e2bd82";
    scene.fillRect(290, 430, 385, 3);
    for (let x = 306; x < 670; x += 52) {
      scene.strokeStyle = "rgba(71, 48, 39, 0.65)";
      scene.lineWidth = 1;
      scene.beginPath();
      scene.moveTo(x, 435);
      scene.lineTo(x - 5, 443);
      scene.stroke();
    }

    scene.fillStyle = "#573a32";
    scene.fillRect(48, 424, 238, 20);
    scene.fillStyle = "#c99a65";
    scene.fillRect(45, 438, 246, 13);
    scene.fillStyle = "#e0b779";
    scene.fillRect(45, 438, 246, 3);
    drawPot(scene, 119, 420, 0.73, "#3d7c78");
    drawPot(scene, 213, 421, 0.53, "#c17b48");

    scene.fillStyle = "#302a2a";
    scene.fillRect(676, 424, 244, 20);
    scene.fillStyle = "#c49663";
    scene.fillRect(670, 438, 250, 13);
    scene.fillStyle = "#dfb578";
    scene.fillRect(670, 438, 250, 3);
    drawPot(scene, 753, 421, 0.58, "#c17b48");
    drawPot(scene, 854, 421, 0.76, "#3c7774");

    const floor = scene.createLinearGradient(0, 444, 0, GAME_HEIGHT);
    floor.addColorStop(0, "#554038");
    floor.addColorStop(0.18, "#382f2f");
    floor.addColorStop(1, "#202b2d");
    scene.fillStyle = floor;
    scene.fillRect(0, 444, GAME_WIDTH, 96);
    scene.fillStyle = "#75604d";
    scene.fillRect(0, 447, GAME_WIDTH, 3);

    scene.fillStyle = "#162d32";
    scene.fillRect(0, 482, GAME_WIDTH, 39);
    scene.fillStyle = "#347b78";
    scene.fillRect(0, 484, GAME_WIDTH, 2);
    scene.fillStyle = "rgba(147, 214, 188, 0.52)";
    for (let x = 18; x < GAME_WIDTH; x += 88) {
      scene.fillRect(x, 490, 38, 2);
      scene.fillRect(x + 28, 503, 26, 1);
    }
    scene.fillStyle = "#c09461";
    scene.fillRect(0, 476, GAME_WIDTH, 6);
    scene.fillStyle = "#e1b779";
    scene.fillRect(0, 476, GAME_WIDTH, 2);
    scene.fillStyle = "#40332f";
    scene.fillRect(0, 521, GAME_WIDTH, 19);

    scene.fillStyle = "#202c30";
    scene.fillRect(38, 68, 242, 34);
    scene.strokeStyle = "#c99c62";
    scene.lineWidth = 1;
    scene.strokeRect(43, 73, 232, 24);
    scene.fillStyle = "#f0d39b";
    scene.textAlign = "left";
    scene.textBaseline = "middle";
    scene.font = "600 13px system-ui, sans-serif";
    scene.fillText("THE ANCIENT FIRING CHAMBER", 55, 85);

    const vignette = scene.createRadialGradient(480, 278, 180, 480, 278, 680);
    vignette.addColorStop(0, "rgba(9, 14, 17, 0)");
    vignette.addColorStop(1, "rgba(9, 14, 17, 0.5)");
    scene.fillStyle = vignette;
    scene.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  function drawPot(scene, centerX, baseY, scale, color) {
    scene.save();
    scene.translate(centerX, baseY);
    scene.scale(scale, scale);
    scene.fillStyle = "#392c29";
    scene.beginPath();
    scene.moveTo(-20, 0);
    scene.quadraticCurveTo(-31, -23, -22, -46);
    scene.quadraticCurveTo(-16, -58, -9, -60);
    scene.lineTo(-8, -69);
    scene.lineTo(8, -69);
    scene.lineTo(9, -60);
    scene.quadraticCurveTo(16, -58, 22, -46);
    scene.quadraticCurveTo(31, -23, 20, 0);
    scene.closePath();
    scene.fill();
    const glaze = scene.createLinearGradient(-24, -45, 22, -14);
    glaze.addColorStop(0, color);
    glaze.addColorStop(0.48, "#e0b274");
    glaze.addColorStop(1, color);
    scene.fillStyle = glaze;
    scene.beginPath();
    scene.moveTo(-17, -3);
    scene.quadraticCurveTo(-27, -25, -19, -43);
    scene.quadraticCurveTo(-14, -53, -7, -56);
    scene.lineTo(-7, -65);
    scene.lineTo(7, -65);
    scene.lineTo(7, -56);
    scene.quadraticCurveTo(14, -53, 19, -43);
    scene.quadraticCurveTo(27, -25, 17, -3);
    scene.closePath();
    scene.fill();
    scene.fillStyle = "#684432";
    scene.fillRect(-9, -68, 18, 5);
    scene.fillStyle = "#f0c889";
    scene.fillRect(-9, -68, 18, 2);
    scene.fillStyle = "rgba(255, 227, 170, 0.44)";
    scene.fillRect(-15, -47, 3, 21);
    scene.restore();
  }

  drawEnvironment(sceneContext);

  function update(deltaSeconds) {
    gameTime += deltaSeconds;
  }

  function render() {
    context.drawImage(sceneCanvas, 0, 0);

    const flicker = 0.88 + Math.sin(gameTime * 5.2) * 0.06
      + Math.sin(gameTime * 9.1) * 0.035;
    const glow = context.createRadialGradient(480, 382, 12, 480, 382, 115);
    glow.addColorStop(0, `rgba(255, 147, 55, ${0.23 * flicker})`);
    glow.addColorStop(1, "rgba(255, 111, 34, 0)");
    context.fillStyle = glow;
    context.fillRect(365, 270, 230, 160);

    context.save();
    context.globalAlpha = flicker;
    context.fillStyle = "#f5a447";
    context.beginPath();
    context.moveTo(439, 420);
    context.quadraticCurveTo(421, 390 + Math.sin(gameTime * 6) * 6, 445, 369);
    context.quadraticCurveTo(444, 392, 458, 397);
    context.quadraticCurveTo(467, 376 + Math.sin(gameTime * 7) * 5, 477, 352);
    context.quadraticCurveTo(494, 382, 486, 399);
    context.quadraticCurveTo(506, 388, 515, 372);
    context.quadraticCurveTo(534, 404, 516, 420);
    context.closePath();
    context.fill();
    context.fillStyle = "#ffe49a";
    context.beginPath();
    context.moveTo(454, 421);
    context.quadraticCurveTo(448, 401, 464, 385);
    context.quadraticCurveTo(469, 404, 480, 406);
    context.quadraticCurveTo(489, 394, 495, 388);
    context.quadraticCurveTo(506, 411, 493, 421);
    context.closePath();
    context.fill();
    context.restore();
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