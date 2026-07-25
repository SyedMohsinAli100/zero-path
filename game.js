function initGame() {
cloudX2 = width;

  // Update world limits
  maxAlt = 60000;
  dangerAlt = 10000;

  stars = [];
  spaceObjects = [];
  dustParticles = [];
  asteroids = [];

  if (gameState === "game") {
    // 1. Deep background stars (New: Very high count, very small, very faded, no flicker)
    for (let i = 0; i < 800; i++) {
      stars.push({
        x: random(width),
        y: random(height),
        baseBrightness: random(30, 80),
        flickerSpeed: 0,
        flickerOffset: 0,
        revealAlt: random(0, 60000),
        size: random(0.5, 1.0)
      });
    }

    // 2. Background stars (Existing: Higher count, smaller, faded, minimal/no flicker)
    for (let i = 0; i < 600; i++) {
      stars.push({
        x: random(width),
        y: random(height),
        baseBrightness: random(50, 150),
        flickerSpeed: 0,
        flickerOffset: 0,
        revealAlt: random(0, 60000),
        size: random(0.8, 1.5)
      });
    }

    // 3. Primary stars (Existing: Medium count, flickering, normal brightness)
    for (let i = 0; i < 300; i++) {
      stars.push({
        x: random(width),
        y: random(height),
        baseBrightness: random(180, 255),
        flickerSpeed: random(0.005, 0.02),
        flickerOffset: random(1000),
        revealAlt: random(0, 60000), // Staggered appearance
        size: 2
      });
    }

    // 4. Bright distant stars (New: Very low count, brighter, slightly larger, static/slow flicker)
    for (let i = 0; i < 40; i++) {
      stars.push({
        x: random(width),
        y: random(height),
        baseBrightness: 255,
        flickerSpeed: random(0.001, 0.003),
        flickerOffset: random(1000),
        revealAlt: random(0, 60000),
        size: random(2.2, 3.0)
      });
    }

    // Initialize Space Objects (Planets/Galaxy/Blackhole)
    let groundY = height - 300 * uiScaleY;
    // Compressed altitudes for parallax effect (objects move slower than camera)
    // Increased sizes for monumental feel
    let assets = [
      { img: marsImg, alt: 3750, size: 600 },
      { img: jupiterImg, alt: 7500, size: 1200 },
      { img: saturnImg, alt: 11250, size: 1350 },
      { img: neptuneImg, alt: 15000, size: 950 }
    ];

    for (let a of assets) {
      let aspect = a.img.width > 1 ? a.img.height / a.img.width : 1;
      spaceObjects.push({
        img: a.img,
        offsetX: random(-width * 0.3, width * 0.3), // Fixed horizontal offset from camera center
        y: groundY - a.alt,
        w: a.size * max(uiScaleX, uiScaleY),
        h: (a.size * aspect) * max(uiScaleX, uiScaleY)
      });
    }

    // Spawn Asteroids (Pre-spawned in world)
    // Visible from mid-space (approx 12000) up to max altitude
    // Reduced count significantly, mostly large ones
    for (let i = 0; i < 15; i++) {
      let alt;
      let r = random();
      // Density bias: Heavy concentration in the middle (28k-38k)
      if (r < 0.2) {
        alt = random(12000, 55000); // Sparse everywhere
      } else if (r < 0.5) {
        alt = random(20000, 45000); // Medium band
      } else {
        alt = random(28000, 38000); // Dense core
      }

      let s = random(200, 350); // Much larger base size
      // 30% chance to be massive
      if (random() < 0.3) {
        s = random(400, 600);
      }

      asteroids.push({
        x: random(width),
        y: groundY - alt,
        size: s * max(uiScaleX, uiScaleY),
        vx: random(-0.5, 0.5), // Very slow horizontal drift
        rotation: random(TWO_PI),
        rotSpeed: random(-0.005, 0.005) // Slow rotation
      });
    }
  } else {
    // MENU STARS: Preserve original look (top half only)
    for (let i = 0; i < 80; i++) {
      stars.push({
        x: random(width),
        y: random(height / 2.5),
        baseBrightness: random(150, 255),
        flickerSpeed: random(0.005, 0.02),
        flickerOffset: random(1000),
        revealAlt: 0,
        size: 2
      });
    }
  }

  // Plane initial positions
  planesLeft.push({
    x: -300,
    y: 350 * uiScaleY,
    speed: 0.8,
    size: 200 * max(uiScaleX, uiScaleY)
  });

  planesRight.push({
    x: width + 300,
    y: 400 * uiScaleY,
    speed: 0.8,
    size: 200 * max(uiScaleX, uiScaleY)
  });

  // Rocket initial position
  rocketPos = createVector(width / 2, height - 300 * uiScaleY);
  rocketVel = createVector(0, 0);
  rocketAngle = -PI / 2;
  rocketAngularVel = 0;
  camPos = createVector(width / 2, height - 300 * uiScaleY);
  altitude = 0;
  boostParticles = [];
  bullets = [];
  enemies = [];
  explosions = [];
  totalEnemiesSpawned = 0;
  rocketHP = 5; // ROCKET's HEALTH -------------------------------------------------------------------------------------------------------------------------
  invincibleEndTime = 0;
  playerDeathState = 'alive';
  playerDeathTimer = 0;
  playerDeathFadeAlpha = 0;
  bulletCharges = MAX_CHARGES;
  nextRegenTime = 0;
  healthPickups = [];
  hasCrossedPointOfNoReturn = false;

  // Reset Time/Zoom
  timeScale = 1.0;
  targetTimeScale = 1.0;
  zoomScale = 1.0;
  targetZoomScale = 1.0;

  // Laser reset
  laserActive = false;
  laserEndTime = 0;
  laserCooldownEnd = 0;
  isChargingLaser = false;
  chargeStartTime = 0;
  if (laserSound.isPlaying()) laserSound.stop();
  if (chargeSound.isPlaying()) chargeSound.stop();
  if (shieldSound.isPlaying()) shieldSound.stop();
  if (damageSound.isPlaying()) damageSound.stop();
  if (fieldSound.isPlaying()) fieldSound.stop();
  if (bossMusic && bossMusic.isPlaying()) bossMusic.stop();
  if (blastGif) blastGif.pause();

  // Shield reset
  isShieldActive = false;
  shieldEndTime = 0;
  shieldStartTime = 0;
  shieldCooldownEnd = 0;
  heldEnemy = null;
  heldMissile = null;
  heldAsteroid = null;
  teleGrabTime = 0;
  teleCooldownEnd = 0;
  abilityEnergy = ABILITY_MAX;

  // Boss System
  boss = null;
  bossMissiles = [];
  bossSpawned = false;
  bossAltThreshold = 50000;
  lastMissileTime = 0;
  shieldOverloadEndTime = 0;
  bossVulnerableEndTime = 0;
  cinematicWhiteoutAlpha = 0;
  fireworks = [];
  hasDefeatedBoss = false;
  groundArrivalTime = 0;
  creditsState = "none";
  creditsFadeAlpha = 0;
  creditsScrollY = 0;
  isPaused = false;
  pauseStartTime = 0;
  if (fireworkSound && fireworkSound.isPlaying()) fireworkSound.stop();
  if (electricSound && electricSound.isPlaying()) electricSound.stop();
  if (boomSound && boomSound.isPlaying()) boomSound.stop();

  // Ensure BG music is reset if restarting game
  if (bgMusic && bgMusic.isPlaying()) {
    bgMusic.setVolume(0.5, 1.0);
  }
}

function drawGame() {
  // Infinite boost: prevent energy depletion
  boostEnergy = BOOST_MAX;

  // Ability Energy Recharge (When not using abilities)
  let isUsingAbility = (heldEnemy || heldMissile || heldAsteroid || isChargingLaser || laserActive);
  if (!isUsingAbility) {
    // Recharge full in ~5 seconds
    abilityEnergy += (ABILITY_MAX / 300) * timeScale;
  }
  abilityEnergy = constrain(abilityEnergy, 0, ABILITY_MAX);

  // Telekinesis Sound Logic
  if (heldEnemy || heldMissile || heldAsteroid) {
    if (!fieldSound.isPlaying()) {
      fieldSound.setVolume(0.25);
      fieldSound.loop();
    }
  } else {
    if (fieldSound.isPlaying()) fieldSound.stop();
  }

  drawGameGradient();

  drawSkyStars();

  // Time Dilation & Zoom Logic (Near Miss overrides speed-based FOV while active)
  if (millis() > nearMissResetTime) {
    targetTimeScale = 1.0;

    // Dynamic FOV: zoom out at high speed so you can see what's ahead,
    // smoothly zoom back in as you slow down. Suppressed near the base/floor
    // so the ground area never feels distant, and pushed further out while
    // the boost (blue blaster) is active.
    let speedMag = (rocketVel) ? rocketVel.mag() : 0;
    let baseZoomAmount = constrain(map(speedMag, 3, 11, 1.0, 0.8), 0.8, 1.0);

    let baseZoneAlt = 350 * uiScaleY; // near-ground buffer, no zoom-out here
    let nearBaseT = constrain(map(altitude, 0, baseZoneAlt, 0, 1), 0, 1);
    // nearBaseT: 0 right at the ground (force zoom = 1.0), 1 once clear of the base zone
    let speedZoom = lerp(1.0, baseZoomAmount, nearBaseT);

    if (isBoosting) {
      speedZoom = constrain(speedZoom - 0.08, 0.68, 1.0);
    }

    targetZoomScale = speedZoom;
  }
  timeScale = lerp(timeScale, targetTimeScale, 0.1);
  zoomScale = lerp(zoomScale, targetZoomScale, 0.06);

  // World Camera Transform
  push();
  
  // Apply Zoom centered on screen
  translate(width / 2, height / 2);
  scale(zoomScale);
  translate(-width / 2, -height / 2);

  let shakeX = 0;
  let shakeY = 0;
  if (laserActive) {
    shakeX = random(-1.5, 1.5) * uiScaleX;
    shakeY = random(-1.5, 1.5) * uiScaleY;
  }
  translate(width / 2 - camPos.x + shakeX, height / 2 - camPos.y + shakeY);

  drawWorldElements();
  updateDust();
  
  updateFlyingPlanes();
  updateShootingStars();
  updateAndDrawAsteroids();
  updateBoostParticles();
  updateBullets();
  updateEnemies();
  updateAndDrawBoss();
  updateExplosions();
  updateHealthPickups();
  updateAndDrawLaser();
  updateAndDrawFireworks();
  updateAndDrawBalloon();

  // Bullet Regeneration
  if (bulletCharges < MAX_CHARGES && millis() > nextRegenTime) {
    bulletCharges++;
    nextRegenTime = millis() + CHARGE_REGEN_RATE;
  }

  pop();

  drawClickStars();
  drawMouseTrail();
  drawAltitudeIndicator();
  drawHP();
  drawEnergyBar();
  drawBulletUI();
  drawEnemyIndicators();
  drawAsteroidIndicators();
  drawBossHealthBar();

  // Cinematic Whiteout Overlay
  if (cinematicWhiteoutAlpha > 0) {
    push();
    fill(255, cinematicWhiteoutAlpha);
    noStroke();
    rect(0, 0, width, height);
    pop();
  }

  updateAndDrawCredits();

  // Handle Player Death Sequence
  if (playerDeathState !== 'alive') {
    let elapsed = millis() - playerDeathTimer;

    if (playerDeathState === 'exploding') {
      // Wait for 3 seconds while explosion plays
      if (elapsed > 2000) {
        playerDeathState = 'fading';
        playerDeathTimer = millis(); // Reset timer for fade
      }
    } else if (playerDeathState === 'fading') {
      let fadeElapsed = millis() - playerDeathTimer;
      playerDeathFadeAlpha = map(fadeElapsed, 0, 2000, 0, 255);
      playerDeathFadeAlpha = constrain(playerDeathFadeAlpha, 0, 255);

      push();
      fill(0, playerDeathFadeAlpha);
      noStroke();
      rect(0, 0, width, height);

      if (gameOverImg) {
        tint(255, playerDeathFadeAlpha);
        imageMode(CENTER);
        let imgW = 600 * uiScaleX;
        let imgH = (gameOverImg.height / gameOverImg.width) * imgW;
        image(gameOverImg, width / 2, height / 2, imgW, imgH);
      }
      pop();
    }
  }
}

