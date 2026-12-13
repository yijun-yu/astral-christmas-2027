import * as THREE from 'three';

/**
 * Intuitive Sci-Fi Starship Flight Controller (Scheme B Keyboard + Option A Attitude Morph)
 *
 * Controls:
 *  - W / ArrowUp    : Pitch Up (climb)
 *  - S / ArrowDown  : Pitch Down (dive)
 *  - A / ArrowLeft  : Yaw Left (bank left)
 *  - D / ArrowRight : Yaw Right (bank right)
 *  - Shift          : Warp Overdrive (Christmas Tree tilts forward into spearhead rocket!)
 *  - Space / C      : Hover Brake (slow down smoothly to admire celestial wonders)
 */
export class FlightController {
  constructor() {
    this.spawnPos = new THREE.Vector3(-8, 14, 82);
    this.spawnYaw = -0.11; // Aimed heroically toward Jupiter's sunlit crescent
    this.spawnPitch = -0.04;

    this.position = this.spawnPos.clone();
    this.velocity = new THREE.Vector3(0, 0, -24);
    this.yaw = this.spawnYaw;
    this.pitch = this.spawnPitch;

    this.yawVel = 0;
    this.pitchVel = 0;
    this.bankAngle = 0; // Visual roll on turns
    this.warpFactor = 0; // 0 = Upright Ark, 1 = Flat Spearhead Warp Rocket
    this.treePitchTilt = 0.14; // Local X tilt of the tree (Option A morph)
    this.throttle = 0.45;
    this.slingshotBoostTimer = 0;

    // Speed parameters (world units/sec)
    this.cruiseSpeed = 28;
    this.warpSpeed = 132;
    this.slingshotBonusSpeed = 58;

    // Camera spring rig state
    this.camPos = new THREE.Vector3(0, 20, 108);
    this.camLookAt = new THREE.Vector3(0, 14, 40);
    this.currentFov = 46;
    this.shakeIntensity = 0;

    // Reusable quaternions / vectors
    this.headingQuat = new THREE.Quaternion();
    this.forwardDir = new THREE.Vector3(0, 0, -1);
    this.rightDir = new THREE.Vector3(1, 0, 0);
    this.upDir = new THREE.Vector3(0, 1, 0);
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');

    // Keyboard input state
    this.keys = {
      up: false,
      down: false,
      left: false,
      right: false,
      warp: false,
      brake: false,
    };

    this.enabled = true;
    this._bindKeyboard();
    this.resetToSpawn();
  }

