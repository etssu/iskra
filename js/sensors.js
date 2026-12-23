// Angle by which the left edge of the displayed game is lower than the right.
function leftTilt(beta, gamma, rotation) {
    const rad = Math.PI / 180;
    const across = -Math.cos(beta * rad) * Math.sin(gamma * rad);
    const along = Math.sin(beta * rad);
    switch (rotation) {
        case 90: return Math.asin(-along) / rad;
        case 180: return Math.asin(-across) / rad;
        case 270: return Math.asin(along) / rad;
        default: return Math.asin(across) / rad;
    }
}

function motionVector(event, gravity) {
    const valid = a => a && [a.x, a.y, a.z].every(Number.isFinite);
    const linear = event.acceleration;
    const vector = valid(linear) ? [linear.x, linear.y, linear.z] : null;

    // Some devices report all zeros for linear acceleration. Also use the
    // raw sensor, ignoring a change of orientation at constant gravity.
    const raw = event.accelerationIncludingGravity;
    if (!valid(raw)) return vector;
    const magnitude = Math.hypot(raw.x, raw.y, raw.z);
    if (!magnitude) return vector;
    if (!gravity.length || Math.abs(magnitude - 9.81) < 1.2) {
        gravity[0] = raw.x;
        gravity[1] = raw.y;
        gravity[2] = raw.z;
        return vector ?? [0, 0, 0];
    }
    if (vector && Math.hypot(...vector) >= 4) return vector;
    return [raw.x - gravity[0], raw.y - gravity[1], raw.z - gravity[2]];
}

async function sensorAllowed(api) {
    if (!api) return false;
    if (!api.requestPermission) return true;
    try {
        return await api.requestPermission() === "granted";
    } catch {
        return false;
    }
}