function updateAndDrawAsteroids() {
  for (let i = asteroids.length - 1; i >= 0; i--) {
    let a = asteroids[i];

    // Store previous position for throw velocity calculation
    if (typeof a.prevX === 'undefined') { a.prevX = a.x; a.prevY = a.y; }
    else { a.prevX = a.x; a.prevY = a.y; }

    if (a === heldAsteroid) {
      // --- TELEKINESIS HELD ---
      abilityEnergy -= (ABILITY_MAX / 180) * timeScale; // Drain over ~3s
      if (abilityEnergy <= 0) {
        heldAsteroid = null;
        laserCooldownEnd = millis() + 2000;
        teleCooldownEnd = millis() + 3000;
      } else {
        // Follow mouse
        let worldMx = mouseX - width / 2 + camPos.x;
        let worldMy = mouseY - height / 2 + camPos.y;
        
        a.x = lerp(a.x, worldMx, 0.1);
        a.y = lerp(a.y, worldMy, 0.1);

        // Visuals: Lightning Beam
        let noseOffset = 60 * uiScaleY;
        let startPos = createVector(
          rocketPos.x + cos(rocketAngle) * noseOffset,
          rocketPos.y + sin(rocketAngle) * noseOffset
        );
        let aPos = createVector(a.x, a.y);
        let distToObj = p5.Vector.dist(startPos, aPos);
        let segments = floor(distToObj / (25 * max(uiScaleX, uiScaleY)));
        segments = max(segments, 5);
        let lightningPoints = [startPos];

        for (let k = 1; k < segments; k++) {
          let t = k / segments;
          let baseP = p5.Vector.lerp(startPos, aPos, t);
          let dir = p5.Vector.sub(aPos, startPos).normalize();
          let perp = createVector(-dir.y, dir.x);
          let flowSpeed = frameCount * 0.2;
          let noiseVal = noise(k * 0.5 + flowSpeed);
          let jitter = map(noiseVal, 0, 1, -1, 1);
          if (random() < 0.5) jitter += random(-0.5, 0.5);
          let amp = 15 * max(uiScaleX, uiScaleY);
          perp.mult(jitter * amp);
          baseP.add(perp);
          lightningPoints.push(baseP);
        }
        lightningPoints.push(aPos);

        push();
        noFill();
        strokeJoin(ROUND);
        stroke(140, 0, 255, random(60, 100));
        strokeWeight(random(8, 14) * max(uiScaleX, uiScaleY));
        beginShape();
        for (let p of lightningPoints) vertex(p.x, p.y);
        endShape();
        stroke(230, 200, 255, 255);
        strokeWeight(random(2, 5) * max(uiScaleX, uiScaleY));
        beginShape();
        for (let p of lightningPoints) vertex(p.x, p.y);
        endShape();
        pop();
      }
    } else if (a.isThrown) {
      // --- THROWN ---
      if (a.throwVel) {
        a.x += a.throwVel.x * timeScale;
        a.y += a.throwVel.y * timeScale;
      }

      // Collision: Enemies
      for (let j = enemies.length - 1; j >= 0; j--) {
        let e = enemies[j];
        if (dist(a.x, a.y, e.pos.x, e.pos.y) < (a.size + e.size) / 2) {
          e.hp = 0; // Destroy enemy
          explosionSound.play();
          explosions.push({ x: e.pos.x, y: e.pos.y, size: e.size * 1.5, startTime: millis() });
          
          // Destroy asteroid on impact
          explosions.push({ x: a.x, y: a.y, size: a.size, startTime: millis() });
          asteroids.splice(i, 1);
          break; 
        }
      }
      if (i >= asteroids.length || asteroids[i] !== a) continue;

      // Collision: Boss
      if (boss) {
        let d = dist(a.x, a.y, boss.pos.x, boss.pos.y);
        let isBossVulnerable = millis() < bossVulnerableEndTime;
        let hitRadius = isBossVulnerable ? boss.size / 2 : (boss.size * 1.1) / 2;
        
        if (d < hitRadius + a.size/2) {
             if (isBossVulnerable) {
                 boss.hp -= 20; // Massive damage
                 explosionSound.play();
                 explosions.push({ x: a.x, y: a.y, size: a.size * 1.5, startTime: millis() });
                 asteroids.splice(i, 1);
                 continue;
             } else {
                 // Hit shield
                 hitSound.setVolume(0.8);
                 hitSound.play();
                 asteroids.splice(i, 1);
                 continue;
             }
        }
      }

      // Off-screen cleanup
      if (abs(a.x - camPos.x) > width + 500 || abs(a.y - camPos.y) > height + 500) {
        asteroids.splice(i, 1);
        continue;
      }
    } else {
      // --- NORMAL MOVEMENT ---
      a.x += a.vx * timeScale;
      a.rotation += a.rotSpeed * timeScale;

      // Horizontal Wrapping
      if (a.x > width + 200) a.x = -200;
      if (a.x < -200) a.x = width + 200;
    }

    // Visibility Check (Only draw if near camera)
    if (a.y > camPos.y - height / 2 - 300 && a.y < camPos.y + height / 2 + 300) {
      push();
      translate(a.x, a.y);
      
      if (a === heldAsteroid) {
         rotate(a.rotation + sin(millis() * 0.02) * 0.1); // Wobble
         drawingContext.shadowBlur = 20 + sin(millis() * 0.01) * 5;
         drawingContext.shadowColor = '#B432FF';
      } else {
         rotate(a.rotation);
         drawingContext.shadowBlur = 0;
      }
      
      imageMode(CENTER);
      image(asteroidImg, 0, 0, a.size, a.size);
      pop();

      // Collision with Rocket (Normal Drift or Thrown self-hit)
      if (a !== heldAsteroid && playerDeathState === 'alive') {
          let d = dist(rocketPos.x, rocketPos.y, a.x, a.y);
          if (d < a.size / 2 + 40 * uiScaleX) {
            
            // Calculate relative impact speed
            let astVel = createVector(a.vx, 0);
            if (a.isThrown && a.throwVel) astVel = a.throwVel;
            let relVel = p5.Vector.sub(rocketVel, astVel);
            let impactSpeed = relVel.mag();
            let damageThreshold = 5.0; // Speed required to take damage

            if (!isShieldActive && impactSpeed > damageThreshold) {
              if (millis() > invincibleEndTime) {
                rocketHP--;
                damageSound.setVolume(0.6);
                damageSound.play();
                invincibleEndTime = millis() + 1000; 
                if (rocketHP <= 0) triggerPlayerDeath();
              }
            }

            if (a.isThrown) {
                // Destroy if thrown and hits player
                explosions.push({ x: a.x, y: a.y, size: a.size, startTime: millis() });
                asteroids.splice(i, 1);
            } else {
                // Bounce Back Force (Normal)
                let bounceForce = p5.Vector.sub(rocketPos, createVector(a.x, a.y));
                bounceForce.normalize();
                bounceForce.mult(8); 
                rocketVel.add(bounceForce);
            }
          }
      }
    }
  }
}

function drawGameGradient() {
  // SAME sunset palette as menu
  let menuTop = color(145, 80, 180);   // purple
  let menuMid = color(220, 90, 150);   // pink
  let menuBot = color(255, 170, 120);  // peach / orange

  // Night tones (for higher altitude later)
  let nightTop = color(40, 20, 80);
  let nightMid = color(60, 30, 100);
  let nightBot = color(90, 50, 120);

  // Deep space (pure black)
  let black = color(0, 0, 0);

  let topCol, midCol, botCol;

  // Darkening progression: Sunset -> Night -> Black
  // Reach "Night" colors earlier (at 50% of danger altitude)
  // Reach "Black" earlier (at 80% of max altitude)
  let nightAlt = dangerAlt * 0.5;
  let blackAlt = maxAlt * 0.8;

  if (altitude < nightAlt) {
    let amt = constrain(altitude / nightAlt, 0, 1);
    topCol = lerpColor(menuTop, nightTop, amt);
    midCol = lerpColor(menuMid, nightMid, amt);
    botCol = lerpColor(menuBot, nightBot, amt);
  } else {
    let amt = constrain(map(altitude, nightAlt, blackAlt, 0, 1), 0, 1);
    topCol = lerpColor(nightTop, black, amt);
    midCol = lerpColor(nightMid, black, amt);
    botCol = lerpColor(nightBot, black, amt);
  }

  gradientBuffer.clear();
  gradientBuffer.noStroke();

  for (let y = 0; y < height; y++) {
    let n = y / height;
    let c =
      n < 0.5
        ? lerpColor(topCol, midCol, n * 2)
        : lerpColor(midCol, botCol, (n - 0.5) * 2);

    gradientBuffer.stroke(c);
    gradientBuffer.line(0, y, width, y);
  }

  image(gradientBuffer, 0, 0);
}

function updateAndDrawBalloon() {
  if (playerDeathState !== 'alive') return;

  let isFlying = false;
  let isCinematic = boss && boss.deathState !== 'alive';

  if (!isCinematic) {

  // Input
  let turnMult = (isBoosting) ? 4.0 : 1.0;

  // Rotation
  if (keyIsDown(65) || keyIsDown(LEFT_ARROW) || mobileLeft) { // A
    rocketAngularVel -= 0.006 * turnMult * timeScale;
  }
  if (keyIsDown(68) || keyIsDown(RIGHT_ARROW) || mobileRight) { // D
    rocketAngularVel += 0.006 * turnMult * timeScale;
  }

  rocketAngularVel *= (1 - (0.08 * timeScale)); // Friction approx
  rocketAngularVel = constrain(rocketAngularVel, -0.025 * turnMult, 0.025 * turnMult);
  rocketAngle += rocketAngularVel * timeScale;

  // Thrust
  if (keyIsDown(87) || keyIsDown(UP_ARROW) || mobileThrust) { // W
    let force = p5.Vector.fromAngle(rocketAngle);
    
    let thrustPower = 0.5;
    if (isBoosting) thrustPower *= 1.5;
    
    force.mult(thrustPower); // Thrust power
    rocketVel.add(p5.Vector.mult(force, timeScale));
    isFlying = true;
  }

  // Backward
  if (keyIsDown(83) || keyIsDown(DOWN_ARROW) || mobileBack) { // S
    let force = p5.Vector.fromAngle(rocketAngle);
    force.mult(-0.2);
    rocketVel.add(p5.Vector.mult(force, timeScale));
  }

  // Gravity
  rocketVel.y += 0.15 * timeScale;

  // Friction
  rocketVel.mult(1 - (0.02 * timeScale));

  // Update Position
  rocketPos.add(p5.Vector.mult(rocketVel, timeScale));

  // Horizontal Constraint
  rocketPos.x = constrain(rocketPos.x, 50 * uiScaleX, width - 50 * uiScaleX);

  // Floor collision
  let floorCollisionOffset = 25 * uiScaleY;
  if (rocketPos.y > height - 100 * uiScaleY + floorCollisionOffset) {
    // Crash detection (High speed impact)
    if (rocketVel.y > 12) {
      triggerPlayerDeath();
      return;
    }
    rocketPos.y = height - 100 * uiScaleY + floorCollisionOffset;
    rocketVel.y *= -0.5;
  }

  // Ceiling collision (Max Altitude)
  let ceilingY = (height - 300 * uiScaleY) - maxAlt;
  if (rocketPos.y < ceilingY) {
    rocketPos.y = ceilingY;
    if (rocketVel.y < 0) rocketVel.y = 0;
  }

  // Update Altitude
  altitude = (height - 300 * uiScaleY) - rocketPos.y;
  altitude = max(0, altitude);

  } // End isCinematic check

  // Camera Follow — catches up faster when climbing/falling quickly so the
  // rocket doesn't drift toward the edge of the screen at high vertical speed.
  let vertSpeed = abs(rocketVel.y);
  let camLerpRate = constrain(map(vertSpeed, 0, 9, 0.05, 0.2), 0.05, 0.2);
  camPos.y = lerp(camPos.y, rocketPos.y, camLerpRate);
  camPos.y = min(camPos.y, height / 2);

  // Upper world boundary (max altitude)
  let limitY = (height - 300 * uiScaleY) - maxAlt;
  camPos.y = max(camPos.y, limitY);

  // Draw rocket
  push();
  translate(rocketPos.x, rocketPos.y);
  rotate(rocketAngle + PI / 2);
  imageMode(CENTER);

  if (millis() < invincibleEndTime && Math.floor(millis() / 100) % 2 === 0) {
    tint(255, 0, 0);
  }

  if (isFlying) {
    image(rocketGif, 0, 0, 100 * uiScaleX, 125 * uiScaleY);
  } else {
    image(rocketImg, 0, 0, 100 * uiScaleX, 125 * uiScaleY);
  }

  // Telekinesis Nose Glow (Purple)
  if (heldEnemy || heldMissile || heldAsteroid) {
    let localNoseY = -60 * uiScaleY;
    let elapsed = millis() - teleGrabTime;
    
    push();
    noStroke();
    
    // Warning Flash (> 2 seconds held)
    let isWarning = elapsed > 2000;
    let pulseSpeed = isWarning ? 0.05 : 0.015;
    let baseColor = isWarning && sin(millis() * 0.1) > 0 ? color(255, 100, 100) : color(180, 50, 255);

    let pulse = sin(millis() * pulseSpeed) * 0.3 + 0.7;
    
    fill(red(baseColor), green(baseColor), blue(baseColor), 150 * pulse);
    ellipse(0, localNoseY, 40 * max(uiScaleX, uiScaleY));
    fill(red(baseColor) + 40, green(baseColor) + 100, blue(baseColor), 200);
    ellipse(0, localNoseY, 15 * max(uiScaleX, uiScaleY));
    pop();
  }

  // Shield Visuals
  if (isShieldActive) {
    if (millis() > shieldEndTime) {
      isShieldActive = false;
    } else {
      let elapsed = millis() - shieldStartTime;
      let remaining = shieldEndTime - millis();
      let animScale = 1;
      let animAlpha = 255;

      // 1. Pop-in (0-150ms)
      if (elapsed < 150) {
        let t = elapsed / 150;
        // Overshoot effect
        animScale = t < 0.7 ? map(t, 0, 0.7, 0, 1.15) : map(t, 0.7, 1, 1.15, 1.0);
      } 
      // 2. Fade out (last 200ms)
      else if (remaining < 200) {
        let t = remaining / 200;
        animScale = t;
        animAlpha = t * 255;
      } 
      // 3. Pulse (Active)
      else {
        animScale = 1.0 + sin(elapsed * 0.01) * 0.02;
      }

      push();
      scale(animScale);
      
      // Glow / Soft Edge
      drawingContext.shadowBlur = 20;
      drawingContext.shadowColor = 'rgba(0, 255, 255, 0.6)';

      noFill();
      stroke(0, 255, 255, map(animAlpha, 0, 255, 0, 180));
      strokeWeight(3 * max(uiScaleX, uiScaleY));
      ellipse(0, 0, 140 * uiScaleX, 165 * uiScaleY);
      
      drawingContext.shadowBlur = 0;
      fill(0, 255, 255, map(animAlpha, 0, 255, 0, 50));
      noStroke();
      ellipse(0, 0, 130 * uiScaleX, 155 * uiScaleY);
      pop();
    }
  }
  pop();
}

