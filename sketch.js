
// GLOBAL VARIABLES — STORE ALL GAME DATA & RESOURCES
// =========================================================

let gradientBuffer;
let floorBuffer;

// Images for environment (background, city, clouds, UI, etc.)
let cityImg, cloudImg, logoImg, sunImg, playBtnImg, rocketImg, rocketGif, rocketBoostGif, enemyGif, blastGif, bossImg, missileImg, resumeBtnImg, gameOverImg, asteroidImg, bgMusic, bossMusic, thrusterSound, shootSound, hitSound, explosionSound, laserSound, chargeSound, shieldSound, damageSound, fieldSound, fireworkSound, electricSound, boomSound;
let marsImg, jupiterImg, saturnImg, neptuneImg, galaxyImg, blackholeImg;
let uiFont;

// Particle arrays and sounds
let mouseTrail = [];
let clickStars = [];
let boostParticles = [];
let dustParticles = [];
let bullets = [];
let enemies = [];
let explosions = [];
let meteors = [];
let asteroids = [];
let totalEnemiesSpawned = 0;
let dingSound;

// Plane sprites
let planeLeftImg;
let planeRightImg;

// Planes arrays
let planesLeft = [];
let planesRight = [];

// Stars + Shooting stars
let stars = [];
let shootingStars = [];
let spaceObjects = [];

// Snow system
let snow = [];
let snowActive = true;
let maxSnow = 200;

// Shooting star timing
let lastStarTime = 0;
let starInterval = 5000;

// Clouds
let cloudX1 = 0;
let cloudX2;
let scrollSpeed = 0.3;
let gameCloudLayers = [];

// Menu Rocket
let menuRocket;

// Game state
let gameState = "menu";
let transitionAlpha = 0;
let dangerAlt = 10000;
let meteorAlt = 20000;
let maxAlt = 40000;
let hasCrossedPointOfNoReturn = false;
let isPaused = false;
let pauseStartTime = 0;

// Wind system
let windSound;
let windSpeed = 0;
let windTarget = 0;
let windAccel = 0.05;

// Balloon properties
let rocketPos;
let rocketVel;
let rocketAngle = 0;
let rocketAngularVel = 0;
let camPos;
let altitude = 0;
let isBoosting = false;
let rocketHP = 5;
let invincibleEndTime = 0;
let playerDeathState = 'alive';
let playerDeathTimer = 0;
let playerDeathFadeAlpha = 0;

// Fireworks System
let fireworks = [];
let hasDefeatedBoss = false;

// Credits System
let groundArrivalTime = 0;
let creditsState = "none";
let creditsFadeAlpha = 0;
let creditsScrollY = 0;

// Time Dilation & Zoom System (Near Miss Effect)
let timeScale = 1.0;
let targetTimeScale = 1.0;
let zoomScale = 1.0;
let targetZoomScale = 1.0;
let nearMissResetTime = 0;

// Bullet Charge System
let bulletCharges = 6;
const MAX_CHARGES = 6;
let nextRegenTime = 0;
const CHARGE_REGEN_DELAY = 1000;
const CHARGE_REGEN_RATE = 500;

// Boost System
let boostEnergy = 100;
const BOOST_MAX = 100;
const BOOST_DRAIN = BOOST_MAX / 180; // 3s duration (approx 60fps)
const BOOST_RECHARGE = BOOST_MAX / 300; // 5s recharge (approx 60fps)
const BOOST_DELAY = 500; // 0.5s delay
let lastBoostTime = 0;

// Laser System
let laserActive = false;
let laserEndTime = 0;
let laserCooldownEnd = 0;
let isChargingLaser = false;
let chargeStartTime = 0;

// Shield System
let isShieldActive = false;
let shieldEndTime = 0;
let shieldStartTime = 0;
let shieldCooldownEnd = 0;

// Telekinesis System
let heldEnemy = null;
let heldMissile = null;
let heldAsteroid = null;
let teleGrabTime = 0;
let teleCooldownEnd = 0;

// Ability Energy System (Laser & Telekinesis)
let abilityEnergy = 100;
const ABILITY_MAX = 100;

// UI scaling for Mac
const BASE_W = 1920;
const BASE_H = 1080;
let uiScaleX = 1;
let uiScaleY = 1;

// PRELOAD() — LOAD ASSETS
// =========================================================

// ---- Loading screen progress tracking ----
let _assetsTotal = 39; // total loadImage/loadSound calls below (font counted separately in setup)
let _assetsLoaded = 0;

function _trackLoad() {
  _assetsLoaded++;
  let pct = Math.min(100, Math.round((_assetsLoaded / _assetsTotal) * 100));
  let fill = document.getElementById("loadingBarFill");
  let label = document.getElementById("loadingPercent");
  if (fill) fill.style.width = pct + "%";
  if (label) label.textContent = pct + "%";
}

