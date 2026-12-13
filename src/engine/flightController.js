import * as THREE from 'three';

/**
 * True Omnidirectional 360° × 360° Quaternion Starship Flight Controller (Batch 2)
 * Zero gimbal lock, zero pitch clamps — loop vertically over poles, dive upside-down across Saturn's rings!
 *
 * Controls:
 *  - W / ArrowUp    : Pitch Up (local +X rotation — unlimited 360°!)
 *  - S / ArrowDown  : Pitch Down (local -X rotation — unlimited 360°!)
 *  - A / ArrowLeft  : Yaw Left (local +Y rotation — unlimited 360°!)
 *  - D / ArrowRight : Yaw Right (local -Y rotation — unlimited 360°!)
 *  - Q / E          : Roll Left / Roll Right (local Z barrel roll!)
 *  - Shift          : Warp Overdrive (Option A: Tree tilts forward into blazing rocket spearhead!)
 *  - Space / C      : Hover Brake (slow down smoothly to orbit & admire celestial wonders)
 */
export class FlightController {
  constructor() {
    this.spawnPos = new THREE.Vector3(0, 15, 0);
    this.spawnEuler = new THREE.Euler(-0.02, -0.09, 0, 'YXZ');

    this.position = this.spawnPos.clone();
    this.velocity = new THREE.Vector3(0, 0, -28);

    // Pure quaternion orientation for true omnidirectional 360° x 360° flight!
    this.headingQuat = new THREE.Quaternion();
    this.forwardDir = new THREE.Vector3(0, 0, -1);
    this.rightDir = new THREE.Vector3(1, 0, 0);
    this.upDir = new THREE.Vector3(0, 1, 0);

    // Local angular velocities (rad/s)
    this.yawVel = 0;
    this.pitchVel = 0;
    this.rollVel = 0;
    this.visualBank = 0; // Expressive banking roll added only to visual Ark mesh during turns

    // Attitude & propulsion states
    this.warpFactor = 0; // 0 = Upright Ark, 1 = Flat Spearhead Warp Rocket
    this.hyperCruiseFactor = 0; // 0 = Local Warp (220 u/s), 1 = Deep-Space Hyper-Cruise (780 u/s!)
    this.warpHoldSec = 0;
    this.treePitchTilt = 0.14;
    this.throttle = 0.45;
    this.slingshotBoostTimer = 0;

    // Speed tuning (Local Cruise -> Local Warp -> Deep-Space Hyper-Cruise with automatic proximity braking!)
    this.cruiseSpeed = 42;
    this.cruiseThrottleMult = 1.0; // Adjustable via mouse wheel (0.05 hover .. 1.8 brisk cruise!)
    this.warpSpeed = 225;
    this.hyperCruiseSpeed = 780;
    this.slingshotBonusSpeed = 120;

    // Optional Mouse Flight state (Drag-to-Steer always works; Mouse-Follow toggle via V!)
    this.mouseFollowMode = false;
    this.mouseDragging = false;
    this.mouseRightWarp = false;
    this.mouseLeftWarp = false; // In follow mode, LMB = Warp, RMB = Brake!
    this.mouseNdcX = 0; // -1..+1 relative to viewport center
    this.mouseNdcY = 0;
    this.mouseSteerX = 0; // Smoothed -1..+1 yaw deflection
    this.mouseSteerY = 0; // Smoothed -1..+1 pitch deflection

    // Spring-damped cinema chase camera following ship's true 3D local UP vector
    this.camPos = new THREE.Vector3(0, 20, 108);
    this.camLookAt = new THREE.Vector3(0, 14, 40);
    this.camUp = new THREE.Vector3(0, 1, 0);
    this.currentFov = 46;
    this.shakeIntensity = 0;

    // Reusable scratch quaternions/vectors
    this._qYaw = new THREE.Quaternion();
    this._qPitch = new THREE.Quaternion();
    this._qRoll = new THREE.Quaternion();
    this._axisX = new THREE.Vector3(1, 0, 0);
    this._axisY = new THREE.Vector3(0, 1, 0);
    this._axisZ = new THREE.Vector3(0, 0, 1);

    this.keys = {
      up: false,
      down: false,
      left: false,
      right: false,
      rollLeft: false,
      rollRight: false,
      warp: false,
      brake: false,
    };

    this.enabled = true;
    this._bindKeyboard();
    this._bindMouse();
    this.resetToSpawn();
  }