function drawSkyStars() {
  // Global fade-in (Day -> Night)
  let globalAlpha = map(altitude, 500, 5000, 0, 255);
  globalAlpha = constrain(globalAlpha, 0, 255);

  for (let s of stars) {
    // Infinite star field based on camera position
    let parallaxX = (s.x - camPos.x * 0.1) % width;
    if (parallaxX < 0) parallaxX += width;
    
    let parallaxY = (s.y - camPos.y * 0.1) % height;
    if (parallaxY < 0) parallaxY += height;

    // Individual emergence based on altitude
    let revealFactor = 1;
    if (s.revealAlt > 0) {
      revealFactor = constrain(map(altitude, s.revealAlt, s.revealAlt + 5000, 0, 1), 0, 1);
    }

    let finalAlpha = globalAlpha * revealFactor;

    if (finalAlpha > 1) {
      let flicker = sin(frameCount * s.flickerSpeed + s.flickerOffset) * 40;
      fill(s.baseBrightness + flicker, finalAlpha);
      ellipse(parallaxX, parallaxY, s.size, s.size);
    }
  }
}

function adjustGameTimers(duration) {
  // Adjust all time-based variables by adding the pause duration
  lastBoostTime += duration;
  lastStarTime += duration;
  nextRegenTime += duration;
  
  laserEndTime += duration;
  laserCooldownEnd += duration;
  chargeStartTime += duration;
  
  shieldEndTime += duration;
  shieldStartTime += duration;
  shieldCooldownEnd += duration;
  shieldOverloadEndTime += duration;
  
  teleGrabTime += duration;
  teleCooldownEnd += duration;
  invincibleEndTime += duration;
  bossVulnerableEndTime += duration;
  groundArrivalTime += duration;

  if (boss) {
    boss.lastMissileTime += duration;
    boss.nextLaserTime += duration;
    boss.laserTimer += duration;
    boss.waveTimer += duration;
    boss.deathTimer += duration;
    boss.lastLaserHitTime += duration;
  }

  for (let e of enemies) e.spawnTime += duration;
  for (let ex of explosions) ex.startTime += duration;
}

function updateAndDrawCredits() {
  // Trigger when boss defeated and near ground
  if (hasDefeatedBoss && altitude < 3000) {
    if (groundArrivalTime === 0) {
      groundArrivalTime = millis();
      fireworkSound.setVolume(0.5);
      fireworkSound.loop();
    }

    // 15 seconds delay before fading
    if (millis() - groundArrivalTime > 15000) {
      if (creditsState === 'none') creditsState = 'fading';
    }
  }

  if (creditsState === 'fading') {
    creditsFadeAlpha += 2; // Smooth transition speed
    push();
    fill(0, creditsFadeAlpha);
    noStroke();
    rect(0, 0, width, height);
    pop();

    if (creditsFadeAlpha >= 255) {
      creditsState = 'rolling';
      creditsScrollY = height;
    }
  } else if (creditsState === 'rolling') {
    // Pure black screen
    push();
    background(0);
    
    fill(255);
    noStroke();
    textAlign(CENTER, TOP);
    textSize(24 * max(uiScaleX, uiScaleY));
    
    let leading = 40 * max(uiScaleX, uiScaleY);
    let textContent = [
      "Made by",
      "Syed Mohsin Ali",
      "Role No: F2044-0176",
      "Course: Pixel at Play",
      "",
      "Moral support at unreasonable hours",
      "",
      "Sound Designer:",
      "Mohsin Ali",
      "",
      "Physics Designer:",
      "Mohsin Ali",
      "",
      "Special Thanks to Miss Seher Chohan",
      "for being patient, encouraging curiosity, and making the",
      "process of learning playful and meaningful.",
      "One of the few teachers who makes creating feel",
      "safe, fun, and worth pushing further.",
"",
      "No rockets were harmed.",
      "Enemies, however, did not sign a waiver."
    ];

    for (let i = 0; i < textContent.length; i++) {
      text(textContent[i], width / 2, creditsScrollY + i * leading);
    }

    creditsScrollY -= 1 * uiScaleY; // Scroll speed
    pop();
  }
}

function updateEnemies() {
  let isCinematic = boss && boss.deathState !== 'alive';

  if (altitude > dangerAlt) hasCrossedPointOfNoReturn = true;

  // Spawn logic: High altitude only (darker background)
  // Gating: Stop spawning normal enemies if boss threshold reached or boss spawned
  if (hasCrossedPointOfNoReturn && !bossSpawned && altitude < bossAltThreshold && enemies.length < 3 && totalEnemiesSpawned < 5 && random() < 0.01) {
    let spawnX = camPos.x + random(-width / 2, width / 2);
    let spawnY = camPos.y - height / 2 - 150 * uiScaleY;
    let startSpeed = random(4, 6);
    enemies.push({
      pos: createVector(spawnX, spawnY),
      vel: createVector(0, 0),
      baseSpeed: startSpeed,
      speed: startSpeed,
      spawnTime: millis(),
      size: 100 * max(uiScaleX, uiScaleY),
      hp: 2,
      hasNearMissed: false
    });
    totalEnemiesSpawned++;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    let e = enemies[i];

    if (!isCinematic) {
    // Progressive speed increase based on age
    let age = (millis() - e.spawnTime) / 1000; // Age in seconds
    let speedIncrease = age * 0.1; // Speed increases slower (was 0.3)
    let maxSpeed = 9; // Reduced max speed (was 16)

    // Store previous position for velocity calculation
    if (!e.prevPos) e.prevPos = e.pos.copy();
    else e.prevPos.set(e.pos);

    e.speed = constrain(e.baseSpeed + speedIncrease, e.baseSpeed, maxSpeed);
    if (!e.vel) e.vel = createVector(0, 0);

    // Move toward rocket
    let desired = p5.Vector.sub(rocketPos, e.pos);
    desired.setMag(e.speed);
    let steer = p5.Vector.sub(desired, e.vel);
    steer.limit(0.15); // Limit turn rate (Reduce tracking)
    e.vel.add(p5.Vector.mult(steer, timeScale));
    e.vel.setMag(e.speed);
    e.pos.add(p5.Vector.mult(e.vel, timeScale));

    // NEAR MISS DETECTION
    // ===================
    let distToRocket = dist(rocketPos.x, rocketPos.y, e.pos.x, e.pos.y);
    let nearMissRange = e.size / 2 + 150 * uiScaleX;
    let collisionRange = e.size / 2 + 40 * uiScaleX;

    if (isBoosting && distToRocket < nearMissRange && distToRocket > collisionRange) {
      if (!e.hasNearMissed) {
        e.hasNearMissed = true;
        targetTimeScale = 0.2; // Slow down
        targetZoomScale = 1.15; // Zoom in
        nearMissResetTime = millis() + 800; // Effect duration (0.8s real time)
      }
    }
    
    // TELEKINESIS LOGIC
    // =================
    if (e === heldEnemy) {
      // Time Limit Check (3 seconds)
      abilityEnergy -= (ABILITY_MAX / 180) * timeScale; // Drain over ~3s
      if (abilityEnergy <= 0) {
        heldEnemy = null;
        laserCooldownEnd = millis() + 2000; // Cooldown after forced release
        teleCooldownEnd = millis() + 3000;
        // Release gently (do not cancel movement this frame, let it drift)
      } else {

      // Override movement if held
      e.pos.sub(e.vel); // Cancel normal movement
      
      let worldMx = mouseX - width / 2 + camPos.x;
      let worldMy = mouseY - height / 2 + camPos.y;
      let targetPos = createVector(worldMx, worldMy);
      
      // Laggy follow (Heavy feel)
      e.pos.lerp(targetPos, 0.1);

      // Visuals: Lightning Beam from Nose
      let noseOffset = 60 * uiScaleY;
      let startPos = createVector(
        rocketPos.x + cos(rocketAngle) * noseOffset,
        rocketPos.y + sin(rocketAngle) * noseOffset
      );

      let distToEnemy = p5.Vector.dist(startPos, e.pos);
      let segments = floor(distToEnemy / (25 * max(uiScaleX, uiScaleY)));
      segments = max(segments, 5);

      let lightningPoints = [startPos];

      for (let k = 1; k < segments; k++) {
        let t = k / segments;
        let baseP = p5.Vector.lerp(startPos, e.pos, t);

        // Perpendicular offset
        let dir = p5.Vector.sub(e.pos, startPos).normalize();
        let perp = createVector(-dir.y, dir.x);

        // Animation: Flow + Jitter
        let flowSpeed = frameCount * 0.2;
        let noiseVal = noise(k * 0.5 + flowSpeed);
        let jitter = map(noiseVal, 0, 1, -1, 1);
        
        // Add sharp random flicker
        if (random() < 0.5) jitter += random(-0.5, 0.5);

        let amp = 15 * max(uiScaleX, uiScaleY);
        perp.mult(jitter * amp);
        baseP.add(perp);
        
        lightningPoints.push(baseP);
      }
      lightningPoints.push(e.pos);

      push();
      noFill();
      strokeJoin(ROUND);

      // Outer Glow (Thicker, Transparent Purple)
      stroke(140, 0, 255, random(60, 100));
      strokeWeight(random(8, 14) * max(uiScaleX, uiScaleY));
      beginShape();
      for (let p of lightningPoints) vertex(p.x, p.y);
      endShape();

      // Inner Core (Thinner, Brighter Purple)
      stroke(230, 200, 255, 255);
      strokeWeight(random(2, 5) * max(uiScaleX, uiScaleY));
      beginShape();
      for (let p of lightningPoints) vertex(p.x, p.y);
      endShape();
      pop();
      }

      // Visuals: Wobble
      e.rotation += sin(millis() * 0.02) * 0.1;
    } else if (e.isThrown) {
      // Override movement if thrown
      e.pos.sub(e.vel); // Cancel normal movement
      
      e.pos.add(e.throwVel);
      // e.throwVel.mult(0.99); // Slight air drag

      // Off-screen check
      let margin = 200 * max(uiScaleX, uiScaleY);
      if (e.pos.x < camPos.x - width/2 - margin || 
          e.pos.x > camPos.x + width/2 + margin || 
          e.pos.y < camPos.y - height/2 - margin || 
          e.pos.y > camPos.y + height/2 + margin) {
        enemies.splice(i, 1);
        continue;
      }

      // Collision with other enemies
      for (let other of enemies) {
        if (other !== e && dist(e.pos.x, e.pos.y, other.pos.x, other.pos.y) < (e.size + other.size) / 2) {
          // Damage both
          e.hp--;
          other.hp--;
          
          // Visual impact
          hitSound.setVolume(0.4);
          hitSound.play();
          
          // Bounce / Stop throw
          e.isThrown = false;
          
          // If other died, we handle it in its own loop iteration or next frame
          break; 
        }
      }

      // Collision with Rocket (Damage unless shield)
      if (dist(e.pos.x, e.pos.y, rocketPos.x, rocketPos.y) < e.size / 2 + 40 * uiScaleX) {
        if (!isShieldActive && millis() > invincibleEndTime) {
          rocketHP--;
          damageSound.setVolume(0.6);
          damageSound.play();
          invincibleEndTime = millis() + 3000;
        }
        e.isThrown = false;
        e.hp--; // Enemy takes damage from hitting rocket
      }
    }
    // Calculate target rotation
    let targetRotation = e.vel.heading() + PI / 2;

    // Initialize rotation if not present
    if (typeof e.rotation === 'undefined') e.rotation = targetRotation;

    // Smooth rotation interpolation
    // Turn rate limiting
    let angleDiff = targetRotation - e.rotation;
    if (angleDiff > PI) angleDiff -= TWO_PI;
    if (angleDiff < -PI) angleDiff += TWO_PI;
    e.rotation += angleDiff * 0.05 * timeScale;

    let turnSpeed = 0.02;
    e.rotation += constrain(angleDiff, -turnSpeed, turnSpeed) * timeScale;

    } // End isCinematic check
    // =================

    // Draw
    push();
    translate(e.pos.x, e.pos.y);

    // Telekinesis Glow
    if (e === heldEnemy) {
      drawingContext.shadowBlur = 20 + sin(millis() * 0.01) * 5;
      drawingContext.shadowColor = '#B432FF'; // Purple
    } else {
      drawingContext.shadowBlur = 0;
    }

    push();
    rotate(e.rotation);
    imageMode(CENTER);
    image(enemyGif, 0, 0, e.size, e.size);
    pop();

    // HP Dots
    fill(255);
    noStroke();
    let dotY = -e.size / 2 - 15 * uiScaleY;
    let dotSpacing = 20 * uiScaleX;
    let startX = -((e.hp - 1) * dotSpacing) / 2;
    for (let k = 0; k < e.hp; k++) {
      ellipse(startX + k * dotSpacing, dotY, 8 * max(uiScaleX, uiScaleY));
    }
    pop();

    // Collision with Rocket (Game Over)
    if (playerDeathState === 'alive' && dist(rocketPos.x, rocketPos.y, e.pos.x, e.pos.y) < e.size / 2 + 40 * uiScaleX) {
      // Shield Parry Logic
      if (isShieldActive) {
        if (e === heldEnemy) heldEnemy = null; // Release if parried

        explosionSound.setVolume(0.5);
        explosionSound.play();

        explosions.push({
          x: e.pos.x,
          y: e.pos.y,
          size: e.size * 1.5,
          startTime: millis()
        });

        if (random() < 0.25) {
          healthPickups.push({
            x: e.pos.x,
            y: e.pos.y,
            size: 30 * max(uiScaleX, uiScaleY),
            driftPhase: random(TWO_PI)
          });
        }
        enemies.splice(i, 1);
        continue;
      }

      if (millis() < invincibleEndTime) continue;

      rocketHP--;
      if (e === heldEnemy) heldEnemy = null; // Release if it hits us
      damageSound.setVolume(0.6);
      damageSound.play();
      invincibleEndTime = millis() + 3000;

      enemies.splice(i, 1);
      if (rocketHP <= 0) {
        triggerPlayerDeath();
      }
      continue;
    }

    // Collision with Bullets
    for (let j = bullets.length - 1; j >= 0; j--) {
      let b = bullets[j];
      if (dist(b.x, b.y, e.pos.x, e.pos.y) < e.size / 2 + 10) {
        bullets.splice(j, 1);
        hitSound.setVolume(0.4);
        hitSound.play();
        e.hp--;
        
        // Death Logic
        if (e.hp <= 0) {
          explosionSound.setVolume(0.5);
          explosionSound.play();

          explosions.push({
            x: e.pos.x,
            y: e.pos.y,
            size: e.size * 1.5,
            startTime: millis()
          });

          if (random() < 0.25) {
            healthPickups.push({
              x: e.pos.x,
              y: e.pos.y,
              size: 30 * max(uiScaleX, uiScaleY),
              driftPhase: random(TWO_PI)
            });
          }

          if (e === heldEnemy) heldEnemy = null;
          enemies.splice(i, 1);
        }
        break;
      }
    }

    // Check death from telekinesis collisions (outside bullet loop)
    if (e.hp <= 0 && enemies.includes(e)) { // Ensure not already removed
       // (Logic duplicated above for bullets, but needed here if throw damage kills)
       // For simplicity, let the bullet loop or next frame handle cleanup, or refactor death.
       // Since we modify array in loop, safe to leave for next frame or handle immediately if critical.
       // Adding immediate cleanup for throw damage:
       if (e.hp <= 0) {
          explosionSound.setVolume(0.5);
          explosionSound.play();
          explosions.push({ x: e.pos.x, y: e.pos.y, size: e.size * 1.5, startTime: millis() });
          if (e === heldEnemy) heldEnemy = null;
          enemies.splice(i, 1);
       }
    }
  }
}

