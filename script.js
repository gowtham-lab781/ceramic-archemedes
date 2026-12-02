(() => {
  "use strict";

  const GAME_WIDTH = 960;
  const GAME_HEIGHT = 540;
  const STEP_SECONDS = 1 / 60;
  const MAX_FRAME_SECONDS = 0.1;
  const MAX_PIXEL_RATIO = 2;
  const MOVE_SPEED = 175;
  const PARCEL_TRAVEL_SECONDS = 1.5;
  const MAX_WATER_PARCELS = 5;
  const CRACK_COLLISION_RADIUS = 13;
  const PROGRESS_STORAGE_KEY = "ceramic-archemedes-unlocked-level";
  const LEVELS = [
    {
      name: "Kiln's First Flow",
      objective: "Fill the upper cistern to 100%.",
      difficulty: "EASY",
      difficultyRank: 1,
      initialWater: 0.2,
      targetWater: 1,
      parcelSpawnInterval: 0.7,
      parcelWaterAmount: 0.04,
      crackWarningSeconds: 2.8,
      crackActiveSeconds: 2.2,
      crackCooldownSeconds: 4.2,
      thermalCracksEnabled: false,
      unlockCondition: "Available from the start"
    },
    {
      name: "Glazed Aqueduct",
      objective: "Raise the cistern to 90%.",
      difficulty: "MODERATE",
      difficultyRank: 2,
      initialWater: 0.1,
      targetWater: 0.9,
      parcelSpawnInterval: 0.65,
      parcelWaterAmount: 0.04,
      crackWarningSeconds: 2.4,
      crackActiveSeconds: 2.8,
      crackCooldownSeconds: 3.8,
      thermalCracksEnabled: true,
      thermalCrackMotionAmplitude: 8,
      thermalCrackMotionSpeed: 2.4,
      spotlightHalfAngle: 0.19,
      spotlightDarkness: 0.78,
      spotlightSweepSpeed: 0.48,
      spotlightSweepAmplitude: 0.95,
      pumpWindowPeriod: 6.2,
      pumpWindowDuration: 2.6,
      highPressure: true,
      unlockCondition: "Complete Kiln's First Flow"
    },
    {
      name: "Emberheart Reservoir",
      objective: "Fill the cistern to the brim.",
      difficulty: "HARD",
      difficultyRank: 3,
      initialWater: 0,
      targetWater: 1,
      parcelSpawnInterval: 0.45,
      parcelWaterAmount: 0.05,
      crackWarningSeconds: 2,
      crackActiveSeconds: 3.8,
      crackCooldownSeconds: 2.2,
      thermalCracksEnabled: true,
      thermalCrackMotionAmplitude: 10,
      thermalCrackMotionSpeed: 3.4,
      spotlightHalfAngle: 0.17,
      spotlightDarkness: 0.81,
      spotlightSweepSpeed: 0.65,
      spotlightSweepAmplitude: 1.1,
      pumpWindowPeriod: 5.8,
      pumpWindowDuration: 2.1,
      unlockCondition: "Complete Glazed Aqueduct"
    }
  ];

  const canvas = document.getElementById("game-canvas");
  const context = canvas.getContext("2d", { alpha: false });
  const sceneCanvas = document.createElement("canvas");
  sceneCanvas.width = GAME_WIDTH;
  sceneCanvas.height = GAME_HEIGHT;
  const sceneContext = sceneCanvas.getContext("2d", { alpha: false });
  const lightingCanvas = document.createElement("canvas");
  lightingCanvas.width = GAME_WIDTH;
  lightingCanvas.height = GAME_HEIGHT;
  const lightingContext = lightingCanvas.getContext("2d");
  const levelThreeSceneCanvas = document.createElement("canvas");
  levelThreeSceneCanvas.width = GAME_WIDTH;
  levelThreeSceneCanvas.height = GAME_HEIGHT;
  const levelThreeSceneContext = levelThreeSceneCanvas.getContext("2d", { alpha: false });

  if (!context || !sceneContext || !lightingContext || !levelThreeSceneContext) {
    throw new Error("Unable to create the game canvas rendering context.");
  }

  let previousTime = 0;
  let accumulator = 0;
  let animationFrame = 0;
  let resizeFrame = 0;
  let gameTime = 0;
  let playerMoving = false;
  const pressedKeys = new Set();
  const player = {
    x: 275,
    y: 469,
    facing: 1,
    walkCycle: 0,
    interactionTime: 0,
    interactionDuration: 0.72,
    interaction: null,
    heatFlash: 0
  };
  const interactionStations = [
    { x: 260, y: 469, label: "Shape clay" },
    { x: 480, y: 469, label: "Tend the kiln" }
  ];
  const pump = {
    rotation: 0,
    direction: 0,
    length: 235,
    x: 708,
    y: 470,
    angle: Math.atan2(-214, 98)
  };
  const levelThreePumps = [
    {
      x: 100,
      y: 455,
      length: 200,
      angle: -0.32,
      rotation: 0,
      direction: 0,
      outletBounds: { left: 279, top: 306, right: 301, bottom: 400 },
      destinationBounds: { left: 279, top: 306, right: 301, bottom: 328 }
    },
    {
      x: 290,
      y: 317,
      length: 200,
      angle: -0.32,
      rotation: 0,
      direction: 0,
      outletBounds: { left: 469, top: 168, right: 491, bottom: 262 },
      destinationBounds: { left: 469, top: 168, right: 491, bottom: 190 }
    },
    {
      x: 480,
      y: 179,
      length: 200,
      angle: -0.32,
      rotation: 0,
      direction: 0,
      outletBounds: { left: 659, top: 30, right: 681, bottom: 124 },
      destinationBounds: { left: 659, top: 30, right: 681, bottom: 52 }
    }
  ];
  const platforms = [
    { left: 45, top: 438, right: 920, bottom: 476 }
  ];
  const levelThreePlatforms = [
    { left: 45, top: 438, right: 920, bottom: 476 },
    { left: 300, top: 315, right: 350, bottom: 455 },
    { left: 255, top: 315, right: 550, bottom: 343 },
    { left: 500, top: 177, right: 550, bottom: 319 },
    { left: 450, top: 177, right: 740, bottom: 205 },
    { left: 690, top: 50, right: 740, bottom: 181 },
    { left: 640, top: 50, right: 850, bottom: 78 }
  ];
  const levelThreeColliders = [
    { left: 46, top: 397, right: 86, bottom: 455 },
    { left: 265, top: 294, right: 279, bottom: 317 },
    { left: 307, top: 294, right: 315, bottom: 317 },
    { left: 455, top: 154, right: 469, bottom: 179 },
    { left: 491, top: 154, right: 499, bottom: 179 },
    { left: 650, top: 26, right: 665, bottom: 42 },
    { left: 790, top: 26, right: 805, bottom: 135 }
  ];
  const thermalCrackPoints = [
    { x: 45, y: 462 },
    { x: 115, y: 453 },
    { x: 185, y: 467 },
    { x: 255, y: 455 },
    { x: 325, y: 469 },
    { x: 395, y: 456 },
    { x: 465, y: 466 },
    { x: 535, y: 453 },
    { x: 605, y: 468 },
    { x: 675, y: 455 },
    { x: 745, y: 469 },
    { x: 815, y: 456 },
    { x: 885, y: 467 },
    { x: 920, y: 459 }
  ];
  const environmentColliders = [
    { left: 48, top: 203, right: 250, bottom: 431 },
    { left: 297, top: 170, right: 402, bottom: 426 },
    { left: 558, top: 170, right: 668, bottom: 426 },
    { left: 402, top: 170, right: 558, bottom: 305 },
    { left: 97, top: 369, right: 141, bottom: 420 },
    { left: 196, top: 383, right: 230, bottom: 421 },
    { left: 740, top: 381, right: 766, bottom: 421 },
    { left: 834, top: 368, right: 874, bottom: 421 },
    { left: 723, top: 57, right: 901, bottom: 190 }
  ];
  const pumpOutletBounds = { left: 800, top: 181, right: 812, bottom: 256 };
  const cisternInletBounds = { left: 798, top: 171, right: 820, bottom: 190 };
  const PUMP_HALF_WIDTH = 18;
  const PUMP_OUTLET_LENGTH = 75;
  const waterParcels = [];
  const levelThreeStores = [1, 0, 0];
  const levelThreeSpawnTimers = [0, 0, 0];
  let parcelSpawnTimer = 0;
  let reservoirLevel = LEVELS[0].initialWater;
  let reservoirRipple = 0;
  let thermalHazardState = "inactive";
  let currentLevelIndex = 0;
  let unlockedLevelCount = loadUnlockedLevelCount();
  let selectedLevelIndex = unlockedLevelCount - 1;
  let gameScreen = "levelSelect";
  let returnToGame = false;
  let levelOneTutorialStep = 0;
  let lastClockwisePumpInput = false;
  let pumpEngagedWindow = -1;
  let selectedPumpIndex = 0;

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
    scene.fillStyle = "#193336";
    scene.fillRect(748, 117, 128, 52);
    scene.strokeStyle = "rgba(191, 237, 203, 0.28)";
    scene.lineWidth = 1;
    scene.strokeRect(748.5, 117.5, 127, 51);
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

  function drawLevelThreeEnvironment(scene) {
    const wall = scene.createLinearGradient(0, 40, 0, 455);
    wall.addColorStop(0, "#26363a");
    wall.addColorStop(0.52, "#69453f");
    wall.addColorStop(1, "#382d2d");
    scene.fillStyle = wall;
    scene.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    scene.fillStyle = "#141e24";
    scene.fillRect(0, 0, GAME_WIDTH, 54);
    scene.fillStyle = "#29343a";
    scene.fillRect(0, 50, GAME_WIDTH, 8);

    for (let row = 0; row < 10; row += 1) {
      const y = 68 + row * 39;
      const offset = row % 2 ? 38 : 0;
      scene.strokeStyle = "rgba(25, 24, 27, 0.42)";
      scene.lineWidth = 2;
      scene.beginPath();
      scene.moveTo(0, y);
      scene.lineTo(GAME_WIDTH, y);
      scene.stroke();
      for (let x = offset; x < GAME_WIDTH; x += 78) {
        scene.beginPath();
        scene.moveTo(x, y - 37);
        scene.lineTo(x, y);
        scene.stroke();
      }
    }

    const chambers = [
      { x: 25, y: 318, width: 230, height: 132, label: "LOWER VAULT" },
      { x: 218, y: 180, width: 245, height: 140, label: "MIDDLE GALLERY" },
      { x: 410, y: 43, width: 248, height: 140, label: "UPPER KILN" }
    ];
    for (const chamber of chambers) {
      scene.fillStyle = "#342c2c";
      scene.beginPath();
      scene.moveTo(chamber.x, chamber.y + chamber.height);
      scene.lineTo(chamber.x, chamber.y + 32);
      scene.quadraticCurveTo(chamber.x, chamber.y, chamber.x + chamber.width / 2, chamber.y);
      scene.quadraticCurveTo(chamber.x + chamber.width, chamber.y, chamber.x + chamber.width, chamber.y + 32);
      scene.lineTo(chamber.x + chamber.width, chamber.y + chamber.height);
      scene.closePath();
      scene.fill();
      scene.strokeStyle = "#b68a58";
      scene.lineWidth = 5;
      scene.stroke();
      scene.fillStyle = "rgba(27, 35, 36, 0.82)";
      scene.fillRect(chamber.x + 12, chamber.y + 24, chamber.width - 24, chamber.height - 24);
      scene.fillStyle = "#d1a96e";
      scene.textAlign = "center";
      scene.textBaseline = "middle";
      scene.font = "700 8px system-ui, sans-serif";
      scene.fillText(chamber.label, chamber.x + chamber.width / 2, chamber.y + 18);
    }

    scene.lineCap = "round";
    for (const pipe of [
      { x: 290, top: 317, bottom: 392 },
      { x: 480, top: 179, bottom: 254 },
      { x: 670, top: 41, bottom: 116 }
    ]) {
      scene.strokeStyle = "#342d29";
      scene.lineWidth = 12;
      scene.beginPath();
      scene.moveTo(pipe.x, pipe.bottom);
      scene.lineTo(pipe.x, pipe.top);
      scene.stroke();
      scene.strokeStyle = "#bd925e";
      scene.lineWidth = 7;
      scene.stroke();
      scene.strokeStyle = "rgba(241, 199, 128, 0.8)";
      scene.lineWidth = 1.5;
      scene.stroke();
    }

    function drawPlatform(x, y, width) {
      scene.fillStyle = "#302c2c";
      scene.fillRect(x, y, width, 20);
      scene.fillStyle = "#8b7058";
      scene.fillRect(x - 4, y + 7, width + 8, 14);
      scene.fillStyle = "#dfb779";
      scene.fillRect(x - 4, y + 7, width + 8, 3);
      scene.fillStyle = "rgba(40, 31, 30, 0.7)";
      for (let seam = x + 24; seam < x + width; seam += 42) {
        scene.fillRect(seam, y + 12, 2, 8);
      }
    }

    function drawStairs(x, y) {
      for (let step = 0; step < 8; step += 1) {
        const stepX = x + step * 7;
        const stepY = y - step * 15;
        scene.fillStyle = "#493832";
        scene.fillRect(stepX, stepY, 20, 17);
        scene.fillStyle = "#bc9566";
        scene.fillRect(stepX, stepY, 20, 3);
      }
    }

    drawStairs(294, 440);
    drawStairs(494, 302);
    drawStairs(684, 164);
    drawPlatform(40, 455, 880);
    drawPlatform(255, 315, 295);
    drawPlatform(450, 177, 290);
    drawPlatform(640, 50, 210);

    scene.fillStyle = "#252f30";
    scene.fillRect(51, 396, 62, 59);
    scene.fillStyle = "#c09461";
    scene.fillRect(49, 396, 66, 5);
    scene.strokeStyle = "#e0b779";
    scene.lineWidth = 2;
    scene.strokeRect(51, 396, 62, 59);

    for (const basin of [
      { x: 266, y: 292, width: 48, height: 38 },
      { x: 456, y: 154, width: 48, height: 36 }
    ]) {
      scene.fillStyle = "#263335";
      scene.fillRect(basin.x, basin.y, basin.width, basin.height);
      scene.fillStyle = "#a78050";
      scene.fillRect(basin.x - 3, basin.y, basin.width + 6, 4);
      scene.strokeStyle = "#d7b174";
      scene.lineWidth = 1.5;
      scene.strokeRect(basin.x, basin.y, basin.width, basin.height);
    }

    scene.fillStyle = "#242d30";
    scene.fillRect(644, 25, 151, 110);
    scene.fillStyle = "#9c774f";
    scene.fillRect(640, 25, 159, 7);
    scene.fillStyle = "#e1b779";
    scene.fillRect(644, 32, 151, 3);
    scene.strokeStyle = "#d5aa6b";
    scene.lineWidth = 2;
    scene.strokeRect(648, 39, 142, 91);
    scene.fillStyle = "#314348";
    scene.fillRect(655, 45, 128, 79);
    scene.fillStyle = "#e0b778";
    scene.fillRect(644, 126, 151, 7);

    scene.fillStyle = "#182c31";
    scene.fillRect(0, 480, GAME_WIDTH, 60);
    scene.fillStyle = "#367d7a";
    scene.fillRect(0, 482, GAME_WIDTH, 2);
    scene.fillStyle = "rgba(157, 221, 193, 0.55)";
    for (let x = 20; x < GAME_WIDTH; x += 84) {
      scene.fillRect(x, 493, 34, 2);
      scene.fillRect(x + 27, 508, 24, 1);
    }
    scene.fillStyle = "#6b594a";
    scene.fillRect(0, 474, GAME_WIDTH, 7);
    scene.fillStyle = "#e0b779";
    scene.fillRect(0, 474, GAME_WIDTH, 2);

    const vignette = scene.createRadialGradient(480, 270, 160, 480, 270, 690);
    vignette.addColorStop(0, "rgba(8, 12, 16, 0)");
    vignette.addColorStop(1, "rgba(8, 12, 16, 0.48)");
    scene.fillStyle = vignette;
    scene.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  drawLevelThreeEnvironment(levelThreeSceneContext);

  function getPlayerBounds(x = player.x, y = player.y) {
    return {
      left: x - 9,
      top: y - 48,
      right: x + 9,
      bottom: y - 1
    };
  }

  function getPumpForParcel(parcel) {
    return parcel.pumpIndex === undefined ? pump : levelThreePumps[parcel.pumpIndex];
  }

  function getControlledPump() {
    return currentLevelIndex === 2 ? levelThreePumps[selectedPumpIndex] : pump;
  }

  function getPlatformsForCurrentLevel() {
    return currentLevelIndex === 2 ? levelThreePlatforms : platforms;
  }

  function getEnvironmentCollidersForCurrentLevel() {
    return currentLevelIndex === 2 ? levelThreeColliders : environmentColliders;
  }

  function getWaterParcelPosition(parcel) {
    const parcelPump = getPumpForParcel(parcel);
    const distance = parcel.progress * (parcelPump.length + PUMP_OUTLET_LENGTH);
    const directionX = Math.cos(parcelPump.angle);
    const directionY = Math.sin(parcelPump.angle);
    const pumpEndX = parcelPump.x + directionX * parcelPump.length;
    const pumpEndY = parcelPump.y + directionY * parcelPump.length;

    if (distance <= parcelPump.length) {
      return {
        x: parcelPump.x + directionX * distance,
        y: parcelPump.y + directionY * distance,
        distance
      };
    }

    return {
      x: pumpEndX,
      y: pumpEndY - (distance - parcelPump.length),
      distance
    };
  }

  function getParcelBounds(parcel) {
    const position = getWaterParcelPosition(parcel);
    return {
      left: position.x - 5,
      top: position.y - 5,
      right: position.x + 5,
      bottom: position.y + 5
    };
  }

  function aabbIntersects(first, second) {
    return first.left < second.right
      && first.right > second.left
      && first.top < second.bottom
      && first.bottom > second.top;
  }

  function distanceSquaredToSegment(x, y, start, end) {
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const lengthSquared = deltaX * deltaX + deltaY * deltaY;
    const projection = Math.max(
      0,
      Math.min(1, ((x - start.x) * deltaX + (y - start.y) * deltaY) / lengthSquared)
    );
    const nearestX = start.x + projection * deltaX;
    const nearestY = start.y + projection * deltaY;
    const offsetX = x - nearestX;
    const offsetY = y - nearestY;
    return offsetX * offsetX + offsetY * offsetY;
  }

  function getThermalCrackPoint(index) {
    const point = thermalCrackPoints[index];
    const level = LEVELS[currentLevelIndex];
    if (!level.thermalCrackMotionAmplitude) {
      return point;
    }

    return {
      x: point.x,
      y: point.y + Math.sin(gameTime * level.thermalCrackMotionSpeed + index * 0.72)
        * level.thermalCrackMotionAmplitude
    };
  }

  function isPumpTimingWindowOpen(level) {
    if (!level.pumpWindowPeriod) {
      return true;
    }

    return gameTime % level.pumpWindowPeriod < level.pumpWindowDuration;
  }

  function distanceSquaredToThermalCrack(x, y) {
    let nearestDistance = Infinity;
    const footY = y - 2;

    for (let i = 0; i < thermalCrackPoints.length - 1; i += 1) {
      nearestDistance = Math.min(
        nearestDistance,
        distanceSquaredToSegment(
          x,
          footY,
          getThermalCrackPoint(i),
          getThermalCrackPoint(i + 1)
        )
      );
    }

    return nearestDistance;
  }

  function playerTouchesThermalCrack(x, y) {
    return distanceSquaredToThermalCrack(x, y)
      <= CRACK_COLLISION_RADIUS * CRACK_COLLISION_RADIUS;
  }

  function aabbIntersectsPump(bounds, pumpToTest = pump) {
    const directionX = Math.cos(pumpToTest.angle);
    const directionY = Math.sin(pumpToTest.angle);
    const normalX = -directionY;
    const normalY = directionX;
    const pumpCenterX = pumpToTest.x + directionX * pumpToTest.length / 2;
    const pumpCenterY = pumpToTest.y + directionY * pumpToTest.length / 2;
    const playerCenterX = (bounds.left + bounds.right) / 2;
    const playerCenterY = (bounds.top + bounds.bottom) / 2;
    const halfWidth = (bounds.right - bounds.left) / 2;
    const halfHeight = (bounds.bottom - bounds.top) / 2;
    const centerDeltaX = playerCenterX - pumpCenterX;
    const centerDeltaY = playerCenterY - pumpCenterY;
    const axes = [
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: directionX, y: directionY },
      { x: normalX, y: normalY }
    ];

    for (const axis of axes) {
      const distance = Math.abs(centerDeltaX * axis.x + centerDeltaY * axis.y);
      const playerRadius = halfWidth * Math.abs(axis.x) + halfHeight * Math.abs(axis.y);
      const pumpRadius = (pumpToTest.length / 2)
        * Math.abs(directionX * axis.x + directionY * axis.y)
        + PUMP_HALF_WIDTH
        * Math.abs(normalX * axis.x + normalY * axis.y);
      if (distance >= playerRadius + pumpRadius) {
        return false;
      }
    }

    return true;
  }

  function waterParcelIntersectsPump(parcel) {
    const position = getWaterParcelPosition(parcel);
    const parcelPump = getPumpForParcel(parcel);
    if (position.distance <= parcelPump.length) {
      return aabbIntersectsPump(getParcelBounds(parcel), parcelPump);
    }
    const outletBounds = parcel.pumpIndex === undefined
      ? pumpOutletBounds
      : parcelPump.outletBounds;
    return aabbIntersects(getParcelBounds(parcel), outletBounds);
  }

  function playerHasPlatformSupport(x, y) {
    const feet = {
      left: x - 9,
      top: y - 2,
      right: x + 9,
      bottom: y
    };
    return getPlatformsForCurrentLevel().some(platform =>
      feet.left >= platform.left
      && feet.right <= platform.right
      && feet.top >= platform.top
      && feet.bottom <= platform.bottom
    );
  }

  function playerCanOccupy(x, y) {
    const bounds = getPlayerBounds(x, y);
    const collidesWithSolid = !playerHasPlatformSupport(x, y)
      || getEnvironmentCollidersForCurrentLevel().some(object => aabbIntersects(bounds, object))
      || (currentLevelIndex === 2
        ? levelThreePumps.some(levelPump => aabbIntersectsPump(bounds, levelPump))
        : aabbIntersectsPump(bounds))
      || waterParcels.some(parcel => aabbIntersects(bounds, getParcelBounds(parcel)));

    if (collidesWithSolid) {
      return false;
    }

    if (
      thermalHazardState === "active"
      && playerTouchesThermalCrack(x, y)
    ) {
      const currentDistance = distanceSquaredToThermalCrack(player.x, player.y);
      const nextDistance = distanceSquaredToThermalCrack(x, y);
      return playerTouchesThermalCrack(player.x, player.y)
        && nextDistance > currentDistance;
    }

    return true;
  }

  function getNearbyStation() {
    if (currentLevelIndex === 2) {
      return null;
    }

    let nearest = null;
    let nearestDistance = Infinity;

    for (const station of interactionStations) {
      const distance = Math.hypot(player.x - station.x, player.y - station.y);
      if (distance < nearestDistance) {
        nearest = station;
        nearestDistance = distance;
      }
    }

    return nearestDistance <= 76 ? nearest : null;
  }

  function interact() {
    const station = getNearbyStation();
    if (!station) {
      return;
    }

    player.facing = station.x >= player.x ? 1 : -1;
    player.interaction = station;
    player.interactionTime = player.interactionDuration;
  }

  function loadUnlockedLevelCount() {
    try {
      const saved = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (saved === null) {
        return 1;
      }

      const parsed = Number(saved);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= LEVELS.length) {
        return parsed;
      }
      console.warn("Saved level progress was invalid; starting at Level 1.");
    } catch (error) {
      console.warn("Unable to read saved level progress.", error);
    }
    return 1;
  }

  function saveUnlockedLevelCount() {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, String(unlockedLevelCount));
    } catch (error) {
      console.warn("Unable to save level progress.", error);
    }
  }

  function startLevel(levelIndex) {
    if (levelIndex < 0 || levelIndex >= unlockedLevelCount) {
      return;
    }

    currentLevelIndex = levelIndex;
    selectedLevelIndex = levelIndex;
    const level = LEVELS[currentLevelIndex];
    reservoirLevel = level.initialWater;
    waterParcels.length = 0;
    parcelSpawnTimer = 0;
    levelThreeSpawnTimers.fill(0);
    levelThreeStores[0] = 1;
    levelThreeStores[1] = 0;
    levelThreeStores[2] = 0;
    reservoirRipple = 0;
    pump.rotation = 0;
    pump.direction = 0;
    selectedPumpIndex = 0;
    for (const levelPump of levelThreePumps) {
      levelPump.rotation = 0;
      levelPump.direction = 0;
    }
    player.x = 275;
    player.y = 469;
    player.facing = 1;
    player.walkCycle = 0;
    player.interactionTime = 0;
    player.interaction = null;
    player.heatFlash = 0;
    playerMoving = false;
    gameTime = 0;
    accumulator = 0;
    thermalHazardState = level.thermalCracksEnabled ? "warning" : "inactive";
    levelOneTutorialStep = 0;
    lastClockwisePumpInput = false;
    pumpEngagedWindow = -1;
    pressedKeys.clear();
    returnToGame = false;
    gameScreen = "playing";
  }

  function showLevelSelection(fromGame) {
    selectedLevelIndex = currentLevelIndex;
    returnToGame = fromGame;
    pressedKeys.clear();
    gameScreen = "levelSelect";
  }

  function completeCurrentLevel() {
    const newlyUnlockedCount = Math.min(LEVELS.length, currentLevelIndex + 2);
    if (newlyUnlockedCount > unlockedLevelCount) {
      unlockedLevelCount = newlyUnlockedCount;
      saveUnlockedLevelCount();
    }
    selectedLevelIndex = Math.min(currentLevelIndex + 1, unlockedLevelCount - 1);
    pressedKeys.clear();
    gameScreen = "levelComplete";
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (gameScreen !== "playing") {
      if (
        key === "arrowup" || key === "arrowdown"
        || key === "arrowleft" || key === "arrowright"
        || key === " " || key === "enter"
      ) {
        event.preventDefault();
      }
      if (event.repeat) {
        return;
      }

      if (gameScreen === "levelSelect") {
        if (key === "arrowleft" || key === "a" || key === "arrowup" || key === "w") {
          selectedLevelIndex = Math.max(0, selectedLevelIndex - 1);
        } else if (
          key === "arrowright" || key === "d" || key === "arrowdown" || key === "s"
        ) {
          selectedLevelIndex = Math.min(LEVELS.length - 1, selectedLevelIndex + 1);
        } else if (key === "enter" || key === " ") {
          startLevel(selectedLevelIndex);
        } else if (key === "escape" && returnToGame) {
          returnToGame = false;
          gameScreen = "playing";
        }
      } else if (gameScreen === "levelComplete") {
        if (key === "enter" || key === " ") {
          const nextLevelIndex = currentLevelIndex + 1;
          if (nextLevelIndex < unlockedLevelCount) {
            startLevel(nextLevelIndex);
          } else {
            showLevelSelection(false);
          }
        } else if (key === "escape" || key === "l") {
          showLevelSelection(false);
        }
      }
      return;
    }

    if (key === "escape" || key === "l") {
      if (!event.repeat) {
        showLevelSelection(true);
      }
      return;
    }

    if (
      currentLevelIndex === 2
      && (key === "1" || key === "2" || key === "3")
      && !event.repeat
    ) {
      selectedPumpIndex = Number(key) - 1;
      pressedKeys.delete("r");
      pressedKeys.delete("shift");
      lastClockwisePumpInput = false;
      return;
    }

    if (
      key === "arrowup" || key === "arrowdown"
      || key === "arrowleft" || key === "arrowright"
      || event.code === "Space"
    ) {
      event.preventDefault();
    }

    if (key === "e" || event.code === "Space") {
      if (!event.repeat) {
        interact();
      }
      return;
    }

    if (
      key === "w" || key === "a" || key === "s" || key === "d"
      || key.startsWith("arrow")
      || key === "r" || key === "shift"
    ) {
      pressedKeys.add(key);
    }
  }

  function handleKeyUp(event) {
    pressedKeys.delete(event.key.toLowerCase());
  }

  function update(deltaSeconds) {
    if (gameScreen !== "playing") {
      return;
    }

    const level = LEVELS[currentLevelIndex];
    gameTime += deltaSeconds;
    const pumpWindowOpen = isPumpTimingWindowOpen(level);
    const previousHazardState = thermalHazardState;
    if (level.thermalCracksEnabled) {
      const crackCycleSeconds =
        level.crackWarningSeconds + level.crackActiveSeconds + level.crackCooldownSeconds;
      const crackCycleTime = gameTime % crackCycleSeconds;
      thermalHazardState = crackCycleTime < level.crackWarningSeconds
        ? "warning"
        : crackCycleTime < level.crackWarningSeconds + level.crackActiveSeconds
          ? "active"
          : "cooldown";
    } else {
      thermalHazardState = "inactive";
    }
    if (
      thermalHazardState === "active"
      && previousHazardState !== "active"
      && playerTouchesThermalCrack(player.x, player.y)
    ) {
      player.heatFlash = 0.55;
    }
    player.heatFlash = Math.max(0, player.heatFlash - deltaSeconds);

    const controlledPump = getControlledPump();
    if (currentLevelIndex === 2) {
      for (let i = 0; i < levelThreePumps.length; i += 1) {
        if (i !== selectedPumpIndex) {
          levelThreePumps[i].direction = 0;
        }
      }
    }
    controlledPump.direction = pressedKeys.has("r")
      ? (pressedKeys.has("shift") ? -1 : 1)
      : 0;
    controlledPump.rotation = (controlledPump.rotation
      + controlledPump.direction * deltaSeconds * 2.8)
      % (Math.PI * 2);
    const clockwisePumpInput = controlledPump.direction === 1;
    const pumpWindowCycle = level.pumpWindowPeriod
      ? Math.floor(gameTime / level.pumpWindowPeriod)
      : 0;
    if (clockwisePumpInput && !lastClockwisePumpInput && pumpWindowOpen) {
      pumpEngagedWindow = pumpWindowCycle;
    }
    lastClockwisePumpInput = clockwisePumpInput;
    const pumpFlowActive = controlledPump.direction === 1
      && pumpWindowOpen
      && (!level.pumpWindowPeriod || pumpEngagedWindow === pumpWindowCycle);
    if (currentLevelIndex === 0) {
      if (controlledPump.direction === 1) {
        levelOneTutorialStep = 1;
      } else if (controlledPump.direction === -1) {
        levelOneTutorialStep = 2;
      }
    }

    if (currentLevelIndex === 2) {
      const nodeIndex = selectedPumpIndex;
      const activeParcelCount = waterParcels.filter(
        parcel => parcel.pumpIndex === nodeIndex
      ).length;
      if (
        pumpFlowActive
        && levelThreeStores[nodeIndex] > 0
        && reservoirLevel < level.targetWater
        && activeParcelCount < MAX_WATER_PARCELS
      ) {
        levelThreeSpawnTimers[nodeIndex] += deltaSeconds;
        if (levelThreeSpawnTimers[nodeIndex] >= level.parcelSpawnInterval) {
          const amount = Math.min(level.parcelWaterAmount, levelThreeStores[nodeIndex]);
          waterParcels.push({ progress: 0, pumpIndex: nodeIndex, amount });
          levelThreeStores[nodeIndex] = Math.max(0, levelThreeStores[nodeIndex] - amount);
          levelThreeSpawnTimers[nodeIndex] -= level.parcelSpawnInterval;
        }
      } else {
        levelThreeSpawnTimers[nodeIndex] = 0;
      }
    } else if (pumpFlowActive && reservoirLevel < level.targetWater) {
      if (waterParcels.length < MAX_WATER_PARCELS) {
        parcelSpawnTimer += deltaSeconds;
        if (parcelSpawnTimer >= level.parcelSpawnInterval) {
          waterParcels.push({ progress: 0 });
          parcelSpawnTimer -= level.parcelSpawnInterval;
        }
      } else {
        parcelSpawnTimer = Math.min(parcelSpawnTimer, level.parcelSpawnInterval);
      }
    } else {
      parcelSpawnTimer = 0;
    }

    for (let i = waterParcels.length - 1; i >= 0; i -= 1) {
      const parcel = waterParcels[i];
      const parcelPump = getPumpForParcel(parcel);
      const parcelIsSelected = currentLevelIndex !== 2
        || parcel.pumpIndex === selectedPumpIndex;
      const parcelDirection = !parcelIsSelected
        ? 0
        : parcelPump.direction === 1 && !pumpFlowActive
          ? 0
          : parcelPump.direction;
      const parcelFlowActive = parcelDirection === 1 && pumpFlowActive;
      let nextProgress = parcel.progress;
      if (parcelDirection === 1) {
        nextProgress += deltaSeconds / PARCEL_TRAVEL_SECONDS;
      } else if (parcelDirection === -1) {
        nextProgress -= deltaSeconds / PARCEL_TRAVEL_SECONDS;
      }

      if (nextProgress <= 0) {
        waterParcels.splice(i, 1);
        continue;
      }

      const nextParcel = { ...parcel, progress: nextProgress };
      if (waterParcelIntersectsPump(nextParcel)) {
        parcel.progress = nextProgress;
      }

      const destinationBounds = currentLevelIndex === 2
        ? parcelPump.destinationBounds
        : cisternInletBounds;
      if (
        parcelFlowActive
        && reservoirLevel < level.targetWater
        && aabbIntersects(getParcelBounds(parcel), destinationBounds)
      ) {
        if (currentLevelIndex === 2 && parcel.pumpIndex < levelThreePumps.length - 1) {
          levelThreeStores[parcel.pumpIndex + 1] = Math.min(
            1,
            levelThreeStores[parcel.pumpIndex + 1] + parcel.amount
          );
        } else {
          reservoirLevel = Math.min(
            level.targetWater,
            reservoirLevel + (parcel.amount || level.parcelWaterAmount)
          );
          reservoirRipple = 0.55;
        }
        waterParcels.splice(i, 1);
      }
    }
    reservoirRipple = Math.max(0, reservoirRipple - deltaSeconds);

    const horizontal =
      Number(pressedKeys.has("d") || pressedKeys.has("arrowright"))
      - Number(pressedKeys.has("a") || pressedKeys.has("arrowleft"));
    const vertical =
      Number(pressedKeys.has("s") || pressedKeys.has("arrowdown"))
      - Number(pressedKeys.has("w") || pressedKeys.has("arrowup"));
    const length = Math.hypot(horizontal, vertical) || 1;
    const moving = horizontal !== 0 || vertical !== 0;
    let moved = false;

    if (moving) {
      if (horizontal !== 0) {
        const nextX = Math.max(
          54,
          Math.min(911, player.x + (horizontal / length) * MOVE_SPEED * deltaSeconds)
        );
        if (playerCanOccupy(nextX, player.y)) {
          player.x = nextX;
          moved = true;
        } else if (
          thermalHazardState === "active"
          && playerTouchesThermalCrack(nextX, player.y)
        ) {
          player.heatFlash = Math.max(player.heatFlash, 0.18);
        }
      }

      if (vertical !== 0) {
        const minimumPlayerY = currentLevelIndex === 2 ? 55 : 438;
        const nextY = Math.max(
          minimumPlayerY,
          Math.min(474, player.y + (vertical / length) * MOVE_SPEED * deltaSeconds)
        );
        if (playerCanOccupy(player.x, nextY)) {
          player.y = nextY;
          moved = true;
        } else if (
          thermalHazardState === "active"
          && playerTouchesThermalCrack(player.x, nextY)
        ) {
          player.heatFlash = Math.max(player.heatFlash, 0.18);
        }
      }
      if (horizontal !== 0) {
        player.facing = Math.sign(horizontal);
      }
      if (moved) {
        player.walkCycle += deltaSeconds * 11;
        player.interactionTime = 0;
        player.interaction = null;
      } else {
        player.walkCycle *= Math.max(0, 1 - deltaSeconds * 8);
      }
    } else {
      player.walkCycle *= Math.max(0, 1 - deltaSeconds * 8);
    }
    playerMoving = moved;

    if (player.interactionTime > 0) {
      player.interactionTime = Math.max(0, player.interactionTime - deltaSeconds);
      if (player.interactionTime === 0) {
        player.interaction = null;
      }
    }

    if (reservoirLevel >= level.targetWater) {
      completeCurrentLevel();
    }
  }

  function drawReservoir() {
    const levelThree = currentLevelIndex === 2;
    const left = levelThree ? 648 : 749;
    const right = levelThree ? 790 : 875;
    const top = levelThree ? 40 : 118;
    const bottom = levelThree ? 130 : 168;
    const rippleX = levelThree ? 670 : 812;
    const waterHeight = (bottom - top) * reservoirLevel;
    const surfaceY = bottom - waterHeight;

    if (waterHeight <= 0) {
      return;
    }

    context.save();
    context.beginPath();
    context.rect(left, top, right - left, bottom - top);
    context.clip();

    const water = context.createLinearGradient(0, surfaceY, 0, bottom);
    water.addColorStop(0, "#69c2ad");
    water.addColorStop(0.18, "#318e85");
    water.addColorStop(1, "#174c57");
    context.fillStyle = water;
    context.fillRect(left, surfaceY, right - left, waterHeight);

    context.beginPath();
    context.moveTo(left, surfaceY);
    for (let x = left; x <= right; x += 8) {
      const waveY = surfaceY + Math.sin(x * 0.12 + gameTime * 2.8) * 1.2;
      context.lineTo(x, waveY);
    }
    context.strokeStyle = "rgba(203, 247, 211, 0.88)";
    context.lineWidth = 2;
    context.stroke();

    if (reservoirRipple > 0) {
      const progress = 1 - reservoirRipple / 0.55;
      context.beginPath();
      context.ellipse(
        rippleX,
        surfaceY + 2,
        5 + progress * 18,
        2 + progress * 3,
        0,
        0,
        Math.PI * 2
      );
      context.strokeStyle = `rgba(208, 244, 211, ${reservoirRipple})`;
      context.lineWidth = 1.5;
      context.stroke();
    }
    context.restore();
  }

  function drawLevelThreeStores() {
    if (currentLevelIndex !== 2) {
      return;
    }

    const basins = [
      { x: 53, y: 400, width: 58, height: 53, amount: levelThreeStores[0] },
      { x: 268, y: 296, width: 44, height: 32, amount: levelThreeStores[1] },
      { x: 458, y: 158, width: 44, height: 28, amount: levelThreeStores[2] }
    ];
    for (const basin of basins) {
      const waterHeight = basin.height * basin.amount;
      if (waterHeight <= 0) {
        continue;
      }

      const surfaceY = basin.y + basin.height - waterHeight;
      context.save();
      context.beginPath();
      context.rect(basin.x, basin.y, basin.width, basin.height);
      context.clip();
      const water = context.createLinearGradient(0, surfaceY, 0, basin.y + basin.height);
      water.addColorStop(0, "#75cfb4");
      water.addColorStop(1, "#23666b");
      context.fillStyle = water;
      context.fillRect(basin.x, surfaceY, basin.width, waterHeight);
      context.strokeStyle = "rgba(204, 245, 212, 0.8)";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(basin.x, surfaceY);
      context.lineTo(basin.x + basin.width, surfaceY);
      context.stroke();
      context.restore();
    }
  }

  function drawPressureGauge(x, y, pressure) {
    context.save();
    context.fillStyle = "#202a2b";
    context.beginPath();
    context.arc(x, y, 19, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#c39a62";
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = "#d7c7a1";
    context.beginPath();
    context.arc(x, y, 13, 0, Math.PI * 2);
    context.fill();

    for (let tick = 0; tick <= 4; tick += 1) {
      const angle = -Math.PI * 0.75 + tick * Math.PI * 0.375;
      context.strokeStyle = "#5b5143";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x + Math.cos(angle) * 8, y + Math.sin(angle) * 8);
      context.lineTo(x + Math.cos(angle) * 11, y + Math.sin(angle) * 11);
      context.stroke();
    }

    const needleAngle = -Math.PI * 0.75 + pressure * Math.PI * 1.5;
    context.strokeStyle = "#b24e38";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(needleAngle) * 9, y + Math.sin(needleAngle) * 9);
    context.stroke();
    context.fillStyle = "#3b332a";
    context.beginPath();
    context.arc(x, y, 2, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function getChamberPressure() {
    return Math.min(
      9.6,
      6.2 + reservoirLevel * 2.2 + Math.sin(gameTime * 1.1) * 0.6
    );
  }

  function drawHighPressureChamber() {
    if (!LEVELS[currentLevelIndex].highPressure) {
      return;
    }

    const pressure = getChamberPressure();
    const gaugePressure = pressure / 10;
    context.save();
    context.lineCap = "round";
    context.strokeStyle = "#252d2d";
    context.lineWidth = 12;
    context.beginPath();
    context.moveTo(270, 94);
    context.lineTo(690, 94);
    context.moveTo(410, 94);
    context.lineTo(410, 171);
    context.moveTo(550, 94);
    context.lineTo(550, 171);
    context.stroke();
    context.strokeStyle = "#a17c50";
    context.lineWidth = 6;
    context.stroke();
    context.strokeStyle = "rgba(231, 189, 121, 0.82)";
    context.lineWidth = 1.5;
    context.stroke();

    context.fillStyle = "rgba(31, 39, 38, 0.96)";
    context.fillRect(410, 126, 140, 18);
    context.strokeStyle = "#b68a58";
    context.lineWidth = 1;
    context.strokeRect(410.5, 126.5, 139, 17);
    context.fillStyle = "#f0d39b";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "700 7px system-ui, sans-serif";
    context.fillText(`PRESSURE  ${Math.round(pressure * 10) / 10} BAR`, 480, 135);

    drawPressureGauge(410, 171, gaugePressure);
    drawPressureGauge(550, 171, Math.min(1, gaugePressure + 0.08));

    for (let vent = 0; vent < 2; vent += 1) {
      const ventX = vent === 0 ? 430 : 530;
      const pulse = 0.35 + (Math.sin(gameTime * 3.8 + vent) + 1) * 0.2;
      context.fillStyle = "#3d3430";
      context.fillRect(ventX - 9, 201, 18, 8);
      context.fillStyle = `rgba(255, 104, 57, ${pulse})`;
      context.beginPath();
      context.arc(ventX, 204, 4, 0, Math.PI * 2);
      context.fill();

      for (let plume = 0; plume < 3; plume += 1) {
        const drift = Math.sin(gameTime * 2.4 + plume * 1.5 + vent) * 7;
        context.globalAlpha = 0.36 - plume * 0.07;
        context.strokeStyle = "#d1d1c1";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(ventX, 200 - plume * 2);
        context.bezierCurveTo(
          ventX - 7 + drift,
          188 - plume * 2,
          ventX + 8 - drift,
          178 - plume * 3,
          ventX + drift,
          166 - plume * 4
        );
        context.stroke();
      }
    }
    context.restore();
  }

  function drawHighPressureHud() {
    const level = LEVELS[currentLevelIndex];
    if (!level.pumpWindowPeriod || gameScreen !== "playing") {
      return;
    }

    const phase = gameTime % level.pumpWindowPeriod;
    const windowOpen = isPumpTimingWindowOpen(level);
    const windowCycle = Math.floor(gameTime / level.pumpWindowPeriod);
    const pumpFlowActive = windowOpen
      && getControlledPump().direction === 1
      && pumpEngagedWindow === windowCycle;
    const timeFraction = windowOpen
      ? (level.pumpWindowDuration - phase) / level.pumpWindowDuration
      : (level.pumpWindowPeriod - phase)
        / (level.pumpWindowPeriod - level.pumpWindowDuration);
    context.fillStyle = "rgba(22, 35, 39, 0.94)";
    context.fillRect(38, 64, 250, 38);
    context.strokeStyle = "rgba(201, 156, 98, 0.8)";
    context.lineWidth = 1;
    context.strokeRect(38.5, 64.5, 249, 37);
    context.fillStyle = "#f0b37d";
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.font = "700 9px system-ui, sans-serif";
    context.fillText(
      level.highPressure ? `PRESSURE ${getChamberPressure().toFixed(1)} BAR` : "PUMP WINDOW",
      50,
      75
    );
    context.textAlign = "right";
    context.fillStyle = pumpFlowActive ? "#8de0b5" : "#e4bd7d";
    context.font = "700 8px system-ui, sans-serif";
    context.fillText(
      pumpFlowActive
        ? "FLOWING - HOLD R"
        : windowOpen
          ? getControlledPump().direction === 1
            ? "RELEASE + TAP R"
            : "GATE OPEN - PRESS R"
          : "GATE CLOSED - PARCELS PAUSE",
      276,
      87
    );
    context.fillStyle = "#263b3b";
    context.fillRect(50, 96, 226, 3);
    context.fillStyle = windowOpen ? "#67c8a4" : "#d59e5f";
    context.fillRect(50, 96, 226 * Math.max(0, Math.min(1, timeFraction)), 3);
  }

  function drawPump(pumpObject, nodeIndex = null) {
    const pump = pumpObject;
    const pumpParcels = currentLevelIndex === 2
      ? waterParcels.filter(parcel => parcel.pumpIndex === nodeIndex)
      : waterParcels;
    context.save();
    context.translate(pump.x, pump.y);
    context.rotate(pump.angle);
    context.lineCap = "round";
    context.lineJoin = "round";

    context.strokeStyle = "#392f2a";
    context.lineWidth = 39;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(pump.length, 0);
    context.stroke();
    context.strokeStyle = "#b68a58";
    context.lineWidth = 33;
    context.stroke();
    context.strokeStyle = "#273d3d";
    context.lineWidth = 25;
    context.stroke();

    context.beginPath();
    context.rect(0, -11, pump.length, 22);
    context.clip();
    const channel = context.createLinearGradient(0, -12, 0, 12);
    channel.addColorStop(0, "#54746a");
    channel.addColorStop(0.42, "#18292b");
    channel.addColorStop(1, "#101c20");
    context.fillStyle = channel;
    context.fillRect(0, -12, pump.length, 24);

    context.strokeStyle = "#d1a263";
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(2, 0);
    context.lineTo(pump.length - 2, 0);
    context.stroke();
    context.strokeStyle = "#e0b778";
    context.lineWidth = 4;
    const ribSpacing = 23;
    const ribOffset = ((pump.rotation * 22) % ribSpacing + ribSpacing) % ribSpacing;
    for (let position = 8 + ribOffset; position < pump.length; position += ribSpacing) {
      context.beginPath();
      context.moveTo(position - 9, -11);
      context.lineTo(position + 9, 11);
      context.stroke();
    }

    if (pumpParcels.length > 0) {
      context.fillStyle = "#64d3be";
      context.strokeStyle = "rgba(218, 255, 220, 0.9)";
      context.lineWidth = 1;
      for (const parcel of pumpParcels) {
        const distance = getWaterParcelPosition(parcel).distance;
        if (distance <= pump.length) {
          context.beginPath();
          context.ellipse(distance, 0, 5.5, 3.5, 0, 0, Math.PI * 2);
          context.fill();
          context.stroke();
        }
      }
    }

    context.restore();

    for (const parcel of pumpParcels) {
      const position = getWaterParcelPosition(parcel);
      if (position.distance > pump.length) {
        context.fillStyle = "#64d3be";
        context.beginPath();
        context.ellipse(position.x, position.y, 3.5, 5, 0, 0, Math.PI * 2);
        context.fill();
      }
    }

    context.strokeStyle = "#d3a464";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(pump.x + 23, pump.y - 7);
    context.lineTo(pump.x + 23, pump.y + 13);
    context.lineTo(pump.x + 4, pump.y + 13);
    context.stroke();
    context.fillStyle = "#274448";
    context.beginPath();
    context.ellipse(pump.x + 3, pump.y + 12, 23, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#c99b60";
    context.lineWidth = 2;
    context.stroke();

    const headX = pump.x + Math.cos(pump.angle) * pump.length;
    const headY = pump.y + Math.sin(pump.angle) * pump.length;
    context.fillStyle = "#3b3730";
    context.beginPath();
    context.arc(headX, headY, 18, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#e0b778";
    context.lineWidth = 3;
    context.stroke();
    context.fillStyle = "#a76d45";
    context.beginPath();
    context.arc(headX, headY, 5, 0, Math.PI * 2);
    context.fill();

    const crankAngle = pump.rotation;
    const crankX = headX + Math.cos(crankAngle) * 13;
    const crankY = headY + Math.sin(crankAngle) * 13;
    context.strokeStyle = "#f0c77c";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(headX, headY);
    context.lineTo(crankX, crankY);
    context.stroke();
    context.fillStyle = "#f0c77c";
    context.beginPath();
    context.arc(crankX, crankY, 4, 0, Math.PI * 2);
    context.fill();

    if (nodeIndex !== null) {
      context.fillStyle = nodeIndex === selectedPumpIndex ? "#ffe0a0" : "#c5a77a";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 9px system-ui, sans-serif";
      context.fillText(
        `NODE ${nodeIndex + 1}`,
        pump.x + Math.cos(pump.angle) * pump.length * 0.42,
        pump.y + Math.sin(pump.angle) * pump.length * 0.42 - 25
      );
    }
  }

  function drawPumpStatus() {
    const controlledPump = getControlledPump();
    const levelThree = currentLevelIndex === 2;
    const statusValue = levelThree
      ? levelThreeStores[selectedPumpIndex]
      : reservoirLevel;
    const panelX = 38;
    const panelY = 16;
    context.fillStyle = "rgba(22, 35, 39, 0.92)";
    context.fillRect(panelX, panelY, 250, 40);
    context.strokeStyle = "rgba(201, 156, 98, 0.8)";
    context.lineWidth = 1;
    context.strokeRect(panelX + 0.5, panelY + 0.5, 249, 39);

    context.strokeStyle = controlledPump.direction === 0 ? "#a99c83" : "#f0c77c";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(panelX + 17, panelY + 20, 9, -Math.PI * 0.75, Math.PI * 0.75);
    context.stroke();
    const tipAngle = controlledPump.direction < 0 ? -Math.PI * 0.75 : Math.PI * 0.75;
    const tipX = panelX + 17 + Math.cos(tipAngle) * 9;
    const tipY = panelY + 20 + Math.sin(tipAngle) * 9;
    context.fillStyle = controlledPump.direction === 0 ? "#a99c83" : "#f0c77c";
    context.beginPath();
    context.moveTo(tipX, tipY);
    context.lineTo(tipX - 5, tipY - 2);
    context.lineTo(tipX - 2, tipY - 6);
    context.closePath();
    context.fill();

    const directionLabel = controlledPump.direction === 1
      ? "CLOCKWISE"
      : controlledPump.direction === -1
        ? "COUNTER-CLOCKWISE"
        : "IDLE";
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillStyle = "#d8b67e";
    context.font = "600 9px system-ui, sans-serif";
    context.fillText(
      levelThree ? `PUMP NODE ${selectedPumpIndex + 1} / 3` : "ARCHIMEDES SCREW",
      panelX + 34,
      panelY + 12
    );
    context.textAlign = "right";
    context.fillStyle = "#8ed1bc";
    context.font = "600 10px system-ui, sans-serif";
    context.fillText(
      `${levelThree ? "SUPPLY" : "WATER"} ${Math.round(statusValue * 100)}%`,
      panelX + 242,
      panelY + 12
    );

    context.fillStyle = controlledPump.direction === 0 ? "#dce6d7" : "#ffe1a3";
    context.font = "700 12px system-ui, sans-serif";
    context.textAlign = "left";
    context.fillText(directionLabel, panelX + 34, panelY + 28);

    const meterX = panelX + 182;
    const meterY = panelY + 27;
    const meterWidth = 56;
    context.fillStyle = "#263b3b";
    context.fillRect(meterX, meterY, meterWidth, 5);
    context.fillStyle = "#55b99b";
    context.fillRect(meterX, meterY, meterWidth * statusValue, 5);
  }

  function drawObjectiveHud() {
    const level = LEVELS[currentLevelIndex];
    const panelX = 304;
    const panelY = 14;
    const panelWidth = 372;
    const taskProgress = Math.max(
      0,
      Math.min(
        1,
        (reservoirLevel - level.initialWater) / (level.targetWater - level.initialWater)
      )
    );
    const progressPercent = Math.round(taskProgress * 100);
    const complete = reservoirLevel >= level.targetWater;

    context.fillStyle = "rgba(22, 35, 39, 0.94)";
    context.fillRect(panelX, panelY, panelWidth, 48);
    context.strokeStyle = complete ? "#73c7a6" : "rgba(201, 156, 98, 0.8)";
    context.lineWidth = 1;
    context.strokeRect(panelX + 0.5, panelY + 0.5, panelWidth - 1, 47);

    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillStyle = "#d8b67e";
    context.font = "600 9px system-ui, sans-serif";
    context.fillText(
      `LEVEL ${String(currentLevelIndex + 1).padStart(2, "0")}  •  ${level.name.toUpperCase()}`,
      panelX + 12,
      panelY + 12
    );
    context.textAlign = "right";
    context.fillStyle = complete ? "#8de0b5" : "#f0d39b";
    context.fillText(complete ? "COMPLETE" : "IN PROGRESS", panelX + panelWidth - 12, panelY + 12);

    context.textAlign = "left";
    context.fillStyle = complete ? "#c0e8ce" : "#f5e5c4";
    context.font = "600 11px system-ui, sans-serif";
    context.fillText(complete ? "Objective complete" : level.objective, panelX + 12, panelY + 28);
    context.textAlign = "right";
    context.fillStyle = "#8ed1bc";
    context.font = "700 10px system-ui, sans-serif";
    context.fillText(`${progressPercent}%`, panelX + panelWidth - 12, panelY + 28);

    const meterX = panelX + 12;
    const meterY = panelY + 39;
    const meterWidth = panelWidth - 24;
    context.fillStyle = "#263b3b";
    context.fillRect(meterX, meterY, meterWidth, 5);
    const progressGradient = context.createLinearGradient(meterX, 0, meterX + meterWidth, 0);
    progressGradient.addColorStop(0, "#4eaa91");
    progressGradient.addColorStop(1, complete ? "#8de0b5" : "#e2b875");
    context.fillStyle = progressGradient;
    context.fillRect(meterX, meterY, meterWidth * taskProgress, 5);
  }

  function drawLevelThreeHud() {
    if (currentLevelIndex !== 2 || gameScreen !== "playing") {
      return;
    }

    const values = [
      levelThreeStores[0],
      levelThreeStores[1],
      levelThreeStores[2],
      reservoirLevel
    ];
    const labels = ["SOURCE", "BASIN 1", "BASIN 2", "CISTERN"];
    const panelX = 304;
    const panelY = 67;
    const panelWidth = 372;
    context.fillStyle = "rgba(22, 35, 39, 0.94)";
    context.fillRect(panelX, panelY, panelWidth, 34);
    context.strokeStyle = "rgba(201, 156, 98, 0.8)";
    context.lineWidth = 1;
    context.strokeRect(panelX + 0.5, panelY + 0.5, panelWidth - 1, 33);
    for (let index = 0; index < values.length; index += 1) {
      const x = panelX + 9 + index * 90;
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.fillStyle = index === 3 ? "#8ed1bc" : "#d8b67e";
      context.font = "700 7px system-ui, sans-serif";
      context.fillText(labels[index], x, panelY + 10);
      context.textAlign = "right";
      context.fillStyle = "#f3e4c4";
      context.font = "600 7px system-ui, sans-serif";
      context.fillText(`${Math.round(values[index] * 100)}%`, x + 76, panelY + 10);
      context.fillStyle = "#263b3b";
      context.fillRect(x, panelY + 20, 76, 5);
      context.fillStyle = index === 3 ? "#67c8a4" : "#d3a464";
      context.fillRect(x, panelY + 20, 76 * values[index], 5);
    }
  }

  function drawLighting() {
    const level = LEVELS[currentLevelIndex];
    const originX = 480;
    const originY = 82;
    const radius = 700;
    const halfAngle = level.spotlightHalfAngle || 0.27;
    const darkness = level.spotlightDarkness || 0.7;
    const sweepSpeed = level.spotlightSweepSpeed || 0.32;
    const sweepAmplitude = level.spotlightSweepAmplitude || 0.95;
    const angle = Math.PI / 2 + Math.sin(gameTime * sweepSpeed) * sweepAmplitude;
    const startAngle = angle - halfAngle;
    const endAngle = angle + halfAngle;

    lightingContext.save();
    lightingContext.globalCompositeOperation = "source-over";
    lightingContext.fillStyle = `rgba(5, 9, 15, ${darkness})`;
    lightingContext.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    lightingContext.globalCompositeOperation = "destination-out";
    const reveal = lightingContext.createRadialGradient(
      originX,
      originY,
      18,
      originX,
      originY,
      radius
    );
    reveal.addColorStop(0, "rgba(0, 0, 0, 0.98)");
    reveal.addColorStop(0.82, "rgba(0, 0, 0, 0.93)");
    reveal.addColorStop(1, "rgba(0, 0, 0, 0.74)");
    lightingContext.fillStyle = reveal;
    lightingContext.beginPath();
    lightingContext.moveTo(originX, originY);
    lightingContext.arc(originX, originY, radius, startAngle, endAngle);
    lightingContext.closePath();
    lightingContext.fill();

    const featherSteps = 12;
    const featherAngle = 0.006;
    lightingContext.fillStyle = "#000";
    for (let step = 1; step <= featherSteps; step += 1) {
      const softAngle = halfAngle + step * featherAngle;
      lightingContext.globalAlpha = 0.13;
      lightingContext.beginPath();
      lightingContext.moveTo(originX, originY);
      lightingContext.arc(
        originX,
        originY,
        radius,
        angle - softAngle,
        angle + softAngle
      );
      lightingContext.closePath();
      lightingContext.fill();
    }
    lightingContext.restore();

    context.drawImage(lightingCanvas, 0, 0);
  }

  function drawSpotlightFixture() {
    const glow = context.createRadialGradient(480, 82, 2, 480, 82, 32);
    glow.addColorStop(0, "rgba(255, 219, 151, 0.85)");
    glow.addColorStop(1, "rgba(255, 183, 96, 0)");
    context.fillStyle = glow;
    context.fillRect(448, 50, 64, 64);

    context.fillStyle = "#29343a";
    context.fillRect(475, 62, 10, 15);
    context.fillStyle = "#b98b55";
    context.fillRect(472, 74, 16, 5);
    context.fillStyle = "#f4d18e";
    context.beginPath();
    context.arc(480, 82, 5, 0, Math.PI * 2);
    context.fill();
  }

  function drawThermalCrack() {
    if (!LEVELS[currentLevelIndex].thermalCracksEnabled) {
      return;
    }

    const active = thermalHazardState === "active";
    const warning = thermalHazardState === "warning";
    const intensity = active
      ? 0.78 + Math.sin(gameTime * 13) * 0.18
      : warning
        ? 0.45 + (Math.sin(gameTime * 8) + 1) * 0.18
        : 0.3;

    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    for (let i = 0; i < thermalCrackPoints.length; i += 1) {
      const point = getThermalCrackPoint(i);
      const shimmer = active
        ? Math.sin(gameTime * 5 + i * 1.7) * 1.6
        : warning
          ? Math.sin(gameTime * 3 + i * 1.2) * 0.8
          : 0;
      if (i === 0) {
        context.moveTo(point.x, point.y + shimmer);
      } else {
        context.lineTo(point.x, point.y + shimmer);
      }
    }

    context.strokeStyle = "rgba(23, 18, 18, 0.82)";
    context.lineWidth = active ? 9 : 6;
    context.stroke();

    if (active || warning) {
      context.shadowColor = active
        ? `rgba(255, 67, 25, ${intensity})`
        : `rgba(255, 159, 62, ${intensity})`;
      context.shadowBlur = active ? 18 : 10;
      context.strokeStyle = active
        ? `rgba(255, 83, 30, ${intensity})`
        : `rgba(255, 176, 76, ${intensity})`;
      context.lineWidth = active ? 5 : 2.5;
      context.stroke();
      context.shadowBlur = 0;
      if (active) {
        context.strokeStyle = `rgba(255, 224, 137, ${intensity})`;
        context.lineWidth = 1.5;
        context.stroke();
      }

      for (let i = 2; i < thermalCrackPoints.length - 1; i += 3) {
        const point = getThermalCrackPoint(i);
        context.beginPath();
        context.moveTo(point.x, point.y);
        context.lineTo(point.x + (i % 2 ? -10 : 10), point.y - (i % 2 ? 7 : 6));
        context.strokeStyle = active
          ? `rgba(255, 161, 67, ${intensity})`
          : `rgba(255, 190, 101, ${intensity * 0.8})`;
        context.lineWidth = active ? 2 : 1;
        context.stroke();
      }
    } else {
      context.strokeStyle = "rgba(132, 83, 58, 0.48)";
      context.lineWidth = 2;
      context.stroke();
    }
    context.restore();

    if (active || warning) {
      const label = active ? "THERMAL CRACKS ACTIVE" : "HEAT RISING - STAY CLEAR";
      const panelX = 360;
      const panelY = 96;
      context.save();
      context.globalAlpha = 0.78 + intensity * 0.22;
      context.fillStyle = "rgba(35, 22, 18, 0.94)";
      context.fillRect(panelX, panelY, 240, 24);
      context.strokeStyle = active ? "#ff7544" : "#e4ae62";
      context.lineWidth = 1;
      context.strokeRect(panelX + 0.5, panelY + 0.5, 239, 23);
      context.fillStyle = active ? "#ff8653" : "#e9c27f";
      context.beginPath();
      context.moveTo(panelX + 13, panelY + 6);
      context.lineTo(panelX + 19, panelY + 18);
      context.lineTo(panelX + 7, panelY + 18);
      context.closePath();
      context.fill();
      context.fillStyle = "#39241c";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 9px system-ui, sans-serif";
      context.fillText("!", panelX + 13, panelY + 14);
      context.fillStyle = active ? "#ffd0a0" : "#f1d8a5";
      context.font = "700 10px system-ui, sans-serif";
      context.fillText(label, panelX + 132, panelY + 13);
      context.restore();
    }

    if (active && player.heatFlash > 0) {
      context.strokeStyle = `rgba(255, 119, 43, ${Math.min(1, player.heatFlash * 2)})`;
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(
        player.x,
        player.y - 3,
        16 + (0.55 - player.heatFlash) * 14,
        7 + (0.55 - player.heatFlash) * 5,
        0,
        0,
        Math.PI * 2
      );
      context.stroke();
    }
  }

  function drawPlayer() {
    const walking = playerMoving;
    const interactionProgress = player.interaction
      ? 1 - player.interactionTime / player.interactionDuration
      : 0;
    const idleBob = walking ? 0 : Math.sin(gameTime * 2.8) * 1.2;
    const legSwing = walking ? Math.sin(player.walkCycle) * 5 : 0;
    const scale = 0.92 + ((player.y - 438) / 36) * 0.08;
    const x = player.x;
    const y = player.y + idleBob;

    context.save();
    context.translate(x, y);
    context.scale(player.facing * scale, scale);

    context.fillStyle = "rgba(10, 14, 14, 0.43)";
    context.beginPath();
    context.ellipse(0, -1, 16, 4, 0, 0, Math.PI * 2);
    context.fill();

    context.lineCap = "round";
    context.lineWidth = 6;
    context.strokeStyle = "#342c2b";
    context.beginPath();
    context.moveTo(-5, -19);
    context.lineTo(-6 - legSwing, -5);
    context.moveTo(5, -19);
    context.lineTo(6 + legSwing, -5);
    context.stroke();
    context.strokeStyle = "#c17c4d";
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(-6 - legSwing, -5);
    context.lineTo(-11 - legSwing, -3);
    context.moveTo(6 + legSwing, -5);
    context.lineTo(11 + legSwing, -3);
    context.stroke();

    context.fillStyle = "#305b5b";
    context.beginPath();
    context.moveTo(-12, -43);
    context.quadraticCurveTo(-15, -36, -13, -22);
    context.lineTo(-10, -17);
    context.lineTo(10, -17);
    context.lineTo(13, -22);
    context.quadraticCurveTo(15, -36, 12, -43);
    context.closePath();
    context.fill();
    context.fillStyle = "#d2a266";
    context.fillRect(-12, -25, 24, 3);
    context.fillStyle = "#e0b779";
    context.fillRect(-2, -42, 4, 24);

    context.fillStyle = "#bb784c";
    context.beginPath();
    context.arc(0, -51, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#282729";
    context.beginPath();
    context.arc(0, -54, 8.5, Math.PI, Math.PI * 2);
    context.quadraticCurveTo(10, -53, 7, -48);
    context.quadraticCurveTo(3, -52, -7, -49);
    context.closePath();
    context.fill();
    context.fillStyle = "#f0d39b";
    context.fillRect(4, -52, 2, 2);

    const armSwing = walking ? Math.cos(player.walkCycle) * 5 : 0;
    context.strokeStyle = "#bb784c";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(-11, -39);
    context.lineTo(-15, -29 - armSwing);
    context.lineTo(-13, -23 - armSwing);
    context.stroke();

    context.beginPath();
    context.moveTo(11, -39);
    if (player.interaction) {
      const reach = Math.sin(Math.min(1, interactionProgress * 1.35) * Math.PI / 2);
      context.lineTo(17 + 10 * reach, -34);
      context.lineTo(23 + 15 * reach, -34);
    } else {
      context.lineTo(15, -29 + armSwing);
      context.lineTo(13, -23 + armSwing);
    }
    context.stroke();
    context.restore();

    if (player.interaction) {
      const handX = x + player.facing * (23 + 15 * Math.sin(
        Math.min(1, interactionProgress * 1.35) * Math.PI / 2
      ) * scale);
      const handY = y - 34 * scale;
      context.fillStyle = "rgba(255, 213, 133, 0.78)";
      context.beginPath();
      context.arc(handX, handY, 3 + Math.sin(gameTime * 20) * 1.2, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawControls() {
    context.fillStyle = "rgba(22, 35, 39, 0.92)";
    context.fillRect(700, 16, 224, 48);
    context.strokeStyle = "rgba(201, 156, 98, 0.8)";
    context.lineWidth = 1;
    context.strokeRect(700.5, 16.5, 223, 47);
    context.fillStyle = "#f0d39b";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "600 9px system-ui, sans-serif";
    context.fillText("MOVE  WASD / ARROWS", 812, 27);
    context.fillText(
      currentLevelIndex === 2
        ? "NODES 1-3 SELECT   R / SHIFT+R"
        : "PUMP  R / SHIFT+R    E  INTERACT",
      812,
      40
    );
    context.fillText("ESC  LEVEL SELECT", 812, 53);

    const station = getNearbyStation();
    if (station) {
      const label = `E  ${station.label}`;
      context.font = "600 12px system-ui, sans-serif";
      const width = context.measureText(label).width + 24;
      const hintX = Math.max(12, Math.min(GAME_WIDTH - width - 12, player.x - width / 2));
      const hintY = Math.max(107, player.y - 88);
      context.fillStyle = "rgba(22, 35, 39, 0.94)";
      context.fillRect(hintX, hintY, width, 27);
      context.strokeStyle = "#d7ad71";
      context.strokeRect(hintX + 0.5, hintY + 0.5, width - 1, 26);
      context.fillStyle = "#f5dfb0";
      context.fillText(label, hintX + width / 2, hintY + 14);
    }
  }

  function drawLevelOneTutorial() {
    if (gameScreen !== "playing" || currentLevelIndex !== 0) {
      return;
    }

    const prompts = [
      "Press R to lift water; use Shift+R to reverse.",
      "Clockwise lifts water. Hold R to fill the cistern.",
      "Counter-clockwise reverses flow. Hold Shift+R to send parcels down."
    ];
    context.save();
    context.fillStyle = "rgba(22, 35, 39, 0.96)";
    context.fillRect(300, 75, 360, 98);
    context.strokeStyle = "rgba(232, 190, 117, 0.9)";
    context.lineWidth = 1;
    context.strokeRect(300.5, 75.5, 359, 97);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#e5bd79";
    context.font = "700 10px system-ui, sans-serif";
    context.fillText("PUMP TRAINING  |  LEVEL 1", 480, 90);
    context.fillStyle = "#f4e3c2";
    context.font = "600 9px system-ui, sans-serif";
    context.fillText("MOVE: WASD / ARROWS - SOLID OBJECTS BLOCK", 480, 107);
    context.fillText("R: CLOCKWISE - LIFT PARCELS", 480, 124);
    context.fillText("SHIFT+R: COUNTER-CLOCKWISE - REVERSE", 480, 141);
    context.fillStyle = "#a9d8c0";
    context.font = "9px system-ui, sans-serif";
    context.fillText(prompts[levelOneTutorialStep], 480, 161);
    context.restore();
  }

  function getLevelCardBounds(index) {
    return { x: 56 + index * 286, y: 182, width: 270, height: 224 };
  }

  function pointInBounds(x, y, bounds) {
    return x >= bounds.x && x <= bounds.x + bounds.width
      && y >= bounds.y && y <= bounds.y + bounds.height;
  }

  function drawMenuButton(x, y, width, height, label, enabled) {
    context.fillStyle = enabled ? "rgba(77, 132, 112, 0.96)" : "rgba(54, 60, 59, 0.94)";
    context.fillRect(x, y, width, height);
    context.strokeStyle = enabled ? "#a4dbb8" : "#7f8179";
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
    context.fillStyle = enabled ? "#f5f0d7" : "#a8a99d";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "700 12px system-ui, sans-serif";
    context.fillText(label, x + width / 2, y + height / 2);
  }

  function drawLevelSelection() {
    context.save();
    context.fillStyle = "rgba(7, 12, 16, 0.88)";
    context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#f3d9a8";
    context.font = "700 27px system-ui, sans-serif";
    context.fillText("THE KILN CHRONICLES", GAME_WIDTH / 2, 72);
    context.fillStyle = "#b8c5b7";
    context.font = "12px system-ui, sans-serif";
    context.fillText("Choose a chamber. Complete its objective to unlock the next.", GAME_WIDTH / 2, 105);

    for (let i = 0; i < LEVELS.length; i += 1) {
      const level = LEVELS[i];
      const bounds = getLevelCardBounds(i);
      const unlocked = i < unlockedLevelCount;
      const selected = i === selectedLevelIndex;
      context.fillStyle = unlocked
        ? (selected ? "rgba(48, 75, 67, 0.98)" : "rgba(31, 45, 45, 0.97)")
        : "rgba(35, 37, 38, 0.97)";
      context.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
      context.strokeStyle = selected ? "#edc783" : "rgba(201, 156, 98, 0.62)";
      context.lineWidth = selected ? 2 : 1;
      context.strokeRect(
        bounds.x + 0.5,
        bounds.y + 0.5,
        bounds.width - 1,
        bounds.height - 1
      );

      context.fillStyle = unlocked ? "#d9b77d" : "#94948b";
      context.font = "600 10px system-ui, sans-serif";
      context.fillText(`LEVEL ${String(i + 1).padStart(2, "0")}`, bounds.x + 135, bounds.y + 21);
      context.fillStyle = unlocked ? "#f3e5c4" : "#aaa99f";
      context.font = "700 17px system-ui, sans-serif";
      context.fillText(level.name, bounds.x + 135, bounds.y + 51);

      context.strokeStyle = "rgba(201, 156, 98, 0.32)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(bounds.x + 20, bounds.y + 72);
      context.lineTo(bounds.x + bounds.width - 20, bounds.y + 72);
      context.stroke();

      context.fillStyle = "#b9c9b9";
      context.font = "600 9px system-ui, sans-serif";
      context.fillText("OBJECTIVE", bounds.x + 135, bounds.y + 96);
      context.fillStyle = unlocked ? "#f4e8cc" : "#aaa99f";
      context.font = "11px system-ui, sans-serif";
      context.fillText(level.objective, bounds.x + 135, bounds.y + 117);

      context.fillStyle = "#d9b77d";
      context.font = "700 10px system-ui, sans-serif";
      context.fillText(level.difficulty, bounds.x + 135, bounds.y + 146);
      for (let rank = 0; rank < 3; rank += 1) {
        const dotX = bounds.x + 115 + rank * 20;
        context.beginPath();
        context.arc(dotX, bounds.y + 168, 5, 0, Math.PI * 2);
        context.fillStyle = rank < level.difficultyRank ? "#e1b96f" : "#4d5550";
        context.fill();
      }

      context.fillStyle = unlocked ? "#8fdbb5" : "#db9a79";
      context.font = "700 9px system-ui, sans-serif";
      context.fillText(unlocked ? "UNLOCKED" : "LOCKED", bounds.x + 135, bounds.y + 190);
      context.fillStyle = "#aeb9ad";
      context.font = "9px system-ui, sans-serif";
      context.fillText(level.unlockCondition, bounds.x + 135, bounds.y + 209);
    }

    const selectedUnlocked = selectedLevelIndex < unlockedLevelCount;
    drawMenuButton(
      340,
      427,
      280,
      42,
      selectedUnlocked ? `BEGIN: ${LEVELS[selectedLevelIndex].name}` : "LEVEL LOCKED",
      selectedUnlocked
    );
    context.fillStyle = "#c1c8b9";
    context.font = "10px system-ui, sans-serif";
    context.fillText(
      returnToGame
        ? "ARROWS / A-D SELECT   ENTER BEGIN   ESC RESUME"
        : "ARROWS / A-D SELECT   ENTER BEGIN",
      GAME_WIDTH / 2,
      493
    );
    context.restore();
  }

  function drawLevelComplete() {
    const level = LEVELS[currentLevelIndex];
    const nextLevelIndex = currentLevelIndex + 1;
    const hasNextLevel = nextLevelIndex < LEVELS.length;
    context.save();
    context.fillStyle = "rgba(7, 12, 16, 0.88)";
    context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    context.fillStyle = "rgba(26, 43, 42, 0.98)";
    context.fillRect(210, 135, 540, 270);
    context.strokeStyle = "#8fc8a8";
    context.lineWidth = 2;
    context.strokeRect(211, 136, 538, 268);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#a4dfb6";
    context.font = "700 25px system-ui, sans-serif";
    context.fillText("LEVEL COMPLETE", GAME_WIDTH / 2, 174);
    context.fillStyle = "#f2dfb6";
    context.font = "700 18px system-ui, sans-serif";
    context.fillText(level.name, GAME_WIDTH / 2, 211);
    context.fillStyle = "#c6d0c0";
    context.font = "12px system-ui, sans-serif";
    context.fillText(
      currentLevelIndex === 0
        ? "Upper cistern filled. Level 1 objective complete."
        : level.objective,
      GAME_WIDTH / 2,
      239
    );

    if (hasNextLevel) {
      context.fillStyle = "#e2c482";
      context.font = "600 12px system-ui, sans-serif";
      context.fillText(`UNLOCKED: ${LEVELS[nextLevelIndex].name}`, GAME_WIDTH / 2, 274);
    } else {
      context.fillStyle = "#e2c482";
      context.font = "600 12px system-ui, sans-serif";
      context.fillText("ALL THREE CHAMBERS MASTERED", GAME_WIDTH / 2, 274);
    }

    drawMenuButton(
      245,
      312,
      220,
      46,
      hasNextLevel ? "START NEXT LEVEL" : "PLAY FINAL LEVEL AGAIN",
      true
    );
    drawMenuButton(495, 312, 220, 46, "LEVEL SELECT", true);
    context.fillStyle = "#c1c8b9";
    context.font = "10px system-ui, sans-serif";
    context.fillText("ENTER CONTINUE   L / ESC LEVEL SELECT", GAME_WIDTH / 2, 379);
    context.restore();
  }

  function handleCanvasClick(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * GAME_WIDTH / bounds.width;
    const y = (event.clientY - bounds.top) * GAME_HEIGHT / bounds.height;

    if (gameScreen === "levelSelect") {
      for (let i = 0; i < LEVELS.length; i += 1) {
        if (pointInBounds(x, y, getLevelCardBounds(i))) {
          selectedLevelIndex = i;
          break;
        }
      }
      const startButton = { x: 340, y: 427, width: 280, height: 42 };
      if (pointInBounds(x, y, startButton)) {
        startLevel(selectedLevelIndex);
      }
      return;
    }

    if (gameScreen === "levelComplete") {
      const nextButton = { x: 245, y: 312, width: 220, height: 46 };
      const selectionButton = { x: 495, y: 312, width: 220, height: 46 };
      if (pointInBounds(x, y, nextButton)) {
        startLevel(
          currentLevelIndex + 1 < LEVELS.length
            ? currentLevelIndex + 1
            : currentLevelIndex
        );
      } else if (pointInBounds(x, y, selectionButton)) {
        showLevelSelection(false);
      }
    }
  }

  function render() {
    context.drawImage(
      currentLevelIndex === 2 ? levelThreeSceneCanvas : sceneCanvas,
      0,
      0
    );
    drawHighPressureChamber();
    drawReservoir();
    drawLevelThreeStores();

    if (currentLevelIndex !== 2) {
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

    if (currentLevelIndex === 2) {
      levelThreePumps.forEach((levelPump, index) => drawPump(levelPump, index));
    } else {
      drawPump(pump);
    }
    drawPlayer();
    drawLighting();
    drawThermalCrack();
    drawSpotlightFixture();
    drawPumpStatus();
    drawObjectiveHud();
    drawLevelThreeHud();
    drawControls();
    drawHighPressureHud();
    drawLevelOneTutorial();
    if (gameScreen === "levelSelect") {
      drawLevelSelection();
    } else if (gameScreen === "levelComplete") {
      drawLevelComplete();
    }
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
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  canvas.addEventListener("click", handleCanvasClick);
  window.addEventListener("blur", () => pressedKeys.clear());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  start();
})();