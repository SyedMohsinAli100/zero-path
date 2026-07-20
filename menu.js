// ==============================
// MENU STATE
// ==============================

function initMenu() {
  transitionAlpha = 0;

  menuRocket = {
    pos: createVector(0, 0),
    vel: createVector(1.2 * uiScaleX, -1.2 * uiScaleY),
    alpha: 0,
    state: 'waiting',
    nextLaunchTime: millis() + 1000,
    particles: []
  };

  // Reset Music State (if returning from boss fight)
  if (typeof bossMusic !== 'undefined' && bossMusic.isPlaying()) {
    bossMusic.stop();
  }
  if (typeof bgMusic !== 'undefined') {
    if (!bgMusic.isPlaying()) bgMusic.loop();
    bgMusic.setVolume(0.5, 1.0);
  }
}

// ==============================
// DRAW MENU
// ==============================

function drawMenu() {
  drawMenuGradient();

  // SUN (original PNG placement)
  imageMode(CENTER);
  image(
    sunImg,
    width / 2,
    height - (200 * uiScaleY),
    400 * uiScaleX,
    400 * uiScaleY
  );
  imageMode(CORNER);

  // BACKGROUND ELEMENTS
  drawMenuWorld();
  updateFlyingPlanes();

  // LOGO
  imageMode(CENTER);
  image(
    logoImg,
    width / 2,
    350 * uiScaleY,
    750 * uiScaleX,
    250 * uiScaleY
  );
  imageMode(CORNER);

  // PLAY BUTTON
  let btnW = 250 * uiScaleX;
  let btnH = 100 * uiScaleY;
  let btnY = height / 2 + 10 * uiScaleY;

  imageMode(CENTER);
  image(playBtnImg, width / 2, btnY, btnW, btnH);
  imageMode(CORNER);

  drawClickStars();
  drawMouseTrail();

  if (transitionAlpha > 0) fadeOutMenu();
}

// ==============================
// MENU GRADIENT (ORIGINAL SUNSET)
// ==============================

function drawMenuGradient() {
  let topCol = color(145, 80, 180);   // purple
  let midCol = color(220, 90, 150);   // pink
  let botCol = color(255, 170, 120);  // orange / peach

  gradientBuffer.clear();
  gradientBuffer.noStroke();

  for (let y = 0; y < height; y++) {
    let n = y / height;
    let c = n < 0.5
      ? lerpColor(topCol, midCol, n * 2)
      : lerpColor(midCol, botCol, (n - 0.5) * 2);

    gradientBuffer.stroke(c);
    gradientBuffer.line(0, y, width, y);
  }

  image(gradientBuffer, 0, 0);
}

// ==============================
// MENU WORLD ELEMENTS ONLY
// ==============================

function drawMenuWorld() {
  // STARS
  for (let s of stars) {
    let flicker = sin(frameCount * s.flickerSpeed + s.flickerOffset) * 40;
    fill(s.baseBrightness + flicker);
    ellipse(s.x, s.y, 2, 2);
  }

  updateShootingStars();
  updateSnow();

  // WIND
  windSpeed += (windTarget - windSpeed) * windAccel;

  // CLOUDS (original height)
  image(cloudImg, cloudX1, 30 * uiScaleY, width, height / 2);
  image(cloudImg, cloudX2, 30 * uiScaleY, width, height / 2);

  cloudX1 -= scrollSpeed + windSpeed;
  cloudX2 -= scrollSpeed + windSpeed;

  if (cloudX1 <= -width) cloudX1 = width;
  if (cloudX2 <= -width) cloudX2 = width;

  updateAndDrawMenuRocket();

  // CITY
  image(
    cityImg,
    0,
    height - cityImg.height * uiScaleY,
    width,
    cityImg.height * uiScaleY
  );
}

// ==============================
// MENU INPUT
// ==============================

function menuMousePressed() {
  let btnW = 250 * uiScaleX;
  let btnH = 100 * uiScaleY;
  let btnX = width / 2 - btnW / 2;
  let btnY = height / 2 + 10 * uiScaleY;

  let clicked =
    mouseX > btnX &&
    mouseX < btnX + btnW &&
    mouseY > btnY &&
    mouseY < btnY + btnH;

  if (clicked) {
    transitionAlpha = 1;
    return true;
  }

  // CLICK STAR EFFECT
  clickStars.push({
    x: mouseX,
    y: mouseY,
    alpha: 255,
    size: random(6, 12) * max(uiScaleX, uiScaleY)
  });

  dingSound.setVolume(0.05);
  dingSound.play();

  return false;
}

// ==============================
// FADE TRANSITION
// ==============================

function fadeOutMenu() {
  transitionAlpha += 0.03;

  push();
  tint(255, 255 - transitionAlpha * 255);
  imageMode(CENTER);

  image(
    logoImg,
    width / 2,
    350 * uiScaleY,
    750 * uiScaleX,
    250 * uiScaleY
  );

  image(
    playBtnImg,
    width / 2,
    height / 2 + 10 * uiScaleY,
    250 * uiScaleX,
    100 * uiScaleY
  );

  pop();

  if (transitionAlpha >= 1.2) {
    gameState = "game";
    initGame();
  }
}

function updateAndDrawMenuRocket() {
  if (!menuRocket) return;

  // Update and draw particles
  for (let i = menuRocket.particles.length - 1; i >= 0; i--) {
    let p = menuRocket.particles[i];
    p.pos.add(p.vel);
    p.alpha -= 3;
    p.size *= 0.96;

    if (p.alpha <= 0) {
      menuRocket.particles.splice(i, 1);
    } else {
      fill(255, 230, 150, p.alpha);
      noStroke();
      ellipse(p.pos.x, p.pos.y, p.size);
    }
  }

  if (menuRocket.state === 'waiting') {
    if (millis() > menuRocket.nextLaunchTime) {
      menuRocket.state = 'flying';
      menuRocket.pos.set(-120 * uiScaleX, height + 120 * uiScaleY);
      menuRocket.alpha = 180;
    }
  } else {
    menuRocket.pos.add(menuRocket.vel);

    // Spawn trail particles
    if (frameCount % 3 === 0 && menuRocket.alpha > 10) {
      let spawnX = menuRocket.pos.x - 15 * uiScaleX + random(-3, 3);
      let spawnY = menuRocket.pos.y + 15 * uiScaleY + random(-3, 3);
      menuRocket.particles.push({
        pos: createVector(spawnX, spawnY),
        vel: createVector(random(-0.3, 0.3), random(0.3, 0.8)),
        alpha: menuRocket.alpha * 0.6,
        size: random(4, 8) * uiScaleX
      });
    }

    if (menuRocket.pos.y < height * 0.3) {
      menuRocket.alpha -= 2;
    }

    if (menuRocket.alpha <= 0) {
      menuRocket.state = 'waiting';
      menuRocket.nextLaunchTime = millis() + 5000;
    } else {
      push();
      translate(menuRocket.pos.x, menuRocket.pos.y);
      rotate(PI / 4);
      tint(255, menuRocket.alpha);
      imageMode(CENTER);
      image(rocketGif, 0, 0, 40 * uiScaleX, 50 * uiScaleY);
      pop();
    }
  }
}
