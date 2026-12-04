// Draw the board and prepare coordinate helpers.
const canvas = document.querySelector("#board");
const context = canvas.getContext("2d");
let selectedMatch = -1;
let pointerAction = null;
let boardTop = 0;
let boardBottom = 0;

function resizeBoard() {
    // Give each puzzle enough room, regardless of match length.
    canvas.style.maxWidth = currentTask.type === "shape" ? "702px" : "860px";
    canvas.style.width = currentTask.type === "numbers" ? (currentPuzzle.compact ? "80%" : "90%") : "100%";
    if (currentTask.type === "shape") canvas.style.width = "90%";
    // Trim empty space, keeping all solutions and saved moves visible.
    const matches = [...currentPuzzle.start, ...currentPuzzle.solutions.flat(), ...currentMatches, ...currentPuzzle.fixed];
    const ends = matches.flatMap(match => {
        const halfHeight = Math.abs(Math.sin(match.angle * Math.PI / 180)) * currentPuzzle.length / 2;
        return [match.y - halfHeight, match.y + halfHeight];
    });
    const padding = currentTask.type === "shape"
        ? (currentPuzzle.compact ? 64 : 32)
        : (currentPuzzle.compact ? 80 : 48);
    boardTop = Math.max(0, Math.floor(Math.min(...ends) - padding));
    boardBottom = Math.min(currentPuzzle.height, Math.ceil(Math.max(...ends) + padding));
    // Double resolution keeps the canvas sharp.
    canvas.width = currentPuzzle.width * 2;
    canvas.height = (boardBottom - boardTop) * 2;
    drawBoard();
}

function drawMatch(match, selected = false) {
    const size = currentPuzzle.length / 120;
    const half = currentPuzzle.length / 2 - 5 * size;
    // Rotate around the match centre.
    context.save();
    context.translate(match.x, match.y);
    context.rotate(match.angle * Math.PI / 180);
    context.lineCap = "round";
    if (selected) {
        context.strokeStyle = "#ba7725";
        context.lineWidth = 17 * size;
        context.beginPath();
        context.moveTo(-half, 0);
        context.lineTo(half, 0);
        context.stroke();
    }
    context.strokeStyle = "#e3bc72";
    context.lineWidth = 9 * size;
    context.beginPath();
    context.moveTo(-half, 0);
    context.lineTo(half, 0);
    context.stroke();
    context.fillStyle = "#d75b3d";
    context.beginPath();
    context.arc(half, 0, 7.5 * size, 0, Math.PI * 2);
    context.fill();
    context.restore();
}

// Convert screen pixels to board units.
function screenScale() {
    return currentPuzzle.width / Math.max(canvas.getBoundingClientRect().width, 1);
}

function rotationHandle(match) {
    const angle = match.angle * Math.PI / 180;
    const distance = currentPuzzle.length / 2 + Math.max(30, 22 * screenScale());
    return { x: match.x + Math.cos(angle) * distance, y: match.y + Math.sin(angle) * distance };
}

function drawBoard() {
    if (!currentPuzzle) return;
    // Reset the drawing scale before each redraw.
    context.setTransform(2, 0, 0, 2, 0, -boardTop * 2);
    context.fillStyle = "white";
    context.fillRect(0, 0, currentPuzzle.width, currentPuzzle.height);
    const visibleMatches = showingSolution ? currentPuzzle.solutions[0] : currentMatches;
    currentPuzzle.fixed.forEach(match => drawMatch(match));
    visibleMatches.forEach((match, index) => drawMatch(match, !showingSolution && index === selectedMatch));
    if (selectedMatch < 0 || showingSolution || !visibleMatches[selectedMatch]) return;
    const match = visibleMatches[selectedMatch];
    const handle = rotationHandle(match);
    const radius = Math.max(13, 11 * screenScale());
    context.strokeStyle = "#b67923";
    context.lineWidth = 1.5;
    context.setLineDash([4, 5]);
    context.beginPath();
    context.moveTo(match.x, match.y);
    context.lineTo(handle.x, handle.y);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = "white";
    context.beginPath();
    context.arc(handle.x, handle.y, radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = "#98641f";
    context.font = `${radius * 1.5}px Arial`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("↻", handle.x, handle.y + 1);
}

// Convert mouse or touch coordinates to board coordinates.
function pointerPosition(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
        x: (event.clientX - bounds.left) * currentPuzzle.width / bounds.width,
        y: boardTop + (event.clientY - bounds.top) * (boardBottom - boardTop) / bounds.height
    };
}

// Measure distance to the whole match, including its ends.
function distanceToMatch(point, match) {
    const angle = match.angle * Math.PI / 180;
    const dx = point.x - match.x;
    const dy = point.y - match.y;
    const along = dx * Math.cos(angle) + dy * Math.sin(angle);
    const across = -dx * Math.sin(angle) + dy * Math.cos(angle);
    return Math.hypot(Math.max(0, Math.abs(along) - currentPuzzle.length / 2), across);
}

// A cancelled gesture is not a completed move.
function cancelDrag(event) {
    if (!pointerAction || (event && event.pointerId !== pointerAction.id)) return;
    Object.assign(currentMatches[selectedMatch], pointerAction.original);
    pointerAction = null;
    drawBoard();
}

window.addEventListener("resize", drawBoard);