function preload() {
  soundFormats("mp3");

  dingSound = loadSound("assets/ding.mp3", _trackLoad);

  // images
  cityImg = loadImage("assets/buildings.png", _trackLoad);
  cloudImg = loadImage("assets/cloud.png", _trackLoad);
  logoImg = loadImage("assets/logo.png", _trackLoad);
  sunImg = loadImage("assets/sun.png", _trackLoad);
  playBtnImg = loadImage("assets/play_button.png", _trackLoad);
  rocketImg = loadImage("assets/rocket.png", _trackLoad);
  rocketGif = loadImage("assets/rocket.gif", _trackLoad);
  rocketBoostGif = loadImage("assets/rocket boost.gif", _trackLoad);
  enemyGif = loadImage("assets/enemy.gif", _trackLoad);
  blastGif = loadImage("assets/blast.gif", _trackLoad);
  bossImg = loadImage("assets/boss.png", _trackLoad);
  missileImg = loadImage("assets/missile.png", _trackLoad);
  resumeBtnImg = loadImage("assets/resume.png", _trackLoad);
  gameOverImg = loadImage("assets/game_over.png", _trackLoad);
  asteroidImg = loadImage("assets/asteroid.png", _trackLoad);

  // Space Background Assets (Planets & Deep Space)
  marsImg = loadImage("assets/Mars.png", _trackLoad);
  jupiterImg = loadImage("assets/Jupiter.png", _trackLoad);
  saturnImg = loadImage("assets/Saturn.png", _trackLoad);
  neptuneImg = loadImage("assets/Neptune.png", _trackLoad);
  galaxyImg = loadImage("assets/Galaxy.png", _trackLoad);
  blackholeImg = loadImage("assets/Black hole.png", _trackLoad);

  // planes
  planeLeftImg = loadImage("assets/plane_left.png", _trackLoad);
  planeRightImg = loadImage("assets/plane_right.png", _trackLoad);

  // SOUNDS
  bgMusic = loadSound("assets/bg_music.mp3", _trackLoad);
  bossMusic = loadSound("assets/Final Boss.mp3", _trackLoad);
  windSound = loadSound("assets/wind.mp3", _trackLoad);
  thrusterSound = loadSound("assets/thruster.mp3", _trackLoad);
  shootSound = loadSound("assets/shoot.mp3", _trackLoad);
  hitSound = loadSound("assets/hit.mp3", _trackLoad);
  explosionSound = loadSound("assets/explosion.mp3", _trackLoad);
  laserSound = loadSound("assets/Lazer.mp3", _trackLoad);
  chargeSound = loadSound("assets/Charge.mp3", _trackLoad);
  shieldSound = loadSound("assets/shield.mp3", _trackLoad);
  damageSound = loadSound("assets/damage.mp3", _trackLoad);
  fieldSound = loadSound("assets/field.mp3", _trackLoad);
  fireworkSound = loadSound("assets/firework.mp3", _trackLoad);
  electricSound = loadSound("assets/electric.mp3", _trackLoad);
  boomSound = loadSound("assets/boom.mp3", _trackLoad);
}

// SETUP() — MAIN INITIALIZATION
// =========================================================

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  gradientBuffer = createGraphics(width, height);

  let scaleFactor = min(width / BASE_W, height / BASE_H);
  uiScaleX = scaleFactor;
  uiScaleY = scaleFactor;

  uiFont = "Courier New";
  loadFont("assets/Upheavtt.ttf", (f) => { uiFont = f; });

  noStroke();
  generateFloorTexture();
  
  initMenu();
  initGame();

  userStartAudio();

  let loadingScreen = document.getElementById("loadingScreen");
  if (loadingScreen) {
    let fill = document.getElementById("loadingBarFill");
    let label = document.getElementById("loadingPercent");
    if (fill) fill.style.width = "100%";
    if (label) label.textContent = "100%";
    setTimeout(() => {
      loadingScreen.classList.add("hidden");
      setTimeout(() => loadingScreen.remove(), 450);
    }, 150);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  gradientBuffer = createGraphics(width, height);

  let scaleFactor = min(width / BASE_W, height / BASE_H);
  uiScaleX = scaleFactor;
  uiScaleY = scaleFactor;

  generateFloorTexture();
}

// MOUSE CLICK — ONLY handles play button + click stars
// =========================================================

function mousePressed() {
  // Handle Pause Menu Click
  if (isPaused) {
    let aspect = resumeBtnImg.width / resumeBtnImg.height;
    let btnH = 120 * uiScaleY;
    let btnW = btnH * aspect;
    let btnX = width / 2 - btnW / 2;
    let btnY = height / 2 - btnH / 2;

    if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
      // Resume Game
      isPaused = false;
      adjustGameTimers(millis() - pauseStartTime);
      loop();
    }
    return; // Prevent other clicks while paused
  }

  userStartAudio();
  if (gameState === "menu") {
    menuMousePressed();
  } else {
    gameMousePressed();
  }
}

