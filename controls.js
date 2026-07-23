// =========================================================
// MOBILE TOUCH CONTROLS
// Adds a virtual joystick (left) for movement and action
// buttons (right) for Fire / Boost / Shield / Laser.
// Auto-detects touch devices, and always exposes a manual
// toggle button (top-right) in case detection guesses wrong.
// =========================================================

// Global input state read by game.js movement logic
let mobileLeft = false;
let mobileRight = false;
let mobileThrust = false;
let mobileBack = false;

// Whether the on-screen control layer is currently shown
let mobileControlsActive = false;

(function () {
  let joystickPointerId = null;
  let boostPointerId = null;
  let fireHoldInterval = null;

  function isLikelyTouchDevice() {
    let hasTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
    let narrowScreen = Math.min(window.innerWidth, window.innerHeight) < 900;
    return hasTouch && narrowScreen;
  }

  function injectStyles() {
    const style = document.createElement("style");
    style.textContent = `
      #mobileControlsToggle {
        position: fixed;
        top: 14px;
        right: 14px;
        z-index: 10001;
        width: 46px;
        height: 46px;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.45);
        border: 2px solid rgba(255, 255, 255, 0.55);
        color: #fff;
        font-size: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        -webkit-user-select: none;
        user-select: none;
        touch-action: none;
        backdrop-filter: blur(3px);
      }
      #mobileControlsToggle.on {
        background: rgba(90, 180, 255, 0.5);
        border-color: rgba(255, 255, 255, 0.9);
      }

      #mobileControlsUI {
        position: fixed;
        inset: 0;
        z-index: 9500;
        pointer-events: none;
        display: none;
      }
      #mobileControlsUI.visible {
        display: block;
      }

      .zp-joystick-base {
        position: absolute;
        left: 55px;
        bottom: 65px;
        width: 150px;
        height: 150px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.08);
        border: 2px solid rgba(255, 255, 255, 0.35);
        pointer-events: auto;
        touch-action: none;
      }
      .zp-joystick-knob {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 60px;
        height: 60px;
        margin-left: -30px;
        margin-top: -30px;
        border-radius: 50%;
        background: rgba(120, 180, 255, 0.55);
        border: 2px solid rgba(255, 255, 255, 0.85);
        pointer-events: none;
      }

      .zp-action-btn {
        position: absolute;
        width: 80px;
        height: 80px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-direction: column;
        color: #fff;
        font-weight: bold;
        font-size: 11px;
        letter-spacing: 0.5px;
        border: 2px solid rgba(255, 255, 255, 0.45);
        pointer-events: auto;
        touch-action: none;
        -webkit-user-select: none;
        user-select: none;
        backdrop-filter: blur(2px);
        transition: transform 0.06s ease-out;
      }
      .zp-action-btn:active,
      .zp-action-btn.zp-pressed {
        transform: scale(0.9);
      }
      .zp-action-btn .zp-icon {
        font-size: 22px;
        line-height: 1;
        margin-bottom: 2px;
      }

      /* Diamond layout, center shifted up + left away from the screen corner */
      #zpBtnShoot {
        right: 110px;
        bottom: 25px;
        background: rgba(255, 90, 90, 0.28);
      }
      #zpBtnLaser {
        right: 110px;
        bottom: 195px;
        background: rgba(200, 120, 255, 0.28);
      }
      #zpBtnBoost {
        right: 195px;
        bottom: 110px;
        background: rgba(90, 180, 255, 0.28);
      }
      #zpBtnShield {
        right: 25px;
        bottom: 110px;
        background: rgba(120, 255, 150, 0.28);
      }

      @media (max-width: 480px) {
        .zp-joystick-base { width: 130px; height: 130px; left: 40px; bottom: 48px; }
        .zp-joystick-knob { width: 52px; height: 52px; margin-left: -26px; margin-top: -26px; }
        .zp-action-btn { width: 70px; height: 70px; }
        #zpBtnShoot { right: 85px; bottom: 15px; }
        #zpBtnLaser { right: 85px; bottom: 155px; }
        #zpBtnBoost { right: 155px; bottom: 85px; }
        #zpBtnShield { right: 15px; bottom: 85px; }
      }
    `;
    document.head.appendChild(style);
  }

  function buildDOM() {
    // Manual toggle button (always available, top-right corner)
    const toggle = document.createElement("div");
    toggle.id = "mobileControlsToggle";
    toggle.textContent = "🕹";
    toggle.title = "Toggle touch controls";
    document.body.appendChild(toggle);

    // Control layer
    const ui = document.createElement("div");
    ui.id = "mobileControlsUI";

    const joyBase = document.createElement("div");
    joyBase.className = "zp-joystick-base";
    joyBase.id = "zpJoystickBase";
    const joyKnob = document.createElement("div");
    joyKnob.className = "zp-joystick-knob";
    joyKnob.id = "zpJoystickKnob";
    joyBase.appendChild(joyKnob);
    ui.appendChild(joyBase);

    function makeButton(id, icon, label) {
      const btn = document.createElement("div");
      btn.className = "zp-action-btn";
      btn.id = id;
      btn.innerHTML = `<span class="zp-icon">${icon}</span><span>${label}</span>`;
      ui.appendChild(btn);
      return btn;
    }

    const btnShoot = makeButton("zpBtnShoot", "🔫", "FIRE");
    const btnBoost = makeButton("zpBtnBoost", "🚀", "BOOST");
    const btnShield = makeButton("zpBtnShield", "🛡", "SHIELD");
    const btnLaser = makeButton("zpBtnLaser", "⚡", "LASER");

    document.body.appendChild(ui);

    return { ui, toggle, joyBase, joyKnob, btnShoot, btnBoost, btnShield, btnLaser };
  }

  function setup() {
    injectStyles();
    const dom = buildDOM();

    mobileControlsActive = isLikelyTouchDevice();
    applyVisibility(dom.ui, dom.toggle);

    dom.toggle.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      mobileControlsActive = !mobileControlsActive;
      applyVisibility(dom.ui, dom.toggle);
    });

    // ---------- Joystick ----------
    function updateJoystick(e) {
      const rect = dom.joyBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const maxDist = rect.width / 2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }
      dom.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;

      const deadzone = maxDist * 0.28;
      mobileLeft = dx < -deadzone;
      mobileRight = dx > deadzone;
      // Any deflection of the stick engages forward thrust — direction only steers.
      mobileThrust = dist > deadzone;
      mobileBack = false;
    }

    function resetJoystick() {
      dom.joyKnob.style.transform = "translate(0px, 0px)";
      mobileLeft = false;
      mobileRight = false;
      mobileThrust = false;
      mobileBack = false;
    }

    dom.joyBase.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      joystickPointerId = e.pointerId;
      dom.joyBase.setPointerCapture(e.pointerId);
      updateJoystick(e);
    });
    dom.joyBase.addEventListener("pointermove", (e) => {
      if (e.pointerId !== joystickPointerId) return;
      e.preventDefault();
      updateJoystick(e);
    });
    function endJoystick(e) {
      if (e.pointerId !== joystickPointerId) return;
      joystickPointerId = null;
      resetJoystick();
    }
    dom.joyBase.addEventListener("pointerup", endJoystick);
    dom.joyBase.addEventListener("pointercancel", endJoystick);

    // ---------- Fire button (single tap + repeat while held) ----------
    dom.btnShoot.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      dom.btnShoot.classList.add("zp-pressed");
      if (typeof triggerShootInput === "function") triggerShootInput();
      clearInterval(fireHoldInterval);
      fireHoldInterval = setInterval(() => {
        if (typeof triggerShootInput === "function") triggerShootInput();
      }, 180);
    });
    function stopFire(e) {
      dom.btnShoot.classList.remove("zp-pressed");
      clearInterval(fireHoldInterval);
      fireHoldInterval = null;
    }
    dom.btnShoot.addEventListener("pointerup", stopFire);
    dom.btnShoot.addEventListener("pointercancel", stopFire);
    dom.btnShoot.addEventListener("pointerleave", stopFire);

    // ---------- Boost button (held) ----------
    dom.btnBoost.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      boostPointerId = e.pointerId;
      dom.btnBoost.classList.add("zp-pressed");
      dom.btnBoost.setPointerCapture(e.pointerId);
      isBoosting = true;
    });
    function endBoost(e) {
      if (e.pointerId !== boostPointerId) return;
      boostPointerId = null;
      dom.btnBoost.classList.remove("zp-pressed");
      isBoosting = false;
    }
    dom.btnBoost.addEventListener("pointerup", endBoost);
    dom.btnBoost.addEventListener("pointercancel", endBoost);

    // ---------- Shield button (single tap) ----------
    dom.btnShield.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      dom.btnShield.classList.add("zp-pressed");
      if (typeof triggerShieldInput === "function") triggerShieldInput();
    });
    function releaseShieldVisual() {
      dom.btnShield.classList.remove("zp-pressed");
    }
    dom.btnShield.addEventListener("pointerup", releaseShieldVisual);
    dom.btnShield.addEventListener("pointercancel", releaseShieldVisual);
    dom.btnShield.addEventListener("pointerleave", releaseShieldVisual);

    // ---------- Laser button (single tap) ----------
    dom.btnLaser.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      dom.btnLaser.classList.add("zp-pressed");
      if (typeof triggerLaserInput === "function") triggerLaserInput();
    });
    function releaseLaserVisual() {
      dom.btnLaser.classList.remove("zp-pressed");
    }
    dom.btnLaser.addEventListener("pointerup", releaseLaserVisual);
    dom.btnLaser.addEventListener("pointercancel", releaseLaserVisual);
    dom.btnLaser.addEventListener("pointerleave", releaseLaserVisual);

    window._zpMobileDOM = dom;
  }

  function applyVisibility(ui, toggle) {
    if (mobileControlsActive) {
      ui.classList.add("visible");
      toggle.classList.add("on");
    } else {
      ui.classList.remove("visible");
      toggle.classList.remove("on");
      mobileLeft = false;
      mobileRight = false;
      mobileThrust = false;
      mobileBack = false;
    }
  }

  // Called every frame from draw() in sketch.js.
  // showDuringGame: whether we're currently in active, unpaused gameplay.
  window.updateMobileControlsVisibility = function (showDuringGame) {
    const dom = window._zpMobileDOM;
    if (!dom) return;
    const shouldShow = mobileControlsActive && showDuringGame;
    dom.ui.classList.toggle("visible", shouldShow);
    if (!shouldShow) {
      mobileLeft = false;
      mobileRight = false;
      mobileThrust = false;
      mobileBack = false;
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();