function setupSensors() {
    if (!navigator.maxTouchPoints && !matchMedia("(pointer: coarse)").matches) return;

    const game = document.querySelector("#game");
    const button = document.querySelector("#sensor-button");
    const status = document.querySelector("#sensor-status");
    document.querySelector("#sensor-controls").hidden = false;

    let task = null;
    let rotation;
    let neutral = null;
    let tilted = false;
    let tiltTimer = null;

    const gravity = [];
    let burst = null;
    let quietTimer = null;
    let secondShakeFrom = null;
    let pairTimer = null;
    let cooldown = 0;
    let motionReady = false;
    let instructions = status.textContent;

    function cancelTilt() {
        if (tiltTimer !== null) clearTimeout(tiltTimer);
        tiltTimer = null;
    }

    function releaseTilt() {
        tilted = false;
        if (showingSolution && solutionSource === "sensor") hideSolution();
    }

    function forgetFirstShake() {
        clearTimeout(pairTimer);
        secondShakeFrom = null;
    }

    function clearGestures() {
        cancelTilt();
        releaseTilt();
        gravity.length = 0;
        clearTimeout(quietTimer);
        quietTimer = null;
        burst = null;
        if (secondShakeFrom !== null) forgetFirstShake();
    }

    function playing() {
        const blocked = game.hidden || document.hidden || gameDialog.open || pointerAction;
        const activeTask = blocked ? null : currentTask;
        if (task !== activeTask) {
            clearGestures();
            task = activeTask;
        }
        return Boolean(task);
    }

    function onOrientation({ beta, gamma }) {
        if (!playing() || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
        const angle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
        const nextRotation = (angle + 360) % 360;
        if (rotation !== nextRotation) {
            calibrate();
            rotation = nextRotation;
        }

        const left = leftTilt(beta, gamma, rotation);
        if (neutral === null) neutral = left;
        const change = left - neutral;

        // A brief hold filters out bumps. Rearm only after returning to centre.
        if (change < 20) {
            cancelTilt();
            if (change < 9 && tilted) releaseTilt();
            return;
        }
        if (tilted || tiltTimer !== null || burst || performance.now() < cooldown) return;

        const target = currentTask;
        tiltTimer = setTimeout(() => {
            tiltTimer = null;
            if (!playing() || target !== currentTask) return;
            tilted = true;
            if (!showingSolution) showSolution("sensor");
        }, 140);
    }

    function finishShake(end) {
        if (!playing() || !burst) return;
        const { start, turns } = burst;
        burst = null;
        quietTimer = null;

        // Two quick shakes without a pause give four alternating strokes.
        const duration = end - start;
        const twoCycles = turns >= 3 && turns <= 5 && duration >= 230 && duration <= 700;
        if (!twoCycles && duration > 480) {
            forgetFirstShake();
            return;
        }
        if (!twoCycles && secondShakeFrom !== null && start < secondShakeFrom) return;
        if (twoCycles || secondShakeFrom !== null) {
            forgetFirstShake();
            cooldown = performance.now() + 1000;
            resetTask();
            return;
        }

        // If only one direction was sampled, allow time for its return stroke.
        secondShakeFrom = turns ? start + 160 : Math.max(start + 240, end + 110);
        pairTimer = setTimeout(forgetFirstShake, 1100);
    }

    function onMotion(event) {
        if (!playing()) return;
        const vector = motionVector(event, gravity);
        if (!vector) return;
        const strength = Math.hypot(...vector);
        if (!motionReady && (strength || gravity.length)) {
            motionReady = true;
            status.textContent = instructions;
        }

        const now = performance.now();
        if (now < cooldown || taskProgress().status === "solved") return;
        if (!burst) {
            // Sparse samples can miss the peak of the acceleration (m/s²).
            const threshold = event.interval >= 65 ? 5 : 6;
            if (strength < threshold) return;
            cancelTilt();
            const axes = vector.map(Math.abs);
            const axis = axes.indexOf(Math.max(...axes));
            burst = { start: now, axis, sign: Math.sign(vector[axis]), turns: 0, lastTurn: now };
        } else if (vector[burst.axis] * burst.sign < -4 && now - burst.lastTurn >= 45) {
            burst.sign *= -1;
            burst.turns++;
            burst.lastTurn = now;
        }

        // After two fast cycles wait longer to rule out continuous movement.
        if (strength > 4) {
            if (quietTimer !== null) clearTimeout(quietTimer);
            quietTimer = null;
        } else if (quietTimer === null) {
            const quietTime = burst.turns >= 3 ? 210 : 55;
            quietTimer = setTimeout(() => finishShake(now), quietTime);
        }
    }

    function calibrate() {
        clearGestures();
        neutral = null;
    }

    async function enable() {
        if (!window.isSecureContext) {
            status.textContent = "Na ovládanie pohybom otvor hru cez HTTPS.";
            return;
        }

        // Both iOS permission prompts must originate from the same tap.
        button.disabled = true;
        const [tilt, shake] = await Promise.all([
            sensorAllowed(window.DeviceOrientationEvent),
            sensorAllowed(window.DeviceMotionEvent)
        ]);
        button.disabled = false;
        if (!tilt && !shake) {
            status.textContent = "Senzory nie sú dostupné alebo povolené. Použi tlačidlá pod herným poľom.";
            return;
        }

        if (tilt) window.addEventListener("deviceorientation", onOrientation);
        if (shake) window.addEventListener("devicemotion", onMotion);
        window.addEventListener("hashchange", clearGestures);
        document.addEventListener("visibilitychange", clearGestures);
        button.removeEventListener("click", enable);
        if (tilt) {
            button.addEventListener("click", calibrate);
            button.textContent = "Nastaviť aktuálnu polohu";
        } else {
            button.hidden = true;
            status.textContent = "Na obnovenie úlohy dvakrát krátko zatras telefónom. Náklon nie je dostupný.";
        }
        if (!shake) status.textContent = "Nakloň telefón doľava pre riešenie. Zatrasenie nie je dostupné.";
        instructions = tilt && shake
            ? "Nakloň telefón doľava pre riešenie. Na obnovenie úlohy dvakrát krátko zatras telefónom."
            : status.textContent;
        if (shake) {
            status.textContent = "Čakám na údaje z akcelerometra…";
            setTimeout(() => {
                if (!motionReady) status.textContent = "Akcelerometer neposiela údaje. Na obnovenie úlohy použi tlačidlo so šípkou.";
            }, 2500);
        }
    }

    button.addEventListener("click", enable);
}