  _bindKeyboard() {
    const mapKey = (e, pressed) => {
      // Ignore keyboard flight while typing in Director Console inputs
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
  }

  clearInputs() {
    this.keys.up = false;
    this.keys.down = false;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.warp = false;
    this.keys.brake = false;
  }

  resetToSpawn() {
    this.position.copy(this.spawnPos);
    this.yaw = this.spawnYaw;
    this.pitch = this.spawnPitch;
    this.yawVel = 0;
    this.pitchVel = 0;
    this.bankAngle = 0;
    this.warpFactor = 0;
    this.treePitchTilt = 0.14;
    this.throttle = 0.45;
    this.slingshotBoostTimer = 0;
    this.shakeIntensity = 0;

    this._syncBasis();
    this.velocity.copy(this.forwardDir).multiplyScalar(this.cruiseSpeed * 0.85);

    // Place chase camera directly behind spawn so frame 1 is perfectly framed!
    this.camPos
      .copy(this.position)
      .addScaledVector(this.forwardDir, -22.5)
      .addScaledVector(this.upDir, 5.2);
    this.camLookAt.copy(this.position).addScaledVector(this.forwardDir, 28);
    this.currentFov = 46;
  }

  _syncBasis() {
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.headingQuat.setFromEuler(this._euler);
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
    this.slingshotBoostTimer = Math.max(this.slingshotBoostTimer, 2.4);
  }

  /**
   * Advances ship physics, external celestial gravity, Option A tree attitude morph, and spring chase camera.
   */
  update(dt, externalForce = null, rocheDanger = 0, camera = null) {
    // 1) Read steering inputs when flight is active
    let yawInput = 0;
    let pitchInput = 0;
    let wantWarp = false;
    let wantBrake = false;

    if (this.enabled) {
      if (this.keys.left) yawInput += 1;
      if (this.keys.right) yawInput -= 1;
      if (this.keys.up) pitchInput += 1;
      if (this.keys.down) pitchInput -= 1;
      wantWarp = this.keys.warp;
      wantBrake = this.keys.brake;
    }

    // 2) Smooth angular momentum (heavy, majestic starship feel — zero twitchy jitter)
    const turnRate = wantWarp ? 0.92 : 1.32;
    const pitchRate = wantWarp ? 0.85 : 1.18;
    const angDamp = Math.min(1, dt * 5.8);

    this.yawVel = THREE.MathUtils.lerp(this.yawVel, yawInput * turnRate, angDamp);
    this.pitchVel = THREE.MathUtils.lerp(this.pitchVel, pitchInput * pitchRate, angDamp);

    this.yaw += this.yawVel * dt;
    this.pitch = THREE.MathUtils.clamp(this.pitch + this.pitchVel * dt, -1.18, 1.18);

    // Graceful visual bank angle on turns (auto-levels back to horizon when straight)
    const targetBank = yawInput * (wantWarp ? 0.56 : 0.36);
    this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, targetBank, Math.min(1, dt * 5.2));

    this._syncBasis();

    // 3) Option A Attitude Morph:
    //    Cruise: Upright Christmas Tree Ark (gentle forward lean ~0.15 rad)
    //    Warp (Shift): Smoothly tilts forward into spearhead rocket (~1.38 rad = 79° forward!)
    const targetWarp = wantWarp && !wantBrake ? 1.0 : 0.0;
    this.warpFactor = THREE.MathUtils.lerp(this.warpFactor, targetWarp, Math.min(1, dt * 3.8));

    const targetTilt = wantBrake
      ? 0.02
      : THREE.MathUtils.lerp(0.16, 1.38, this.warpFactor) - pitchInput * 0.12;
    this.treePitchTilt = THREE.MathUtils.lerp(this.treePitchTilt, targetTilt, Math.min(1, dt * 4.5));

    // 4) Thrust & Newtonian External Gravity Integration
    if (this.slingshotBoostTimer > 0) {
      this.slingshotBoostTimer = Math.max(0, this.slingshotBoostTimer - dt);
    }

    let targetSpeed = this.cruiseSpeed;
    let targetThrottle = 0.45;
    if (wantBrake) {
      targetSpeed = 2.0;
      targetThrottle = 0.08;
    } else if (wantWarp) {
      targetSpeed = this.warpSpeed;
      targetThrottle = 1.0;
    }
    if (this.slingshotBoostTimer > 0) {
      targetSpeed += this.slingshotBonusSpeed * Math.min(1, this.slingshotBoostTimer);
      targetThrottle = Math.max(targetThrottle, 0.92);
    }

    this.throttle = THREE.MathUtils.lerp(this.throttle, targetThrottle, Math.min(1, dt * 4.5));

    const desiredVel = this.forwardDir.clone().multiplyScalar(targetSpeed);
    // Smooth aerodynamic-like space thruster vectoring toward desired heading velocity
    const engineAuthority = wantWarp ? 3.2 : wantBrake ? 3.8 : 2.1;
    this.velocity.lerp(desiredVel, Math.min(1, dt * engineAuthority));

    // Apply real Newtonian gravity / environmental forces AFTER engine vectoring so gravity authentically bends orbit!
    if (externalForce && externalForce.lengthSq() > 0.0001) {
      this.velocity.addScaledVector(externalForce, dt);
    }

    // Integrate world position
    const prevPos = this.position.clone();
    this.position.addScaledVector(this.velocity, dt);
    const stepDistance = this.position.distanceTo(prevPos);

    // 5) Cinema Spring Chase Camera + Dynamic FOV + Screen Shake
    if (camera) {
      // Pull camera slightly further back & lower during Warp Spearhead so plasma jet & planet fill frame dramatically!
      const followDist = THREE.MathUtils.lerp(22.0, 27.5, this.warpFactor);
      const followHeight = THREE.MathUtils.lerp(4.8, 3.0, this.warpFactor);
      const lateralLag = -this.bankAngle * 3.8;

      const desiredCamPos = this.position
        .clone()
        .addScaledVector(this.forwardDir, -followDist)
        .addScaledVector(this.upDir, followHeight)
        .addScaledVector(this.rightDir, lateralLag);

      const camFollowRate = wantWarp ? 6.8 : 5.4;
      this.camPos.lerp(desiredCamPos, Math.min(1, dt * camFollowRate));

      const desiredLookAt = this.position
        .clone()
        .addScaledVector(this.forwardDir, THREE.MathUtils.lerp(22, 42, this.warpFactor))
        .addScaledVector(this.upDir, THREE.MathUtils.lerp(1.2, 0.2, this.warpFactor));
      this.camLookAt.lerp(desiredLookAt, Math.min(1, dt * 8.0));

      // Continuous subtle structural vibration when inside Roche Limit + decay impact shake
      const rocheShake = rocheDanger * 0.72;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.8);
      const totalShake = Math.max(this.shakeIntensity, rocheShake);

      camera.position.copy(this.camPos);
      if (totalShake > 0.005) {
        camera.position.x += (Math.random() - 0.5) * totalShake;
        camera.position.y += (Math.random() - 0.5) * totalShake;
        camera.position.z += (Math.random() - 0.5) * totalShake * 0.5;
      }

      camera.up.lerp(new THREE.Vector3(0, 1, 0), Math.min(1, dt * 5.0)).normalize();
      camera.lookAt(this.camLookAt);

      // Cinema Warp FOV widening (46° cruise -> 73° warp -> 79° slingshot!)
      const targetFov =
        46 + this.warpFactor * 26 + (this.slingshotBoostTimer > 0 ? 6 : 0) + rocheDanger * 4;
      if (Math.abs(this.currentFov - targetFov) > 0.04) {
        this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, dt * 4.2));
        camera.fov = this.currentFov;
        camera.updateProjectionMatrix();
      }
    }

    return {
      speed: this.velocity.length(),
      stepDistance,
      warpFactor: this.warpFactor,
      throttle: this.throttle,
      isWarping: this.warpFactor > 0.35,
      isBraking: wantBrake,
      isSlingshot: this.slingshotBoostTimer > 0,
    };
  }
}
