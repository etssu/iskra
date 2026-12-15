// Use orientation for tilt and acceleration for shaking.
let sensorsActive = false;
let neutralPosition = null;
let tilted = false;
let previousAcceleration = null;
let lastShake = 0;
let firstImpulse = 0;

function setupSensors() {
    const touchDevice = navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches;
    document.querySelector("#sensor-controls").hidden = !touchDevice;
    document.querySelector("#sensor-button").addEventListener("click", enableSensors);
}

async function enableSensors() {
    const status = document.querySelector("#sensor-status");
    if (!window.isSecureContext) {
        status.textContent = "Pohybové ovládanie potrebuje zabezpečenú stránku HTTPS. Tlačidlá fungujú aj bez senzorov.";
        return;
    }
    if (!window.DeviceOrientationEvent && !window.DeviceMotionEvent) {
        status.textContent = "Toto zariadenie neposkytuje pohybové senzory. Použi tlačidlá pod herným poľom.";
        return;
    }
    try {
        // iOS permission requests must start from a button click.
        const requests = [];
        if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
            requests.push(DeviceOrientationEvent.requestPermission());
        }
        if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
            requests.push(DeviceMotionEvent.requestPermission());
        }
        const permissions = await Promise.all(requests);
        if (permissions.some(permission => permission !== "granted")) throw new Error("Permission denied");
        if (!sensorsActive) {
            window.addEventListener("deviceorientation", handleOrientation);
            window.addEventListener("devicemotion", handleMotion);
        }
        sensorsActive = true;
        neutralPosition = null;
        previousAcceleration = null;
        tilted = false;
        document.querySelector("#sensor-button").textContent = "Nastaviť aktuálnu polohu";
        status.textContent = "Podrž telefón v pohodlnej polohe. Čakám na údaje senzorov…";
    } catch {
        status.textContent = "Senzory neboli povolené. Môžeš ďalej používať tlačidlá pod herným poľom.";
    }
}

// Ignore sensors while the game is hidden or interaction is blocked.
function sensorGameVisible() {
    return currentTask && !document.hidden
        && !document.querySelector("#game").hidden
        && !gameDialog.open && !pointerAction;
}

function handleOrientation(event) {
    if (!sensorsActive || !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
    // Use the first orientation reading as the neutral position.
    if (!neutralPosition) {
        neutralPosition = { beta: event.beta, gamma: event.gamma };
        document.querySelector("#sensor-status").textContent = "Nakloň pre riešenie. Zatras pre obnovenie úlohy.";
        return;
    }
    if (!sensorGameVisible()) return;
    const betaDifference = Math.abs(event.beta - neutralPosition.beta);
    const gammaDifference = Math.abs(event.gamma - neutralPosition.gamma);
    const difference = Math.max(Math.min(betaDifference, 360 - betaDifference), gammaDifference);
    // Separate thresholds prevent flickering; the delay ignores shaking.
    if (difference > 35 && !tilted && Date.now() - lastShake > 1500) {
        tilted = true;
        showSolution("sensor");
    } else if (difference < 15) {
        tilted = false;
        if (showingSolution && solutionSource === "sensor") hideSolution();
    }
}

function handleMotion(event) {
    const acceleration = event.accelerationIncludingGravity;
    if (!sensorsActive || !acceleration || ![acceleration.x, acceleration.y, acceleration.z].every(Number.isFinite)) return;
    const now = Date.now();
    if (previousAcceleration && sensorGameVisible()) {
        // Compare consecutive acceleration readings to detect sudden movement.
        const change = Math.hypot(acceleration.x - previousAcceleration.x,
            acceleration.y - previousAcceleration.y, acceleration.z - previousAcceleration.z);
        // Require two impulses and a pause between resets.
        if (change > 15 && now - lastShake > 1800) {
            if (firstImpulse && now - firstImpulse < 650) {
                lastShake = now;
                firstImpulse = 0;
                resetTask();
            } else firstImpulse = now;
        }
    }
    previousAcceleration = { x: acceleration.x, y: acceleration.y, z: acceleration.z };
}