function drawWorldElements() {
  // Draw Space Objects (Background)
  let startY = height - 300 * uiScaleY;
  let parallaxFactor = 0.7; // Slower parallax for distant feel

  for (let o of spaceObjects) {
    let distFromStart = startY - camPos.y;
    let parallaxOffset = distFromStart * parallaxFactor;

    push();
    tint(255, 160); // Subtle transparency to blend with background
    imageMode(CENTER);
    image(o.img, camPos.x + o.offsetX, o.y - parallaxOffset, o.w, o.h);
    pop();
  }
  imageMode(CORNER);

  // Sun
  push();
  imageMode(CENTER);
  image(sunImg, camPos.x, height - 200 * uiScaleY, 400 * uiScaleX, 400 * uiScaleY);
  pop();

  // Clouds — widened + wrap points extended by the same edge margin used
  // below for city/floor, so zoom-out never reveals a gap between tiles.
  const CLOUD_MIN_ZOOM = 0.68;
  let cloudMargin = (width * (1 / CLOUD_MIN_ZOOM - 1)) / 2;
  let cloudW = width + cloudMargin * 2;
  image(cloudImg, cloudX1, 30 * uiScaleY, cloudW, 400 * uiScaleY);
  image(cloudImg, cloudX2, 30 * uiScaleY, cloudW, 400 * uiScaleY);

  cloudX1 -= scrollSpeed;
  cloudX2 -= scrollSpeed;

  if (cloudX1 < -cloudW) cloudX1 = cloudW;
  if (cloudX2 < -cloudW) cloudX2 = cloudW;

  // City & Floor — drawn wider than the canvas so zooming out (dynamic FOV)
  // never reveals empty space past their edges. MIN_ZOOM must match the
  // lowest value zoomScale/targetZoomScale can ever reach.
  const MIN_ZOOM = 0.68;
  let edgeMargin = (width * (1 / MIN_ZOOM - 1)) / 2;

  image(cityImg, -edgeMargin, height - cityImg.height * uiScaleY, width + edgeMargin * 2, cityImg.height * uiScaleY);

  // Floor
  image(floorBuffer, -edgeMargin, height - 35 * uiScaleY, width + edgeMargin * 2, floorBuffer.height);
}

function updateDust() {
  // Maintain particle count
  if (dustParticles.length < 60) {
    dustParticles.push({
      x: camPos.x + random(-width / 2 - 100, width / 2 + 100),
      y: camPos.y + random(-height / 2 - 100, height / 2 + 100),
      size: random(2, 5) * max(uiScaleX, uiScaleY),
      alpha: random(20, 60)
    });
  }

  drawingContext.shadowBlur = 8;
  drawingContext.shadowColor = 'rgba(255, 255, 255, 0.5)';

  let margin = 150 * max(uiScaleX, uiScaleY);
  let boundW = width / 2 + margin;
  let boundH = height / 2 + margin;

  for (let i = dustParticles.length - 1; i >= 0; i--) {
    let p = dustParticles[i];

    // Wrap around camera view to create infinite field
    if (p.x - camPos.x < -boundW) p.x += boundW * 2;
    if (p.x - camPos.x > boundW) p.x -= boundW * 2;
    if (p.y - camPos.y < -boundH) p.y += boundH * 2;
    if (p.y - camPos.y > boundH) p.y -= boundH * 2;

    fill(255, p.alpha);
    ellipse(p.x, p.y, p.size);
  }
  drawingContext.shadowBlur = 0;
}

function updateFlyingPlanes() {
  let windEffect = windSpeed * 0.3;

  let p1 = planesLeft[0];
  p1.x += (p1.speed - windEffect) * timeScale;
  if (p1.x > width + 200 * uiScaleX) p1.x = -200 * uiScaleX;
  image(planeLeftImg, p1.x, p1.y, p1.size, p1.size);

  let p2 = planesRight[0];
  p2.x -= (p2.speed + windEffect) * timeScale;
  if (p2.x < -200 * uiScaleX) p2.x = width + 200 * uiScaleX;
  image(planeRightImg, p2.x, p2.y, p2.size, p2.size);
}

function updateSnow() {
  // Disable snow in space
  if (gameState === "game" && altitude > 5000) {
    snow = [];
    return;
  }

  if (!snowActive) return;

  if (snow.length < maxSnow) {
    snow.push({
      x: camPos.x - width / 2 + random(width),
      y: camPos.y - height / 2 + random(-200, 0),
      size: random(2, 6) * max(uiScaleX, uiScaleY),
      speed: random(0.3, 1.2) * uiScaleY,
      baseDrift: random(-0.3, 0.3) * uiScaleX,
      drift: 0
    });
  }

  for (let i = snow.length - 1; i >= 0; i--) {
    let s = snow[i];

    s.drift = lerp(s.drift, -windSpeed * 0.7, 0.05);

    s.y += s.speed;
    s.x += s.baseDrift + s.drift;

    if (s.y > height + 20) snow.splice(i, 1);

    fill(255, 220);
    ellipse(s.x, s.y, s.size);
  }
}

function updateShootingStars() {
  if (millis() - lastStarTime > starInterval && shootingStars.length < 2) {
    shootingStars.push({
      x: camPos.x - width / 2 + random(width * 0.2, width * 0.8),
      y: camPos.y - height / 2 + random(height * 0.1, height * 0.4),
      speedX: random(3, 6),
      speedY: random(1, 3),
      alpha: 255,
      size: random(3, 5) * max(uiScaleX, uiScaleY)
    });
    lastStarTime = millis();
  }

  for (let i = shootingStars.length - 1; i >= 0; i--) {
    let s = shootingStars[i];

    s.x += s.speedX * timeScale;
    s.y += s.speedY * timeScale;
    s.alpha -= 3 * timeScale;

    if (s.alpha <= 0) {
      shootingStars.splice(i, 1);
      continue;
    }

    fill(255, s.alpha);
    ellipse(s.x, s.y, s.size);

    for (let j = 0; j < 8; j++) {
      fill(255, s.alpha - j * 25);
      ellipse(s.x - s.speedX * 0.2 * j, s.y - s.speedY * 0.2 * j, s.size - j * 0.2);
    }
  }
}

function drawMouseTrail() {
  mouseTrail.push({
    x: mouseX,
    y: mouseY,
    size: random(3, 6) * max(uiScaleX, uiScaleY),
    alpha: 220,
    dx: random(-0.2, 0.2) * uiScaleX,
    dy: random(-0.2, 0.2) * uiScaleY
  });

  if (mouseTrail.length > 50) mouseTrail.shift();

  for (let p of mouseTrail) {
    fill(255, random(140, 180), 60, p.alpha);
    circle(p.x, p.y, p.size);
    p.alpha -= 6;
    p.x += p.dx;
    p.y += p.dy;
  }
}

function drawClickStars() {
  for (let i = clickStars.length - 1; i >= 0; i--) {
    let s = clickStars[i];

    fill(255, 240, 180, s.alpha);
    circle(s.x, s.y, s.size);

    s.alpha -= 2;
    if (s.alpha <= 0) clickStars.splice(i, 1);
  }
}

function gameKeyPressed() {
  if (key === "g" || key === "G") {
    triggerShootInput();
  }

  if (key === "d" || key === "D") {
    windTarget = -4;
    playWindSound();
  }

  if (key === "a" || key === "A") {
    windTarget = 4;
    playWindSound();
  }

  if (key === "h" || key === "H") {
    triggerShieldInput();
  }

  if (key === "r" || key === "R") {
    triggerLaserInput();
  }
}

// ==============================
// SHARED INPUT ACTIONS
// (Used by both keyboard handlers above and the on-screen
// touch controls in controls.js)
// ==============================

function triggerShootInput() {
  if (millis() >= invincibleEndTime) fireBullet();
}

function triggerShieldInput() {
  if (!isShieldActive && millis() > shieldCooldownEnd && millis() > shieldOverloadEndTime) {
    isShieldActive = true;
    shieldStartTime = millis();
    shieldEndTime = millis() + 1000; // 1 second duration
    shieldCooldownEnd = millis() + 1500; // 1s duration + 0.5s cooldown

    shieldSound.setVolume(0.5);
    shieldSound.play();
  }
}

function triggerLaserInput() {
  if (abilityEnergy > 30 && millis() > laserCooldownEnd && !laserActive && !isChargingLaser && !heldEnemy && !heldMissile) {
    isChargingLaser = true;
    chargeStartTime = millis();
    chargeSound.setVolume(0.5);
    chargeSound.loop();
  }
}

function gameKeyReleased() {
  if (key === "d" || key === "D" || key === "a" || key === "A") {
    windTarget = 0;
    stopWindSound();
  }
}

function playWindSound() {
  if (!windSound.isPlaying()) {
    windSound.setVolume(0.3);
    windSound.loop();
  }
}

function stopWindSound() {
  windSound.stop();
}

function updateBoostParticles() {
  let isCinematic = boss && boss.deathState !== 'alive';

  let count = 0;
  let speedMin, speedMax, sizeMin, sizeMax, lifeStart, decay;
  let r, g, b;

  if (isBoosting) {
    count = 4;
    speedMin = 5; speedMax = 10;
    sizeMin = 6; sizeMax = 12;
    lifeStart = 255;
    decay = 15;
    r = 100; g = 220; b = 255;
  } else if (keyIsDown(87) || keyIsDown(UP_ARROW) || mobileThrust) {
    count = 2;
    speedMin = 2; speedMax = 5;
    sizeMin = 3; sizeMax = 7;
    lifeStart = 150;
    decay = 10;
    r = 255; g = 180; b = 50;
  }

  if (count > 0) {
    for (let i = 0; i < count; i++) {
      let angle = rocketAngle + PI;
      let offset = 55 * uiScaleY;
      let spread = random(-10, 10) * uiScaleX;
      
      let px = rocketPos.x + cos(angle) * offset + cos(angle + HALF_PI) * spread;
      let py = rocketPos.y + sin(angle) * offset + sin(angle + HALF_PI) * spread;

      boostParticles.push({
        x: px,
        y: py,
        vx: cos(angle + random(-0.2, 0.2)) * random(speedMin, speedMax),
        vy: sin(angle + random(-0.2, 0.2)) * random(speedMin, speedMax),
        life: lifeStart,
        decay: decay,
        size: random(sizeMin, sizeMax) * max(uiScaleX, uiScaleY),
        r: r,
        g: g,
        b: b
      });
    }
  }

  for (let i = boostParticles.length - 1; i >= 0; i--) {
    let p = boostParticles[i];
    if (!isCinematic) {
    p.x += p.vx * timeScale;
    p.y += p.vy * timeScale;
    p.life -= (p.decay || 15) * timeScale;
    }
    if (p.life <= 0) boostParticles.splice(i, 1);
    else {
      if (p.glow) {
        drawingContext.shadowBlur = p.glow;
        drawingContext.shadowColor = `rgba(${p.r}, ${p.g}, ${p.b}, 0.8)`;
      }
      fill(p.r, p.g, p.b, p.life);
      ellipse(p.x, p.y, p.size);
      if (p.glow) {
        drawingContext.shadowBlur = 0;
      }
    }
  }
}