function mouseReleased() {
  if (gameState === "game") {
    gameMouseReleased();
  }
}

// DRAW LOOP
// =========================================================

function draw() {
  if (typeof updateMobileControlsVisibility === "function") {
    updateMobileControlsVisibility(gameState === "game" && !isPaused);
  }

  if (gameState === "menu") {
    if (thrusterSound.isPlaying()) thrusterSound.stop();
    if (laserSound.isPlaying()) laserSound.stop();
    if (chargeSound.isPlaying()) chargeSound.stop();
    if (shieldSound.isPlaying()) shieldSound.stop();
    if (damageSound.isPlaying()) damageSound.stop();
    if (fieldSound.isPlaying()) fieldSound.stop();
    if (fireworkSound.isPlaying()) fireworkSound.stop();
    drawMenu();
    if (transitionAlpha > 0) fadeOutMenu();
  } else {
    // Update Boost Energy
    if (isBoosting) {
      if (boostEnergy > 0) {
        boostEnergy -= BOOST_DRAIN * timeScale;
      }
      lastBoostTime = millis();
    } else {
      if (millis() - lastBoostTime > BOOST_DELAY) {
        boostEnergy += BOOST_RECHARGE * timeScale;
      }
    }
    boostEnergy = constrain(boostEnergy, 0, BOOST_MAX);

    let boostActive = isBoosting && boostEnergy > 0;

    // Thruster sound logic
    let isThrusting = keyIsDown(87) || keyIsDown(UP_ARROW) || boostActive || mobileThrust;

    if (isThrusting) {
      if (!thrusterSound.isPlaying()) {
        thrusterSound.loop();
        thrusterSound.setVolume(0.6);
      }
      thrusterSound.setVolume(boostActive ? 1.2 : 0.6, 0.1);
    } else {
      if (thrusterSound.isPlaying()) thrusterSound.stop();
    }

    // Handle boost logic
    let originalGif = rocketGif;
    if (boostActive) {
      rocketGif = rocketBoostGif;
      // Apply boost acceleration
      if (rocketVel) {
        let boostForce = p5.Vector.fromAngle(rocketAngle);
        boostForce.mult(0.5); // Boost strength
        rocketVel.add(p5.Vector.mult(boostForce, timeScale));
      }
    }

    // Camera follow logic
    if (rocketPos && camPos) {
      camPos.y = lerp(camPos.y, rocketPos.y, 0.1);
    }

    drawGame();

    // Restore original gif
    if (boostActive) {
      rocketGif = originalGif;
    }

    if (isPaused) {
      drawPauseScreen();
      noLoop();
    }
  }
}

// WIND CONTROLS (A / D)
// =========================================================

function keyPressed() {
  if (key === 'Escape') {
    if (gameState === "game") {
      if (!isPaused) {
        isPaused = true;
        pauseStartTime = millis();
      } else {
        isPaused = false;
        adjustGameTimers(millis() - pauseStartTime);
        loop();
      }
    }
  }

  if (key === ' ') isBoosting = true;
  gameKeyPressed();
}

function keyReleased() {
  if (key === ' ') isBoosting = false;
  gameKeyReleased();
}

function generateFloorTexture() {
  let w = width;
  let h = 400 * uiScaleY;
  floorBuffer = createGraphics(w, h);
  floorBuffer.noStroke();
  
  let blockSize = 8 * uiScaleX;
  
  for (let x = 0; x < w; x += blockSize) {
    for (let y = 0; y < h; y += blockSize) {
      // Dusty rose / pinkish-brown base
      let r = random(160, 180);
      let g = random(100, 120);
      let b = random(100, 120);

      if (random() < 0.1) { r -= 15; g -= 15; b -= 15; }
      if (random() < 0.05) { r += 15; g += 15; b += 15; }
      floorBuffer.fill(r, g, b);
      floorBuffer.rect(x, y, blockSize, blockSize);
    }
  }
  
  floorBuffer.fill(200, 140, 140);
  floorBuffer.rect(0, 0, w, blockSize);
  floorBuffer.fill(130, 80, 80);
  floorBuffer.rect(0, blockSize, w, blockSize);
}

function drawPauseScreen() {
  // Dim Overlay
  push();
  fill(0, 150);
  noStroke();
  rect(0, 0, width, height);
  
  // Resume Button
  imageMode(CENTER);
  let aspect = resumeBtnImg.width / resumeBtnImg.height;
  let btnH = 120 * uiScaleY;
  let btnW = btnH * aspect;
  image(resumeBtnImg, width / 2, height / 2, btnW, btnH);
  pop();
}