  setMouseFollowMode(enabled) {
    this.mouseFollowMode = !!enabled;
    if (!this.mouseFollowMode) {
      this.mouseLeftWarp = false;
      this.mouseSteerX = 0;
      this.mouseSteerY = 0;
    }
  }

  _bindMouse() {
    const isCanvasTarget = (el) => el && el.id === 'webgl-canvas';

    const updateNdc = (e) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      this.mouseNdcX = THREE.MathUtils.clamp((e.clientX / w) * 2 - 1, -1, 1);
      this.mouseNdcY = THREE.MathUtils.clamp(-((e.clientY / h) * 2 - 1), -1, 1);
    };

    window.addEventListener('pointerdown', (e) => {
      if (!this.enabled || !isCanvasTarget(e.target)) return;
      updateNdc(e);
      if (e.button === 0) {
        if (this.mouseFollowMode) {
          this.mouseLeftWarp = true;
        } else {
          this.mouseDragging = true;
        }
      } else if (e.button === 2) {
        this.mouseRightWarp = true;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.enabled) return;
      if (this.mouseFollowMode || this.mouseDragging) {
        updateNdc(e);
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (e.button === 0) {
        this.mouseDragging = false;
        this.mouseLeftWarp = false;
      } else if (e.button === 2) {
        this.mouseRightWarp = false;
      }
    });

    // Prevent right-click menu ONLY on the 3D WebGL canvas so RMB Warp/Brake feels like a native 3A game!
    window.addEventListener('contextmenu', (e) => {
      if (isCanvasTarget(e.target)) {
        e.preventDefault();
      }
    });

    // Smooth mouse-wheel cruise throttle fine-tuning (scroll down to hover, scroll up to cruise faster!)
    window.addEventListener(
      'wheel',
      (e) => {
        if (!this.enabled || !isCanvasTarget(e.target)) return;
        const delta = -Math.sign(e.deltaY) * 0.14;
        this.cruiseThrottleMult = THREE.MathUtils.clamp(this.cruiseThrottleMult + delta, 0.04, 1.85);
      },
      { passive: true }
    );
  }

  _bindKeyboard() {
    const mapKey = (e, pressed) => {
      const tag = document.activeElement?.tagName;
      if (pressed && (tag === 'INPUT' || tag === 'TEXTAREA')) return;

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.keys.up = pressed;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.keys.down = pressed;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.keys.left = pressed;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.keys.right = pressed;
          break;
        case 'KeyQ':
          this.keys.rollLeft = pressed;
          break;
        case 'KeyE':
          this.keys.rollRight = pressed;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.keys.warp = pressed;
          break;
        case 'Space':
        case 'KeyC':
          this.keys.brake = pressed;
          if (pressed && this.enabled && !tag) {
            e.preventDefault();
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', (e) => mapKey(e, true));
    window.addEventListener('keyup', (e) => mapKey(e, false));
    window.addEventListener('blur', () => this.clearInputs());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clearInputs();
    });
  }

  clearInputs() {
    this.keys.up = false;
    this.keys.down = false;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.rollLeft = false;
    this.keys.rollRight = false;
    this.keys.warp = false;
    this.keys.brake = false;
    this.mouseDragging = false;
    this.mouseLeftWarp = false;
    this.mouseRightWarp = false;
    this.mouseSteerX = 0;
    this.mouseSteerY = 0;
  }

  resetToSpawn() {
    this.position.copy(this.spawnPos);
    this.headingQuat.setFromEuler(this.spawnEuler);
    this.yawVel = 0;
    this.pitchVel = 0;
    this.rollVel = 0;
    this.visualBank = 0;
    this.warpFactor = 0;
    this.hyperCruiseFactor = 0;
    this.warpHoldSec = 0;
    this.cruiseThrottleMult = 1.0;
    this.treePitchTilt = 0.14;
    this.throttle = 0.45;
    this.slingshotBoostTimer = 0;
    this.shakeIntensity = 0;

    this._syncBasis();
    this.velocity.copy(this.forwardDir).multiplyScalar(this.cruiseSpeed * 0.85);

    this.camPos
      .copy(this.position)
      .addScaledVector(this.forwardDir, -22.5)
      .addScaledVector(this.upDir, 5.2);
    this.camLookAt.copy(this.position).addScaledVector(this.forwardDir, 28);
    this.camUp.copy(this.upDir);
    this.currentFov = 46;
  }