function fireBullet() {
  if (bulletCharges <= 0) return;
  bulletCharges--;
  nextRegenTime = millis() + CHARGE_REGEN_DELAY;

  let noseOffset = 60 * uiScaleY;
  let bx = rocketPos.x + cos(rocketAngle) * noseOffset;
  let by = rocketPos.y + sin(rocketAngle) * noseOffset;

  shootSound.setVolume(0.3);
  shootSound.play();

  bullets.push({
    x: bx,
    y: by,
    vx: cos(rocketAngle) * 25,
    vy: sin(rocketAngle) * 25,
    angle: rocketAngle
  });
}

function updateBullets() {
  let isCinematic = boss && boss.deathState !== 'alive';

  for (let i = bullets.length - 1; i >= 0; i--) {
    let b = bullets[i];
    if (!isCinematic) {
    b.x += b.vx * timeScale;
    b.y += b.vy * timeScale;
    }

    if (abs(b.x - camPos.x) > width / 2 + 200 || abs(b.y - camPos.y) > height / 2 + 200) {
      bullets.splice(i, 1);
    } else {
      push();
      translate(b.x, b.y);
      rotate(b.angle);
      fill(255, 50, 50);
      rectMode(CENTER);
      rect(0, 0, 12 * uiScaleX, 4 * uiScaleY);
      pop();
    }
  }
}

function updateHealthPickups() {
  for (let i = healthPickups.length - 1; i >= 0; i--) {
    let p = healthPickups[i];

    // Gentle drift
    p.x += sin(frameCount * 0.05 + p.driftPhase) * 0.5;
    p.y += cos(frameCount * 0.05 + p.driftPhase) * 0.5;

    // Attraction to rocket
    let d = dist(rocketPos.x, rocketPos.y, p.x, p.y);
    let range = 350 * max(uiScaleX, uiScaleY);

    if (d < range) {
      let pull = map(d, 0, range, 8, 0.5);
      let angle = atan2(rocketPos.y - p.y, rocketPos.x - p.x);
      p.x += cos(angle) * pull;
      p.y += sin(angle) * pull;
    }

    // Dynamic Pulse
    let pulse = 1.0 + sin(millis() * 0.008 + p.driftPhase) * 0.2;
    let drawSize = p.size * pulse;

    // Draw
    // 1. Green Transparent Field
    noStroke();
    fill(50, 255, 100, 50);
    ellipse(p.x, p.y, drawSize * 1.6);

    // 2. Gradient Orb
    let ctx = drawingContext;
    let grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, drawSize / 2);
    grad.addColorStop(0, 'rgb(50, 255, 100)');
    grad.addColorStop(0.7, 'rgb(200, 255, 220)');
    grad.addColorStop(1, 'rgb(255, 255, 255)');

    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, drawSize / 2, 0, TWO_PI);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // Collection
    if (d < p.size / 2 + 40 * uiScaleX) {
      rocketHP = 5;
      healthPickups.splice(i, 1);
    }
  }
}

function drawAltitudeIndicator() {
  let barH = 300 * uiScaleY;
  let barW = 3 * uiScaleX;
  let barX = width - 50 * uiScaleX;
  let barY = height / 2 - barH / 2;

  // Bar Background
  noStroke();
  fill(255, 40);
  rectMode(CORNER);
  rect(barX, barY, barW, barH, 10);

  // Threshold Marker (Danger Zone)
  let thresholdY = map(dangerAlt, 0, maxAlt, barY + barH, barY);
  fill(255, 80);
  rect(barX - 4 * uiScaleX, thresholdY, 11 * uiScaleX, 2 * uiScaleY);

  // Boss Marker
  let bossY = map(bossAltThreshold, 0, maxAlt, barY + barH, barY);
  fill(255, 50, 50);
  rect(barX - 6 * uiScaleX, bossY, 15 * uiScaleX, 3 * uiScaleY);

  // Indicator Dot
  let dotY = map(constrain(altitude, 0, maxAlt), 0, maxAlt, barY + barH, barY);
  fill(255, 220);
  ellipse(barX + barW / 2, dotY, 8 * max(uiScaleX, uiScaleY));
}

function drawHP() {
  // Match width of bullet UI: (6 * 25) + (5 * 8) = 190
  let barW = 190 * uiScaleX;
  let barH = 14 * uiScaleY;
  let barX = 30 * uiScaleX;
  let barY = 30 * uiScaleY;
  let radius = 8 * max(uiScaleX, uiScaleY);

  push();
  rectMode(CORNER);

  // Fill (Red)
  noStroke();
  fill(255, 0, 0);

  let padding = 3 * max(uiScaleX, uiScaleY);
  let innerMaxW = barW - padding * 2;
  let innerH = barH - padding * 2;
  let hpW = map(rocketHP, 0, 5, 0, innerMaxW);
  hpW = constrain(hpW, 0, innerMaxW);

  if (hpW > 0) {
    rect(barX + padding, barY + padding, hpW, innerH, radius * 0.6);
  }

  // Outline (White)
  noFill();
  stroke(255);
  strokeWeight(3 * max(uiScaleX, uiScaleY));
  rect(barX, barY, barW, barH, radius);

  pop();
}

function drawEnergyBar() {
  // Match width of HP bar
  let barW = 190 * uiScaleX;
  let barH = 14 * uiScaleY;
  let barX = 30 * uiScaleX;
  let barY = 52 * uiScaleY; // Below HP (30 + 14 + 8 gap)
  let radius = 8 * max(uiScaleX, uiScaleY);

  push();
  rectMode(CORNER);

  // Fill (Light Blue)
  noStroke();
  fill(50, 200, 255);

  let padding = 3 * max(uiScaleX, uiScaleY);
  let innerMaxW = barW - padding * 2;
  let innerH = barH - padding * 2;
  let enW = map(abilityEnergy, 0, ABILITY_MAX, 0, innerMaxW);
  enW = constrain(enW, 0, innerMaxW);

  if (enW > 0) {
    rect(barX + padding, barY + padding, enW, innerH, radius * 0.6);
  }

  // Outline (White)
  noFill();
  stroke(255);
  strokeWeight(3 * max(uiScaleX, uiScaleY));
  rect(barX, barY, barW, barH, radius);

  pop();
}

function drawBulletUI() {
  let startX = 30 * uiScaleX;
  let startY = 82 * uiScaleY; // Pushed down (52 + 14 + 16 gap)
  let lineW = 25 * uiScaleX;
  let lineH = 6 * uiScaleY;
  let spacing = 8 * uiScaleX;

  for (let i = 0; i < MAX_CHARGES; i++) {
    let x = startX + i * (lineW + spacing);
    
    if (i < bulletCharges) {
      fill(255, 220, 50);
      noStroke();
    } else {
      fill(255, 220, 50, 50);
      noStroke();
    }
    rect(x, startY, lineW, lineH, 2);
  }
}

function drawEnemyIndicators() {
  for (let e of enemies) {
    let sx = e.pos.x + (width / 2 - camPos.x);
    let sy = e.pos.y + (height / 2 - camPos.y);

    if (sx < 0 || sx > width || sy < 0 || sy > height) {
      let padding = 15 * max(uiScaleX, uiScaleY);
      let ix = constrain(sx, padding, width - padding);
      let iy = constrain(sy, padding, height - padding);

      fill(255, 0, 0);
      noStroke();
      ellipse(ix, iy, 8 * max(uiScaleX, uiScaleY));
    }
  }
}

function drawAsteroidIndicators() {
  let rangeY = height * 1.2; // Detection range (1.2x screen height)

  for (let a of asteroids) {
    let sx = a.x + (width / 2 - camPos.x);
    let sy = a.y + (height / 2 - camPos.y);

    // If on screen, skip
    if (sx > 0 && sx < width && sy > 0 && sy < height) continue;

    // If too far away, skip
    if (abs(a.y - camPos.y) > rangeY) continue;

    let padding = 15 * max(uiScaleX, uiScaleY);
    let ix = constrain(sx, padding, width - padding);
    let iy = constrain(sy, padding, height - padding);

    fill(210, 180, 140); // Light brown
    noStroke();
    ellipse(ix, iy, 8 * max(uiScaleX, uiScaleY));
  }
}

function updateAndDrawBoss() {
  // 1. Spawn Logic
  if (!bossSpawned) {
    // Spawn only if threshold crossed AND all enemies cleared
    if (altitude > bossAltThreshold && enemies.length === 0) {
      bossSpawned = true;
      // Spawn at the very top of the world
      let spawnY = (height - 300 * uiScaleY) - maxAlt + 1500 * uiScaleY;
      boss = {
        pos: createVector(width / 2, spawnY),
        vel: createVector(1.5 * uiScaleX, 0),
        size: 300 * max(uiScaleX, uiScaleY),
        hp: 50, // Placeholder HP
        hasSeenPlayer: false,
        lastLaserHitTime: 0,
        laserState: 'idle', // idle, charging, firing
        laserTimer: 0,
        laserAngle: 0,
        nextLaserTime: 0,
        waveTimer: 0,
        hasSpawnedReinforcements: false,
        deathState: 'alive', // alive, destabilize, energy, whiteout_hold, whiteout_out
        deathTimer: 0,
        hasPlayedBoom: false
      };

      // Music Transition: Fade out BG, Play Boss Music
      if (bgMusic.isPlaying()) bgMusic.setVolume(0, 2.0);
      bossMusic.setVolume(0);
      bossMusic.loop();
      bossMusic.setVolume(0.5, 2.0);
    }
    return;
  }

  if (!boss) return;

  // --- BOSS DEATH CINEMATIC ---
  if (boss.hp <= 0 && boss.deathState === 'alive') {
    boss.deathState = 'destabilize';
    boss.deathTimer = millis();
    // Stop sounds
    if (laserSound.isPlaying()) laserSound.stop();
    if (chargeSound.isPlaying()) chargeSound.stop();
    explosionSound.play(); // Initial rumble
    electricSound.setVolume(0.5);
    electricSound.play();

    // Music Transition: Fade out Boss, Fade in BG
    if (bossMusic.isPlaying()) {
      bossMusic.setVolume(0, 2.0);
      setTimeout(() => { if (bossMusic.isPlaying()) bossMusic.stop(); }, 2000);
    }

    if (!bgMusic.isPlaying()) bgMusic.loop();
    bgMusic.setVolume(0.5, 2.0);

    // Destroy all enemies and missiles
    for (let e of enemies) {
      explosions.push({ x: e.pos.x, y: e.pos.y, size: e.size * 1.5, startTime: millis() });
    }
    enemies = [];
    heldEnemy = null;

    for (let m of bossMissiles) {
      explosions.push({ x: m.pos.x, y: m.pos.y, size: m.size * 1.5, startTime: millis() });
    }
    bossMissiles = [];
    heldMissile = null;

    // Destroy all asteroids
    for (let a of asteroids) {
      explosions.push({ x: a.x, y: a.y, size: a.size, startTime: millis() });
    }
    asteroids = [];
    heldAsteroid = null;

    // Initialize beam data for random pop-out effect
    boss.beamData = [];
    let numLines = 12;
    for(let i=0; i<numLines; i++) {
      boss.beamData.push({
        angleOffset: (i * TWO_PI / numLines),
        delay: random(0, 1500) // Random delay up to 1.5s
      });
    }
  }

  if (boss.deathState !== 'alive') {
    let elapsed = millis() - boss.deathTimer;
    let floatY = sin(millis() * 0.002) * 20 * uiScaleY;

    push();
    translate(boss.pos.x, boss.pos.y);

    if (boss.deathState === 'destabilize') {
      // Phase 1: Destabilization (Shaking)
      let shakeX = random(-10, 10) * uiScaleX;
      let shakeY = random(-10, 10) * uiScaleY;
      imageMode(CENTER);
      image(bossImg, shakeX, floatY + shakeY, boss.size, boss.size);
      
      if (elapsed > 3000) {
        boss.deathState = 'energy';
        boss.deathTimer = millis();
        if (electricSound.isPlaying()) electricSound.stop();
      }
    } else if (boss.deathState === 'energy') {
      // Play Boom Sound (Delayed & Louder)
      if (!boss.hasPlayedBoom && elapsed > 300) {
        boomSound.setVolume(1.0);
        boomSound.play();
        boss.hasPlayedBoom = true;
      }

      // Phase 2: Energy Release + Whiteout Ramp Up
      imageMode(CENTER);
      image(bossImg, 0, floatY, boss.size, boss.size);
      
      // Ramp up whiteout overlay
      cinematicWhiteoutAlpha = map(elapsed, 0, 3000, 0, 255);
      
      // Radial Energy Beams (Expanding Triangles)
      noStroke();
      fill(255, 200);
      
      // Use beamData for randomized pop-out
      for (let i = 0; i < boss.beamData.length; i++) {
        let bd = boss.beamData[i];
        if (elapsed > bd.delay) {
          let beamElapsed = elapsed - bd.delay;
          let angle = (millis() * 0.005) + bd.angleOffset;
          
          let rStart = boss.size * 0.2;
          let rEnd = boss.size * 0.8 + (beamElapsed * 0.5);
          
          // Thicken slowly
          let w = (4 + beamElapsed * 0.05) * uiScaleX;
          
          let x1 = cos(angle) * rStart;
          let y1 = sin(angle) * rStart + floatY;
          
          let x2 = cos(angle) * rEnd + cos(angle + HALF_PI) * w;
          let y2 = sin(angle) * rEnd + floatY + sin(angle + HALF_PI) * w;
          
          let x3 = cos(angle) * rEnd + cos(angle - HALF_PI) * w;
          let y3 = sin(angle) * rEnd + floatY + sin(angle - HALF_PI) * w;
          
          triangle(x1, y1, x2, y2, x3, y3);
        }
      }

      if (elapsed > 3000) {
        boss.deathState = 'whiteout_hold';
        boss.deathTimer = millis();
      }
    } else if (boss.deathState === 'whiteout_hold') {
      // Phase 3: Hold White (1 second delay)
      cinematicWhiteoutAlpha = 255;
      if (elapsed > 1000) {
        boss.deathState = 'whiteout_out';
        boss.deathTimer = millis();
      }
    } else if (boss.deathState === 'whiteout_out') {
      // Phase 4: Whiteout Out (Boss Gone)
      cinematicWhiteoutAlpha = map(elapsed, 0, 2000, 255, 0);
      if (elapsed > 2000) {
        boss = null; // Boss defeated
        cinematicWhiteoutAlpha = 0;
        hasDefeatedBoss = true;
        pop();
        return;
      }
    }

    // Common effects for Destabilize & Energy (Particles + Electricity)
    // Moved here to render ON TOP of the boss image
    if (boss.deathState === 'destabilize' || boss.deathState === 'energy') {
      // Chaotic Particles
      for(let k=0; k<2; k++) {
        let pAngle = random(TWO_PI);
        let pDist = random(0, boss.size/2);
        let px = cos(pAngle) * pDist;
        let py = sin(pAngle) * pDist + floatY;
        
        boostParticles.push({
          x: boss.pos.x + px,
          y: boss.pos.y + py,
          vx: random(-8, 8),
          vy: random(-8, 8),
          life: random(40, 80),
          decay: 2,
          size: random(4, 10) * max(uiScaleX, uiScaleY),
          r: 255, g: random(50, 150), b: 50, // Fire colors
          glow: 15
        });
      }

      // Electric Damage Effect
      if (frameCount % 3 === 0) {
        let numBolts = 2;
        for(let b=0; b<numBolts; b++) {
          let angle1 = random(TWO_PI);
          let angle2 = angle1 + random(PI/3, PI);
          let r1 = random(boss.size * 0.1, boss.size * 0.4);
          let r2 = random(boss.size * 0.1, boss.size * 0.4);
          
          let x1 = cos(angle1) * r1;
          let y1 = sin(angle1) * r1 + floatY;
          let x2 = cos(angle2) * r2;
          let y2 = sin(angle2) * r2 + floatY;
          
          noFill();
          stroke(255, 255, 50, 200); // Bright yellow electricity
          strokeWeight(3 * uiScaleX);
          beginShape();
          vertex(x1, y1);
          let steps = 4;
          for(let s=1; s<steps; s++) {
            let t = s/steps;
            let tx = lerp(x1, x2, t);
            let ty = lerp(y1, y2, t);
            tx += random(-15, 15) * uiScaleX;
            ty += random(-15, 15) * uiScaleY;
            vertex(tx, ty);
          }
          vertex(x2, y2);
          endShape();
        }
      }
    }
    pop();
    return; // Skip normal boss logic
  }
  // ----------------------------

  // Check visibility to trigger missile behavior
  if (!boss.hasSeenPlayer) {
    let topOfScreen = camPos.y - height / 2;
    let bottomOfScreen = camPos.y + height / 2;
    if (boss.pos.y + boss.size / 2 > topOfScreen && boss.pos.y - boss.size / 2 < bottomOfScreen) {
      boss.hasSeenPlayer = true;
      lastMissileTime = millis(); // Start timer from visibility
      boss.nextLaserTime = millis() + 6000; // First laser after 6s
    }
  }

  // 2. Boss Behavior (Slow Drift)
  boss.pos.add(p5.Vector.mult(boss.vel, timeScale));
  // Drift within camera view
  if (boss.pos.x > camPos.x + width * 0.35) boss.vel.x = -abs(boss.vel.x);
  if (boss.pos.x < camPos.x - width * 0.35) boss.vel.x = abs(boss.vel.x);

  // Reinforcement Phase (HP <= 50)
  if (boss.hp <= 50) {
    if (enemies.length === 0) {
      if (!boss.hasSpawnedReinforcements) {
        // First wave spawns immediately
        spawnReinforcements(2);
        boss.hasSpawnedReinforcements = true;
      } else {
        // Subsequent waves wait 10 seconds
        if (boss.waveTimer === 0) {
          boss.waveTimer = millis() + 10000;
        } else if (millis() > boss.waveTimer) {
          spawnReinforcements(2);
          boss.waveTimer = 0;
        }
      }
    } else {
      boss.waveTimer = 0; // Reset timer while enemies are active
    }
  }

  // 3. Draw Boss
  push();
  translate(boss.pos.x, boss.pos.y);
  imageMode(CENTER);
  // Gentle float effect
  let floatY = sin(millis() * 0.002) * 20 * uiScaleY;

  let isBossVulnerable = millis() < bossVulnerableEndTime;
  
  if (isBossVulnerable) {
    let remaining = bossVulnerableEndTime - millis();
    if (remaining > 5000) {
      // Phase 1: Impact pause - Normal color
    } else if (remaining < 1000) {
      // Phase 3: Warning - Flashing
      let interval = map(remaining, 1000, 0, 200, 50);
      if (floor(millis() / interval) % 2 === 0) tint(150);
    } else {
      // Phase 2: Weakened - Dimmed
      tint(150);
    }
  }

  image(bossImg, 0, floatY, boss.size, boss.size);
  
  // --- BOSS LASER SYSTEM ---
  if (boss.hasSeenPlayer && !isBossVulnerable) {
    let laserOrigin = createVector(0, boss.size * 0.35); // Relative to boss center
    let absOrigin = createVector(boss.pos.x, boss.pos.y + floatY + boss.size * 0.35);

    // 1. IDLE -> CHARGING
    if (boss.laserState === 'idle') {
      if (millis() > boss.nextLaserTime) {
        boss.laserState = 'charging';
        boss.laserTimer = millis();
        chargeSound.setVolume(0.5);
        chargeSound.loop();
      }
    }
    // 2. CHARGING (Warning Phase)
    else if (boss.laserState === 'charging') {
      let elapsed = millis() - boss.laserTimer;
      
      // Tracking (First 1.5s)
      if (elapsed < 1500) {
        boss.laserAngle = atan2(rocketPos.y - absOrigin.y, rocketPos.x - absOrigin.x);
      }
      // Locking (Last 0.5s) - Angle stays fixed

      // Visuals: Flashing Dot
      let flash = sin(millis() * 0.02);
      fill(255, 0, 0, 150 + 105 * flash);
      noStroke();
      ellipse(laserOrigin.x, laserOrigin.y, 30 * uiScaleX);

      // Visuals: Targeting Line (World Space)
      pop(); // Pop boss transform

      push();
      stroke(255, 0, 0, 100);
      strokeWeight(2 * uiScaleX);
      drawingContext.setLineDash([10, 10]);
      let endX = absOrigin.x + cos(boss.laserAngle) * 3000;
      let endY = absOrigin.y + sin(boss.laserAngle) * 3000;
      line(absOrigin.x, absOrigin.y, endX, endY);
      drawingContext.setLineDash([]);
      pop();
      
      push(); // Restore boss transform context for later code
      translate(boss.pos.x, boss.pos.y); 

      if (elapsed >= 3000) {
        boss.laserState = 'firing';
        boss.laserTimer = millis();
        
        if (!isChargingLaser) {
          chargeSound.setVolume(0, 0.2);
          chargeSound.stop(0.2);
        }

        laserSound.setVolume(0.5);
        laserSound.loop();
      }
    }
    // 3. FIRING
    else if (boss.laserState === 'firing') {
      let elapsed = millis() - boss.laserTimer;
      
      // We need to draw the laser in world coordinates, so pop boss transform
      pop(); 

      let endX = absOrigin.x + cos(boss.laserAngle) * 3000;
      let endY = absOrigin.y + sin(boss.laserAngle) * 3000;
      let endPos = createVector(endX, endY);

      // Draw Laser
      push();
      strokeWeight(40 * uiScaleX);
      stroke(255, 0, 0, 150); // Glow
      line(absOrigin.x, absOrigin.y, endX, endY);
      strokeWeight(15 * uiScaleX);
      stroke(255, 200, 200); // Core
      line(absOrigin.x, absOrigin.y, endX, endY);
      pop();

      // Collision Logic
      let hitShield = false;
      if (isShieldActive) {
        // Check if laser hits shield
        let d = distToSegment(rocketPos, absOrigin, endPos);
        if (d < 80 * uiScaleX) { // Approx shield radius
          hitShield = true;
          // Visual feedback for block
          push();
          noStroke();
          fill(255, 255, 255, 150);
          let impactPos = p5.Vector.sub(endPos, absOrigin).setMag(dist(absOrigin.x, absOrigin.y, rocketPos.x, rocketPos.y) - 70 * uiScaleX).add(absOrigin);
          ellipse(impactPos.x, impactPos.y, 40 * uiScaleX);
          pop();
        }
      }

      if (!hitShield) {
        let d = distToSegment(rocketPos, absOrigin, endPos);
        if (d < 30 * uiScaleX) { // Player hit radius
          if (playerDeathState === 'alive' && millis() > invincibleEndTime) {
            rocketHP--;
            damageSound.setVolume(0.6);
            damageSound.play();
            invincibleEndTime = millis() + 3000;
            if (rocketHP <= 0) {
              triggerPlayerDeath();
            }
          }
        }
      }

      if (elapsed >= 2000) {
        boss.laserState = 'idle';
        boss.nextLaserTime = millis() + 6000;
        
        if (!laserActive) {
          laserSound.setVolume(0, 0.4);
          laserSound.stop(0.4);
        }
      }

      push(); // Restore boss transform for the rest of the function
      translate(boss.pos.x, boss.pos.y);
    }
  } else {
    // Reset laser if vulnerable
    if (boss.laserState !== 'idle') {
      boss.laserState = 'idle';
      boss.nextLaserTime = millis() + 6000;
      
      if (!isChargingLaser && chargeSound.isPlaying()) {
        chargeSound.setVolume(0, 0.2);
        chargeSound.stop(0.2);
      }
      if (!laserActive && laserSound.isPlaying()) {
        laserSound.setVolume(0, 0.4);
        laserSound.stop(0.4);
      }
    }
  }

  // Boss Shield Visuals

  if (!isBossVulnerable) {
    let shieldPulse = sin(millis() * 0.005) * 10 * uiScaleX;
    let shieldSize = boss.size * 1.1 + shieldPulse;

    drawingContext.shadowBlur = 20;
    drawingContext.shadowColor = 'rgba(255, 50, 50, 0.8)';

    fill(255, 0, 0, 40);
    stroke(255, 50, 50, 150);
    strokeWeight(3 * max(uiScaleX, uiScaleY));
    ellipse(0, floatY, shieldSize, shieldSize);
    drawingContext.shadowBlur = 0;
  }
  pop();

  // 4. Missile Logic
  if (!isBossVulnerable && boss.hasSeenPlayer && boss.laserState === 'idle' && bossMissiles.length < 3 && millis() - lastMissileTime > 3500) { // Fire every 3.5 seconds, max 3
    bossMissiles.push({
      pos: boss.pos.copy(),
      vel: createVector(0, 0),
      maxSpeed: 11 * max(uiScaleX, uiScaleY),
      maxForce: 0.18, // Turn rate
      size: 60 * max(uiScaleX, uiScaleY)
    });
    lastMissileTime = millis();
  }

  for (let i = bossMissiles.length - 1; i >= 0; i--) {
    let m = bossMissiles[i];

    // Store prevPos for throw velocity calculation
    if (!m.prevPos) m.prevPos = m.pos.copy();
    else m.prevPos.set(m.pos);

    if (m === heldMissile) {
      // --- TELEKINESIS LOGIC ---
      abilityEnergy -= (ABILITY_MAX / 180) * timeScale; // Drain over ~3s
      if (abilityEnergy <= 0) {
        heldMissile = null;
        laserCooldownEnd = millis() + 2000;
        teleCooldownEnd = millis() + 3000;
      } else {
        // Follow mouse
        let worldMx = mouseX - width / 2 + camPos.x;
        let worldMy = mouseY - height / 2 + camPos.y;
        let targetPos = createVector(worldMx, worldMy);
        m.pos.lerp(targetPos, 0.1);

        // Draw Lightning Visuals
        let noseOffset = 60 * uiScaleY;
        let startPos = createVector(
          rocketPos.x + cos(rocketAngle) * noseOffset,
          rocketPos.y + sin(rocketAngle) * noseOffset
        );
        let distToMissile = p5.Vector.dist(startPos, m.pos);
        let segments = floor(distToMissile / (25 * max(uiScaleX, uiScaleY)));
        segments = max(segments, 5);
        let lightningPoints = [startPos];
        for (let k = 1; k < segments; k++) {
          let t = k / segments;
          let baseP = p5.Vector.lerp(startPos, m.pos, t);
          let dir = p5.Vector.sub(m.pos, startPos).normalize();
          let perp = createVector(-dir.y, dir.x);
          let flowSpeed = frameCount * 0.2;
          let noiseVal = noise(k * 0.5 + flowSpeed);
          let jitter = map(noiseVal, 0, 1, -1, 1);
          if (random() < 0.5) jitter += random(-0.5, 0.5);
          let amp = 15 * max(uiScaleX, uiScaleY);
          perp.mult(jitter * amp);
          baseP.add(perp);
          lightningPoints.push(baseP);
        }
        lightningPoints.push(m.pos);
        push();
        noFill();
        strokeJoin(ROUND);
        stroke(140, 0, 255, random(60, 100));
        strokeWeight(random(8, 14) * max(uiScaleX, uiScaleY));
        beginShape();
        for (let p of lightningPoints) vertex(p.x, p.y);
        endShape();
        stroke(230, 200, 255, 255);
        strokeWeight(random(2, 5) * max(uiScaleX, uiScaleY));
        beginShape();
        for (let p of lightningPoints) vertex(p.x, p.y);
        endShape();
        pop();
      }
    } else if (m.isThrown) {
      // --- THROWN LOGIC ---
      m.pos.add(p5.Vector.mult(m.vel, timeScale));

      // Collision with Enemies
      for (let j = enemies.length - 1; j >= 0; j--) {
        let e = enemies[j];
        if (dist(m.pos.x, m.pos.y, e.pos.x, e.pos.y) < (m.size + e.size) / 2) {
          e.hp = 0; // Destroy enemy
          bossMissiles.splice(i, 1); // Destroy missile
          explosionSound.play();
          explosions.push({ x: m.pos.x, y: m.pos.y, size: m.size * 1.5, startTime: millis() });
          break;
        }
      }
      if (i >= bossMissiles.length || bossMissiles[i] !== m) continue; // Missile destroyed

    } else {
      // --- STANDARD / REFLECTED LOGIC ---
      if (!m.isReflected) {
        let target = rocketPos.copy();
        let desired = p5.Vector.sub(target, m.pos);
        desired.setMag(m.maxSpeed);
        let steer = p5.Vector.sub(desired, m.vel);
        steer.limit(m.maxForce * timeScale);
        m.vel.add(p5.Vector.mult(steer, timeScale));
        m.pos.add(p5.Vector.mult(m.vel, timeScale));
      } else {
        // Partial Homing Assist (Reflected)
        let target = boss.pos.copy();
        let desired = p5.Vector.sub(target, m.pos);
        desired.setMag(m.maxSpeed * 1.5);
        let steer = p5.Vector.sub(desired, m.vel);
        steer.limit(0.1 * timeScale); // Gentle steering
        m.vel.add(p5.Vector.mult(steer, timeScale));
        m.pos.add(p5.Vector.mult(m.vel, timeScale));
      }
    }

    // Missile Trail (Skip if held)
    if (m !== heldMissile && frameCount % 2 === 0) {
      let backDir = m.vel.copy().normalize().mult(-1);
      let tailPos = p5.Vector.add(m.pos, p5.Vector.mult(backDir, m.size * 0.6));
      
      boostParticles.push({
        x: tailPos.x + random(-3, 3),
        y: tailPos.y + random(-3, 3),
        vx: backDir.x * 2 + random(-1, 1),
        vy: backDir.y * 2 + random(-1, 1),
        life: 255,
        decay: 10,
        size: random(6, 12) * max(uiScaleX, uiScaleY),
        r: 255, g: random(100, 220), b: 50,
        glow: 20
      });
    }

    // Draw Missile
    push();
    translate(m.pos.x, m.pos.y);
    if (m === heldMissile) {
      // Wobble if held
      rotate(PI / 2 + sin(millis() * 0.02) * 0.1);
      drawingContext.shadowBlur = 20 + sin(millis() * 0.01) * 5;
      drawingContext.shadowColor = '#B432FF';
    } else {
      rotate(m.vel.heading() + PI / 2);
      drawingContext.shadowBlur = 0;
    }
    imageMode(CENTER);
    image(missileImg, 0, 0, m.size, m.size * 2);
    pop();

    // Skip collisions if held
    if (m === heldMissile) continue;

    // Off-screen cleanup
    if (abs(m.pos.x - camPos.x) > width / 2 + 400 || abs(m.pos.y - camPos.y) > height / 2 + 400) {
      bossMissiles.splice(i, 1);
      continue;
    }

    // Collision: Shield (Reflect Missile) - Triggers Overload
    if (!m.isReflected && isShieldActive && dist(m.pos.x, m.pos.y, rocketPos.x, rocketPos.y) < 100 * uiScaleX) {
      m.isReflected = true;
      m.isThrown = false; // Clear thrown state if reflected by shield
      
      // Reflect based on shield normal (Physical bounce)
      let normal = p5.Vector.sub(m.pos, rocketPos).normalize();
      let vIn = m.vel.copy();
      let dot = vIn.dot(normal);
      let vReflect = p5.Vector.sub(vIn, p5.Vector.mult(normal, 2 * dot));
      
      m.vel = vReflect.normalize().mult(m.maxSpeed * 1.5);
      
      // Trigger Shield Overload: Disable shield for 0.5 seconds
      isShieldActive = false;
      shieldOverloadEndTime = millis() + 500;
      shieldCooldownEnd = millis() + 500;
      
      // Feedback
      hitSound.setVolume(0.8);
      hitSound.play();
      
      // Shield Break Particles
      for (let k = 0; k < 20; k++) {
        boostParticles.push({
          x: rocketPos.x,
          y: rocketPos.y,
          vx: random(-8, 8),
          vy: random(-8, 8),
          life: 40,
          decay: 5,
          size: random(4, 8) * max(uiScaleX, uiScaleY),
          r: 0, g: 255, b: 255
        });
      }
      continue;
    }

    // Collision: Reflected OR Thrown Missile hits Boss
    if (m.isReflected || m.isThrown) {
      let d = dist(m.pos.x, m.pos.y, boss.pos.x, boss.pos.y);
      let shieldRadius = (boss.size * 1.1) / 2;

      // Case 1: Shield is UP -> Hit Shield (Disable Boss Shield)
      if (!isBossVulnerable && d < shieldRadius) {
        bossVulnerableEndTime = millis() + 6000;
        bossMissiles.splice(i, 1);
        
        hitSound.setVolume(0.8);
        hitSound.play();
        
        // Shield Break Particles
        for (let k = 0; k < 15; k++) {
          boostParticles.push({
            x: m.pos.x, y: m.pos.y,
            vx: random(-5, 5), vy: random(-5, 5),
            life: 60, decay: 5, size: random(4, 8) * max(uiScaleX, uiScaleY),
            r: 255, g: 50, b: 50
          });
        }
        continue;
      }

      // Case 2: Shield is DOWN -> Hit Body (Damage)
      if (isBossVulnerable && d < boss.size / 2) {
        boss.hp -= 15;
        bossMissiles.splice(i, 1);
        explosionSound.play();
        explosions.push({ x: m.pos.x, y: m.pos.y, size: m.size * 1.5, startTime: millis() });
        continue;
      }
    }

    // Collision: Rocket (Damage)
    if (playerDeathState === 'alive' && !m.isReflected && dist(m.pos.x, m.pos.y, rocketPos.x, rocketPos.y) < m.size / 2 + 40 * uiScaleX) {
      if (millis() > invincibleEndTime) {
        rocketHP--;
        damageSound.setVolume(0.6);
        damageSound.play();
        invincibleEndTime = millis() + 3000;
        if (rocketHP <= 0) {
          triggerPlayerDeath();
        }
      }
      // Missile explodes on impact
      bossMissiles.splice(i, 1);
      explosions.push({ x: m.pos.x, y: m.pos.y, size: m.size * 1.5, startTime: millis() });
      explosionSound.play();
    }
  }

  // 5. Bullet Interaction (Shield Block)
  let shieldRadius = (boss.size * 1.1) / 2;
  let bossCenterY = boss.pos.y + floatY;

  for (let i = bullets.length - 1; i >= 0; i--) {
    let b = bullets[i];
    if (dist(b.x, b.y, boss.pos.x, bossCenterY) < shieldRadius) {
      bullets.splice(i, 1);
      
      if (!isBossVulnerable) {
        // Block particles (Shield Active)
        for (let k = 0; k < 5; k++) {
          boostParticles.push({
            x: b.x,
            y: b.y,
            vx: random(-3, 3),
            vy: random(-3, 3),
            life: 100,
            decay: 10,
            size: random(2, 5) * max(uiScaleX, uiScaleY),
            r: 255, g: 50, b: 50
          });
        }
      } else {
        // Damage Boss (Shield Down)
        boss.hp -= 2;
        hitSound.setVolume(0.3);
        hitSound.play();
        
        // Impact particles
        for (let k = 0; k < 5; k++) {
          boostParticles.push({
            x: b.x,
            y: b.y,
            vx: random(-3, 3),
            vy: random(-3, 3),
            life: 100,
            decay: 10,
            size: random(2, 5) * max(uiScaleX, uiScaleY),
            r: 255, g: 100, b: 50
          });
        }
      }
    }
  }
}