  _syncBasis() {
    this.headingQuat.normalize();
    this.forwardDir.set(0, 0, -1).applyQuaternion(this.headingQuat).normalize();
    this.rightDir.set(1, 0, 0).applyQuaternion(this.headingQuat).normalize();
    this.upDir.set(0, 1, 0).applyQuaternion(this.headingQuat).normalize();
  }

  addCameraShake(amount) {
    this.shakeIntensity = Math.min(2.6, Math.max(this.shakeIntensity, amount));
  }

  applyKnockback(vec) {
    this.velocity.add(vec);
  }

  triggerSlingshotBoost() {
    this.slingshotBoostTimer = Math.max(this.slingshotBoostTimer, 2.5);
  }

  /**
   * Advances true 360° quaternion orientation, physics forces (gravity + Neptune wind + Uranus cryo slow),
   * Option A upright-to-spearhead morph, and smooth 3D chase camera!
   */
  update(dt, externalForce = null, envEffects = {}, camera = null) {
    const hazardShake = envEffects.hazardShake || 0;
    const cryoSlow = envEffects.cryoSlow || 0;
    const nearestAlt = envEffects.nearestAltitude ?? Infinity;
    const interdictHyper = !!envEffects.interdictHyperCruise;
    const empTorque = envEffects.empTorque || 0;

    let yawInput = 0;
    let pitchInput = 0;
    let rollInput = 0;
    let wantWarp = false;
    let wantBrake = false;
    let mouseActive = false;

    if (this.enabled) {
      if (this.keys.left) yawInput += 1;
      if (this.keys.right) yawInput -= 1;
      if (this.keys.up) pitchInput += 1;
      if (this.keys.down) pitchInput -= 1;
      if (this.keys.rollLeft) rollInput += 1;
      if (this.keys.rollRight) rollInput -= 1;

      // Seamless Mouse Virtual-Joystick Steering (Drag LMB anytime OR Cursor-Follow mode!)
      // Keyboard always overrides cleanly if the player touches WASD!
      const hasKeyboardSteer = yawInput !== 0 || pitchInput !== 0;
      if (!hasKeyboardSteer && (this.mouseFollowMode || this.mouseDragging)) {
        mouseActive = true;
        const deadzone = 0.08;
        const mag = Math.hypot(this.mouseNdcX, this.mouseNdcY);
        let sx = 0;
        let sy = 0;
        if (mag > deadzone) {
          const scaled = Math.min(1, (mag - deadzone) / (0.82 - deadzone));
          // Quadratic response curve: ultra-fine precision near center, brisk 360° turns near edge!
          const curved = Math.pow(scaled, 1.35);
          sx = (this.mouseNdcX / mag) * curved;
          sy = (this.mouseNdcY / mag) * curved;
        }
        this.mouseSteerX = THREE.MathUtils.lerp(this.mouseSteerX, sx, Math.min(1, dt * 10));
        this.mouseSteerY = THREE.MathUtils.lerp(this.mouseSteerY, sy, Math.min(1, dt * 10));
        // Cursor right (+X) turns ship RIGHT (-yaw); cursor up (+Y) pitches ship UP (+pitch)
        yawInput = -this.mouseSteerX;
        pitchInput = this.mouseSteerY;
      } else {
        this.mouseSteerX = THREE.MathUtils.lerp(this.mouseSteerX, 0, Math.min(1, dt * 10));
        this.mouseSteerY = THREE.MathUtils.lerp(this.mouseSteerY, 0, Math.min(1, dt * 10));
      }

      if (this.mouseFollowMode) {
        wantWarp = this.keys.warp || this.mouseLeftWarp;
        wantBrake = this.keys.brake || this.mouseRightWarp;
      } else {
        wantWarp = this.keys.warp || this.mouseRightWarp;
        wantBrake = this.keys.brake;
      }
    }

    // 1) Snappy yet cinema-weighted 360° local-axis angular rates (zero pitch lock!)
    const turnRate = wantWarp ? 1.25 : 1.72;
    const pitchRate = wantWarp ? 1.15 : 1.56;
    const rollRate = 2.05;
    const angDamp = Math.min(1, dt * 6.8);

    this.yawVel = THREE.MathUtils.lerp(this.yawVel, yawInput * turnRate, angDamp);
    this.pitchVel = THREE.MathUtils.lerp(this.pitchVel, pitchInput * pitchRate, angDamp);
    this.rollVel = THREE.MathUtils.lerp(this.rollVel, rollInput * rollRate, angDamp);

    // Apply local-frame rotations via quaternion multiplication: unlimited 360° x 360° freedom!
    // During an EMP Magnetar Storm, electromagnetic pulses violently buffet yaw/pitch unless counter-steered!
    if (empTorque > 0.02) {
      const tNow = performance.now() * 0.004;
      this.yawVel += Math.sin(tNow * 3.7) * empTorque * 1.45 * dt * 4.0;
      this.pitchVel += Math.cos(tNow * 2.9) * empTorque * 1.25 * dt * 4.0;
    }

    if (Math.abs(this.yawVel) > 0.0001) {
      this._qYaw.setFromAxisAngle(this._axisY, this.yawVel * dt);
      this.headingQuat.multiply(this._qYaw);
    }
    if (Math.abs(this.pitchVel) > 0.0001) {
      this._qPitch.setFromAxisAngle(this._axisX, this.pitchVel * dt);
      this.headingQuat.multiply(this._qPitch);
    }
    if (Math.abs(this.rollVel) > 0.0001) {
      this._qRoll.setFromAxisAngle(this._axisZ, this.rollVel * dt);
      this.headingQuat.multiply(this._qRoll);
    }

    this._syncBasis();

    // Expressive visual bank on the Ark mesh while turning
    const targetBank = yawInput * (wantWarp ? 0.56 : 0.36);
    this.visualBank = THREE.MathUtils.lerp(this.visualBank, targetBank, Math.min(1, dt * 5.6));

    // 2) Option A Attitude Morph + Progressive Deep-Space Hyper-Cruise!
    const targetWarp = wantWarp && !wantBrake ? 1.0 : 0.0;
    this.warpFactor = THREE.MathUtils.lerp(this.warpFactor, targetWarp, Math.min(1, dt * 4.0));

    // Elite-Dangerous-style Supercruise: holding Shift in open deep space accelerates seamlessly up to 780 u/s,
    // and smoothly auto-brakes near planets — OR drops abruptly when interdicted by Dark-Matter Rifts / EMP Storms!
    if (interdictHyper) {
      this.warpHoldSec = 0;
      this.hyperCruiseFactor = THREE.MathUtils.lerp(this.hyperCruiseFactor, 0, Math.min(1, dt * 8.0));
    } else {
      if (wantWarp && !wantBrake) {
        this.warpHoldSec = Math.min(4.0, this.warpHoldSec + dt);
      } else {
        this.warpHoldSec = Math.max(0, this.warpHoldSec - dt * 3.5);
      }
      const openSpaceClearance = THREE.MathUtils.smoothstep(nearestAlt, 220, 680);
      const desiredHyper =
        wantWarp && !wantBrake && this.warpHoldSec > 0.75
          ? THREE.MathUtils.clamp((this.warpHoldSec - 0.75) / 1.9, 0, 1) * openSpaceClearance
          : 0;
      this.hyperCruiseFactor = THREE.MathUtils.lerp(
        this.hyperCruiseFactor,
        desiredHyper,
        Math.min(1, dt * (desiredHyper < this.hyperCruiseFactor ? 3.8 : 1.9))
      );
    }

    const targetTilt = wantBrake
      ? 0.02
      : THREE.MathUtils.lerp(0.16, 1.4, this.warpFactor) - pitchInput * 0.14;
    this.treePitchTilt = THREE.MathUtils.lerp(this.treePitchTilt, targetTilt, Math.min(1, dt * 4.8));

    // 3) Thrust + Cryogenic slowdown + Gravity & Supersonic Wind integration
    if (this.slingshotBoostTimer > 0) {
      this.slingshotBoostTimer = Math.max(0, this.slingshotBoostTimer - dt);
    }

    const effectiveCryoPenalty = wantWarp ? cryoSlow * 0.32 : cryoSlow * 0.65;
    const thrustMult = Math.max(0.32, 1.0 - effectiveCryoPenalty);

    let targetSpeed = this.cruiseSpeed * this.cruiseThrottleMult * thrustMult;
    let targetThrottle = Math.min(0.85, 0.45 * this.cruiseThrottleMult);
    if (wantBrake || this.cruiseThrottleMult <= 0.08) {
      targetSpeed = 1.8;
      targetThrottle = 0.08;
    } else if (wantWarp) {
      const blendedWarp = THREE.MathUtils.lerp(this.warpSpeed, this.hyperCruiseSpeed, this.hyperCruiseFactor);
      targetSpeed = blendedWarp * thrustMult;
      targetThrottle = 1.0;
    }
    if (this.slingshotBoostTimer > 0) {
      targetSpeed += this.slingshotBonusSpeed * Math.min(1, this.slingshotBoostTimer);
      targetThrottle = Math.max(targetThrottle, 0.94);
    }

    this.throttle = THREE.MathUtils.lerp(this.throttle, targetThrottle, Math.min(1, dt * 4.5));

    const desiredVel = this.forwardDir.clone().multiplyScalar(targetSpeed);
    const engineAuthority = wantWarp ? 3.4 : wantBrake ? 4.0 : 2.3;
    this.velocity.lerp(desiredVel, Math.min(1, dt * engineAuthority));

    if (externalForce && externalForce.lengthSq() > 0.0001) {
      this.velocity.addScaledVector(externalForce, dt);
    }

    const prevPos = this.position.clone();
    this.position.addScaledVector(this.velocity, dt);
    const stepDistance = this.position.distanceTo(prevPos);

    // 4) True 3D Quaternion Spring Chase Camera (follows ship local UP so 360° loops never flip!)
    if (camera) {
      const followDist = THREE.MathUtils.lerp(22.0, 27.5, this.warpFactor);
      const followHeight = THREE.MathUtils.lerp(4.8, 3.0, this.warpFactor);
      const lateralLag = -this.visualBank * 3.8;

      const desiredCamPos = this.position
        .clone()
        .addScaledVector(this.forwardDir, -followDist)
        .addScaledVector(this.upDir, followHeight)
        .addScaledVector(this.rightDir, lateralLag);

      const camFollowRate = wantWarp ? 7.2 : 5.8;
      this.camPos.lerp(desiredCamPos, Math.min(1, dt * camFollowRate));

      const desiredLookAt = this.position
        .clone()
        .addScaledVector(this.forwardDir, THREE.MathUtils.lerp(22, 44, this.warpFactor))
        .addScaledVector(this.upDir, THREE.MathUtils.lerp(1.1, 0.2, this.warpFactor));
      this.camLookAt.lerp(desiredLookAt, Math.min(1, dt * 8.6));

      // Smoothly align camera UP with ship local UP for silky omnidirectional loops
      this.camUp.lerp(this.upDir, Math.min(1, dt * 6.5)).normalize();

      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.8);
      const totalShake = Math.max(this.shakeIntensity, hazardShake * 0.78);

      camera.position.copy(this.camPos);
      if (totalShake > 0.005) {
        camera.position.addScaledVector(this.rightDir, (Math.random() - 0.5) * totalShake);
        camera.position.addScaledVector(this.upDir, (Math.random() - 0.5) * totalShake);
      }

      camera.up.copy(this.camUp);
      camera.lookAt(this.camLookAt);

      const targetFov =
        46 +
        this.warpFactor * 24 +
        this.hyperCruiseFactor * 11 +
        (this.slingshotBoostTimer > 0 ? 5 : 0) +
        hazardShake * 4;
      if (Math.abs(this.currentFov - targetFov) > 0.04) {
        this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, dt * 4.4));
        camera.fov = this.currentFov;
        camera.updateProjectionMatrix();
      }
    }

    return {
      speed: this.velocity.length(),
      stepDistance,
      warpFactor: this.warpFactor,
      hyperCruiseFactor: this.hyperCruiseFactor,
      throttle: this.throttle,
      isWarping: this.warpFactor > 0.35,
      isHyperCruise: this.hyperCruiseFactor > 0.25,
      isBraking: wantBrake || this.cruiseThrottleMult <= 0.08,
      isSlingshot: this.slingshotBoostTimer > 0,
      mouseActive,
      mouseSteerX: this.mouseSteerX,
      mouseSteerY: this.mouseSteerY,
    };
  }
}