function gameMousePressed() {
  if (mouseButton === LEFT) {
    // Prevent overlap with laser
    if (laserActive || isChargingLaser) return;

    // Telekinesis Cooldown Check
    if (millis() < teleCooldownEnd) return;

    // Energy Check
    if (abilityEnergy < 10) return;

    // Try to grab closest enemy
    let worldMx = mouseX - width / 2 + camPos.x;
    let worldMy = mouseY - height / 2 + camPos.y;
    let mousePos = createVector(worldMx, worldMy);

    let closestDist = 300 * max(uiScaleX, uiScaleY); // Grab range
    let target = null;

    for (let e of enemies) {
      let d = dist(mousePos.x, mousePos.y, e.pos.x, e.pos.y);
      if (d < closestDist) {
        closestDist = d;
        target = e;
      }
    }

    if (target) {
      heldEnemy = target;
      heldEnemy.isThrown = false;
      teleGrabTime = millis();
      laserCooldownEnd = 0;
    } else {
      // Check boss missiles
      for (let m of bossMissiles) {
        let d = dist(mousePos.x, mousePos.y, m.pos.x, m.pos.y);
        if (d < closestDist) {
          closestDist = d;
          heldMissile = m;
        }
      }
      if (heldMissile) {
        heldMissile.isThrown = false;
        heldMissile.isReflected = false; // Reset reflection state
        teleGrabTime = millis();
        laserCooldownEnd = 0;
      }
      if (!heldMissile) {
        // Check asteroids
        for (let a of asteroids) {
          let d = dist(mousePos.x, mousePos.y, a.x, a.y);
          if (d < closestDist) {
            closestDist = d;
            heldAsteroid = a;
          }
        }
        if (heldAsteroid) {
          heldAsteroid.isThrown = false;
          teleGrabTime = millis();
          laserCooldownEnd = 0;
        }
      }
    }
  }
}

function gameMouseReleased() {
  if (heldEnemy) {
    // Throw logic
    let throwDir = p5.Vector.sub(heldEnemy.pos, heldEnemy.prevPos || heldEnemy.pos);
    heldEnemy.throwVel = throwDir.mult(1.5); // Add some force
    heldEnemy.isThrown = true;
    heldEnemy = null;

    laserCooldownEnd = millis() + 2000; // Cooldown after manual release
    teleCooldownEnd = millis() + 3000;
  } else if (heldMissile) {
    // Throw logic for missile
    let throwDir = p5.Vector.sub(heldMissile.pos, heldMissile.prevPos || heldMissile.pos);
    heldMissile.vel = throwDir.mult(1.5); // Add some force
    heldMissile.isThrown = true;
    heldMissile = null;

    laserCooldownEnd = millis() + 2000;
    teleCooldownEnd = millis() + 3000;
  } else if (heldAsteroid) {
    // Throw logic for asteroid
    let throwDir = createVector(heldAsteroid.x - (heldAsteroid.prevX || heldAsteroid.x), heldAsteroid.y - (heldAsteroid.prevY || heldAsteroid.y));
    heldAsteroid.throwVel = throwDir.mult(1.5);
    heldAsteroid.isThrown = true;
    heldAsteroid = null;
    laserCooldownEnd = millis() + 2000;
    teleCooldownEnd = millis() + 3000;
  }
}

function updateAndDrawLaser() {
  let isCinematic = boss && boss.deathState !== 'alive';
  if (isCinematic) return;

  // Energy Drain for Laser (Charge & Active)
  if (isChargingLaser || laserActive) {
    abilityEnergy -= (ABILITY_MAX / 200) * timeScale; // Slower drain (approx 3.3s total)
    if (abilityEnergy <= 0) {
      if (isChargingLaser) chargeSound.stop();
      if (laserActive) laserSound.stop();
      isChargingLaser = false;
      laserActive = false;
    }
  }

  // 1. Charge Phase
  if (isChargingLaser) {
    let chargeDuration = 1000;
    let elapsed = millis() - chargeStartTime;
    let progress = constrain(elapsed / chargeDuration, 0, 1);

    // Calculate nose position for glow
    let noseOffset = 60 * uiScaleY;
    let startPos = createVector(
      rocketPos.x + cos(rocketAngle) * noseOffset,
      rocketPos.y + sin(rocketAngle) * noseOffset
    );

    // Draw Charge Glow (Pulsing Blue)
    push();
    noStroke();
    let pulse = sin(elapsed * 0.02) * 0.5 + 0.5; 
    let size = (20 + 40 * progress + 10 * pulse) * max(uiScaleX, uiScaleY);
    let alpha = (100 + 155 * progress);
    
    fill(0, 100, 255, alpha * 0.4);
    ellipse(startPos.x, startPos.y, size * 1.5);
    fill(200, 240, 255, alpha);
    ellipse(startPos.x, startPos.y, size * 0.6);
    pop();

    if (elapsed >= chargeDuration) {
      isChargingLaser = false;
      laserActive = true;
      laserEndTime = millis() + 1500;
      laserCooldownEnd = laserEndTime + 5000; // Cooldown starts after firing ends
      
      // Overlap charge sound fade out (0.2s)
      chargeSound.setVolume(0, 0.2);
      chargeSound.stop(0.2);

      laserSound.setVolume(0.5);
      laserSound.loop();
    } else {
      return; // Don't draw beam yet
    }
  }

  if (!laserActive) return;

  if (millis() > laserEndTime) {
    laserActive = false;
    // Tail effect: fade out naturally
    laserSound.setVolume(0, 0.4);
    laserSound.stop(0.4);
    return;
  }

  // Calculate Laser Geometry
  let worldMx = mouseX - width / 2 + camPos.x;
  let worldMy = mouseY - height / 2 + camPos.y;

  // Calculate start position (Nose of rocket)
  let noseOffset = 60 * uiScaleY;
  let startPos = createVector(
    rocketPos.x + cos(rocketAngle) * noseOffset,
    rocketPos.y + sin(rocketAngle) * noseOffset
  );

  let dir = createVector(worldMx - startPos.x, worldMy - startPos.y);
  dir.normalize();

  let maxLen = max(width, height) * 2;
  let fullEndPos = p5.Vector.add(startPos, p5.Vector.mult(dir, maxLen));

  // Extension effect: Rapidly interpolate to full length
  let laserDuration = 1500;
  let startTime = laserEndTime - laserDuration;
  let extensionTime = 150; // ms
  let t = constrain((millis() - startTime) / extensionTime, 0.001, 1);
  
  let endPos = p5.Vector.lerp(startPos, fullEndPos, t);

  // Boss Collision & Beam Shortening
  if (boss) {
    let floatY = sin(millis() * 0.002) * 20 * uiScaleY;
    let bossCenter = createVector(boss.pos.x, boss.pos.y + floatY);
    let isBossVulnerable = millis() < bossVulnerableEndTime;
    let hitRadius = isBossVulnerable ? boss.size / 2 : (boss.size * 1.1) / 2;

    let toBoss = p5.Vector.sub(bossCenter, startPos);
    let tProj = toBoss.dot(dir);
    let perpDistSq = toBoss.magSq() - tProj * tProj;

    if (perpDistSq < hitRadius * hitRadius && tProj > 0) {
      let dt = sqrt(hitRadius * hitRadius - perpDistSq);
      let hitDist = tProj - dt;
      let currentLen = p5.Vector.dist(startPos, endPos);

      if (hitDist < currentLen) {
        endPos = p5.Vector.add(startPos, p5.Vector.mult(dir, hitDist));

        if (!isBossVulnerable) {
          // Shield Block (Weaker Blue Spark)
          if (frameCount % 4 === 0) {
            for (let k = 0; k < 5; k++) {
              boostParticles.push({
                x: endPos.x + random(-5, 5),
                y: endPos.y + random(-5, 5),
                vx: random(-3, 3),
                vy: random(-3, 3),
                life: 60,
                decay: 10,
                size: random(2, 5) * max(uiScaleX, uiScaleY),
                r: 100, g: 200, b: 255
              });
            }
          }
        } else {
          // Damage Boss
          if (millis() - boss.lastLaserHitTime > 400) {
            boss.hp -= 8;
            boss.lastLaserHitTime = millis();
          }
          // Impact particles (Blue)
          for (let k = 0; k < 2; k++) {
            boostParticles.push({
              x: endPos.x,
              y: endPos.y,
              vx: random(-6, 6),
              vy: random(-6, 6),
              life: 100,
              decay: 15,
              size: random(4, 8) * max(uiScaleX, uiScaleY),
              r: 0, g: 150, b: 255
            });
          }
        }
      }
    }
  }

  // Draw Laser
  push();
  let ctx = drawingContext;

  // Glow: thicker, semi-transparent blue line behind
  let glowGrad = ctx.createLinearGradient(startPos.x, startPos.y, endPos.x, endPos.y);
  glowGrad.addColorStop(0, 'rgba(100, 200, 255, 0.4)');
  glowGrad.addColorStop(1, 'rgba(0, 50, 200, 0.1)');

  ctx.strokeStyle = glowGrad;
  ctx.lineWidth = random(15, 25) * max(uiScaleX, uiScaleY);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startPos.x, startPos.y);
  ctx.lineTo(endPos.x, endPos.y);
  ctx.stroke();
  
  // Core: thin, bright blue/white line
  let coreGrad = ctx.createLinearGradient(startPos.x, startPos.y, endPos.x, endPos.y);
  coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  coreGrad.addColorStop(1, 'rgba(0, 100, 255, 1)');

  ctx.strokeStyle = coreGrad;
  ctx.lineWidth = random(3, 6) * max(uiScaleX, uiScaleY);
  ctx.beginPath();
  ctx.moveTo(startPos.x, startPos.y);
  ctx.lineTo(endPos.x, endPos.y);
  ctx.stroke();

  // Traveling Highlights (Motion)
  stroke(255, 255, 255, 180);
  strokeWeight(random(5, 9) * max(uiScaleX, uiScaleY));

  let numDashes = 5;
  let flowSpeed = 0.002;
  let dashLen = 0.05;

  for (let i = 0; i < numDashes; i++) {
    let t = (millis() * flowSpeed + i * (1 / numDashes)) % 1;
    let p1 = p5.Vector.lerp(startPos, endPos, t);
    let p2 = p5.Vector.lerp(startPos, endPos, min(1, t + dashLen));
    line(p1.x, p1.y, p2.x, p2.y);
  }
  pop();

  // Draw Firing Sparkle (Visual Continuity)
  push();
  noStroke();
  let firePulse = sin(millis() * 0.05) * 0.5 + 0.5;
  let fireSize = (15 + 5 * firePulse) * max(uiScaleX, uiScaleY);

  fill(0, 100, 255, 100);
  ellipse(startPos.x, startPos.y, fireSize * 2.0);

  fill(200, 240, 255, 200);
  ellipse(startPos.x, startPos.y, fireSize * 0.8);
  pop();

  // Collision
  for (let i = enemies.length - 1; i >= 0; i--) {
    let e = enemies[i];
    let d = distToSegment(e.pos, startPos, endPos);
    if (d < e.size / 2) {
      // Calculate hit point for particles
      let v = startPos;
      let w = endPos;
      let p = e.pos;
      let l2 = (v.x - w.x) * (v.x - w.x) + (v.y - w.y) * (v.y - w.y);
      let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
      t = constrain(t, 0, 1);
      let hitX = v.x + t * (w.x - v.x);
      let hitY = v.y + t * (w.y - v.y);

      // Spawn impact particles
      for (let k = 0; k < 15; k++) {
        boostParticles.push({
          x: hitX,
          y: hitY,
          vx: random(-6, 6),
          vy: random(-6, 6),
          life: 255,
          decay: random(15, 30),
          size: random(4, 10) * max(uiScaleX, uiScaleY),
          r: 180, g: 230, b: 255
        });
      }

      e.hp = 0;
      explosionSound.setVolume(0.5);
      explosionSound.play();

      explosions.push({
        x: e.pos.x,
        y: e.pos.y,
        size: e.size * 1.5,
        startTime: millis()
      });

      if (random() < 0.25) {
        healthPickups.push({
          x: e.pos.x,
          y: e.pos.y,
          size: 30 * max(uiScaleX, uiScaleY),
          driftPhase: random(TWO_PI)
        });
      }

      enemies.splice(i, 1);
    }
  }
}

function distToSegment(p, v, w) {
  let l2 = (v.x - w.x) * (v.x - w.x) + (v.y - w.y) * (v.y - w.y);
  if (l2 == 0) return dist(p.x, p.y, v.x, v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  let projX = v.x + t * (w.x - v.x);
  let projY = v.y + t * (w.y - v.y);
  return dist(p.x, p.y, projX, projY);
}

function updateExplosions() {
  let isCinematic = boss && boss.deathState !== 'alive';

  let blastDuration = 450; // Slow playback for 3 frames (150ms per frame)
  let fogDuration = 200;

  for (let i = explosions.length - 1; i >= 0; i--) {
    let ex = explosions[i];
    if (!isCinematic) {
    let elapsed = millis() - ex.startTime;
    ex.elapsed = elapsed; // Store for drawing if frozen

    if (elapsed < blastDuration) {
      // BLAST PHASE (GIF)
      let frame = floor(map(elapsed, 0, blastDuration, 0, 3));
      blastGif.setFrame(frame);

      push();
      translate(ex.x, ex.y);
      imageMode(CENTER);
      image(blastGif, 0, 0, ex.size, ex.size);
      pop();
    } else if (elapsed < blastDuration + fogDuration) {
      // FOG PHASE (After-effect)
      let fogElapsed = elapsed - blastDuration;
      let progress = fogElapsed / fogDuration;
      let fogSize = ex.size * (1.0 + progress * 0.3); // Expand slightly
      let alpha = map(progress, 0, 1, 150, 0); // Fade out

      push();
      translate(ex.x, ex.y);
      noStroke();
      fill(60, 50, 40, alpha); // Dark brown / smoky
      ellipse(0, 0, fogSize);
      pop();
    } else {
      explosions.splice(i, 1);
    }
    } else {
      // Draw frozen state
      let elapsed = ex.elapsed || (millis() - ex.startTime);
      if (elapsed < blastDuration) {
        let frame = floor(map(elapsed, 0, blastDuration, 0, 3));
        blastGif.setFrame(frame);
        push();
        translate(ex.x, ex.y);
        imageMode(CENTER);
        image(blastGif, 0, 0, ex.size, ex.size);
        pop();
      } else {
        let fogElapsed = elapsed - blastDuration;
        let progress = fogElapsed / fogDuration;
        let fogSize = ex.size * (1.0 + progress * 0.3);
        let alpha = map(progress, 0, 1, 150, 0);
        push();
        translate(ex.x, ex.y);
        noStroke();
        fill(60, 50, 40, alpha);
        ellipse(0, 0, fogSize);
        pop();
      }
    }
  }
}

function triggerPlayerDeath() {
  if (playerDeathState !== 'alive') return;

  playerDeathState = 'exploding';
  playerDeathTimer = millis();

  explosionSound.setVolume(0.6);
  explosionSound.play();

  explosions.push({
    x: rocketPos.x,
    y: rocketPos.y,
    size: 150 * max(uiScaleX, uiScaleY),
    startTime: millis()
  });
}

function drawBossHealthBar() {
  if (!boss) return;

  let barW = width * 0.4;
  let barH = 14 * uiScaleY;
  let barX = (width - barW) / 2;
  let barY = height - 50 * uiScaleY;
  let radius = 8 * max(uiScaleX, uiScaleY);

  push();
  rectMode(CORNER);
  
  // Fill (Red)
  noStroke();
  fill(255, 0, 0);
  
  let padding = 3 * max(uiScaleX, uiScaleY);
  let innerMaxW = barW - padding * 2;
  let innerH = barH - padding * 2;
  let hpW = map(boss.hp, 0, 100, 0, innerMaxW);
  hpW = constrain(hpW, 0, innerMaxW);
  
  if (hpW > 0) {
    rect(barX + padding, barY + padding, hpW, innerH, radius * 0.6);
  }

  // Outline (White)
  noFill();
  stroke(255);
  strokeWeight(3 * max(uiScaleX, uiScaleY));
  rect(barX, barY, barW, barH, radius);
  
  pop();
}

function spawnReinforcements(count) {
  for (let i = 0; i < count; i++) {
    let spawnX = camPos.x + random(-width / 2, width / 2);
    let spawnY = camPos.y - height / 2 - 150 * uiScaleY;
    let startSpeed = random(4, 6);
    enemies.push({
      pos: createVector(spawnX, spawnY),
      vel: createVector(0, 0),
      baseSpeed: startSpeed,
      speed: startSpeed,
      spawnTime: millis(),
      size: 100 * max(uiScaleX, uiScaleY),
      hp: 2
    });
  }
}

function updateAndDrawFireworks() {
  // Trigger condition: Boss defeated AND near ground (city visible)
  if (hasDefeatedBoss && altitude < 3000) {
    if (random() < 0.05) { // Spawn chance
      fireworks.push({
        x: random(width * 0.1, width * 0.9),
        y: height + 50 * uiScaleY,
        vx: random(-1, 1),
        vy: random(-12, -18) * uiScaleY,
        color: color(255, 255, 255),
        state: 'rising',
        particles: []
      });
    }
  }

  for (let i = fireworks.length - 1; i >= 0; i--) {
    let fw = fireworks[i];

    if (fw.state === 'rising') {
      fw.x += fw.vx;
      fw.y += fw.vy;
      fw.vy += 0.2; // Gravity

      // Draw rising
      stroke(fw.color);
      strokeWeight(6 * uiScaleX);
      point(fw.x, fw.y);

      // Explode condition (apex)
      if (fw.vy >= -2) {
        fw.state = 'exploding';
        // Create particles
        for (let j = 0; j < 40; j++) {
          let angle = random(TWO_PI);
          let speed = random(2, 6) * uiScaleX;
          fw.particles.push({
            x: fw.x,
            y: fw.y,
            vx: cos(angle) * speed,
            vy: sin(angle) * speed,
            life: 255,
            decay: random(2, 4)
          });
        }
        // Soft pop sound
        explosionSound.play(0, random(1.5, 2.5), 0.1);
      }
    } else if (fw.state === 'exploding') {
      for (let p of fw.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05; // Gravity
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= p.decay;

        if (p.life > 0) {
          noStroke();
          drawingContext.shadowBlur = 15;
          drawingContext.shadowColor = 'white';
          fill(255, 255, 255, p.life);
          ellipse(p.x, p.y, 6 * uiScaleX);
          drawingContext.shadowBlur = 0;
        }
      }
      // Remove if all particles dead
      if (fw.particles.every(p => p.life <= 0)) {
        fireworks.splice(i, 1);
      }
    }
  }
}