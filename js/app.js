
// Load tasks, restore progress, then handle player actions.
const mobileLayout = window.matchMedia("(max-width: 600px)");
const difficultyNames = {
    easy: "Ľahká",
    medium: "Stredná",
    hard: "Ťažká"
};

const feedback = document.querySelector("#feedback");
const gameDialog = document.querySelector("#dialog");
const checkButton = document.querySelector("#check-button");

let catalogue = null;
let currentTask = null;
let currentPuzzle = null;
let currentMatches = [];
let showingSolution = false;
let solutionSource = "button";

// Render category buttons.
function renderCategories() {
    const container = document.querySelector("#categories");
    container.replaceChildren();

    for (const category of catalogue.categories) {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = category.name;
        button.dataset.category = category.id;

        button.setAttribute(
            "aria-pressed",
            String(category.id === progress.category)
        );

        button.addEventListener("click", () => selectCategory(category.id));

        container.append(button);
    }
}

// Render navigation buttons for all tasks.
function renderTaskNavigation() {
    const container = document.querySelector("#task-navigation");
    const saved = currentProgress();
    const complete = isCategoryComplete(saved);

    container.replaceChildren();

    saved.order.forEach((id, index) => {
        const state = saved.tasks[id];

        const button = document.createElement("button");

        button.type = "button";
        button.className = `task-nav-button status-${state.status}`;
        button.textContent = index + 1;
        button.disabled = state.status === "solved" && !complete;

        const statusNames = {
            solved: "Vyriešená",
            skipped: "Preskočená",
            todo: "Nevyriešená"
        };

        button.setAttribute(
            "aria-label",
            `Úloha ${index + 1}: ${statusNames[state.status]}`
        );

        if (index === saved.index) {
            button.setAttribute("aria-current", "step");
        }

        button.addEventListener("click", () => selectTask(index));

        container.append(button);
    });
}

// Switch to another task.
function selectTask(index) {
    const saved = currentProgress();

    if (index < 0 || index >= saved.order.length) return;
    const targetTask = saved.tasks[saved.order[index]];
    if (targetTask.status === "solved" && !isCategoryComplete(saved)) return;
    if (index === saved.index) return;
    if (gameDialog.open) return;

    stopRecording();
    saveProgress();

    saved.index = index;
    loadCurrentTask();
}

// Switch category.
function selectCategory(id) {
    if (id !== progress.category) {
        stopRecording();
        saveProgress();
        progress.category = id;
    }

    document.querySelectorAll("#categories button").forEach(button => {
        button.setAttribute(
            "aria-pressed",
            String(button.dataset.category === id)
        );
    });

    loadCurrentTask();
}

// Load the selected task.
function loadCurrentTask() {
    const saved = currentProgress();
    let index = Math.min(saved.index, saved.order.length - 1);

    // Resume an unfinished task if the player left just after solving one.
    if (saved.tasks[saved.order[index]]?.status === "solved" && !isCategoryComplete(saved)) {
        index = saved.order.findIndex(id => saved.tasks[id].status !== "solved");
    }

    saved.index = index;

    currentTask = catalogue.tasks.find(
        task => task.id === saved.order[index]
    );

    if (!currentTask) return;

    currentPuzzle = preparePuzzle(currentTask, mobileLayout.matches);
    currentMatches = restoreTaskProgress(saved);

    showingSolution = false;
    selectedMatch = -1;
    pointerAction = null;
    feedback.textContent = "";

    renderTask(index);
    saveProgress();

    if (isCategoryComplete(saved) && location.hash === "#game") {
        showCompletion();
    }
}

// Render current task information.
function renderTask(index) {
    const saved = currentProgress();

    document.querySelector("#task-counter").textContent =
        `Úloha ${index + 1} / ${saved.order.length}`;

    const difficulty = document.querySelector("#difficulty");

    difficulty.textContent = difficultyNames[currentTask.difficulty];
    difficulty.className = currentTask.difficulty;

    document.querySelector("#task-title").textContent = currentTask.title;
    document.querySelector("#task-description").textContent =
        currentTask.description;

    canvas.setAttribute(
        "aria-label",
        `${currentTask.title}. ${currentTask.description} ${
            currentTask.type === "shape" ? "" : currentTask.start
        }`
    );

    renderTaskNavigation();
    updateGameButtons();
    resizeBoard();
}

// Update available game actions.
function updateGameButtons() {
    if (!currentTask) return;

    const saved = currentProgress();
    const complete = isCategoryComplete(saved);
    const solved = taskProgress().status === "solved";

    if (complete) {
        checkButton.textContent = "Kategória dokončená";
    } else if (solved) {
        checkButton.textContent = "Úloha vyriešená";
    } else {
        checkButton.textContent = "Skontrolovať";
    }

    checkButton.disabled = showingSolution || solved || complete;

    document.querySelector("#solution-notice").hidden = !showingSolution;

    document.querySelector("#board-help").style.visibility =
        showingSolution ? "hidden" : "visible";

    document.querySelector("#solution-button").setAttribute(
        "aria-pressed",
        String(showingSolution)
    );

    document.querySelector("#reset-button").disabled = solved || complete;
    document.querySelector("#hint-button").disabled = solved || complete;
    document.querySelector("#solution-button").disabled = solved || complete;
    document.querySelector("#skip-button").disabled = solved || complete;
}

// Show the solution without changing player matches.
function showSolution(source = "button") {
    if (
        !currentTask ||
        taskProgress().status === "solved" ||
        isCategoryComplete() ||
        gameDialog.open
    ) return;

    cancelDrag();

    showingSolution = true;
    solutionSource = source;
    selectedMatch = -1;
    pointerAction = null;

    feedback.textContent = "";

    updateGameButtons();
    drawBoard();
}

// Hide the solution.
function hideSolution() {
    showingSolution = false;
    updateGameButtons();
    drawBoard();
}

// Reset current task.
function resetTask() {
    if (
        !currentTask ||
        taskProgress().status === "solved" ||
        isCategoryComplete()
    ) return;

    showingSolution = false;
    taskProgress().status = "todo";

    currentMatches = copyMatches(currentPuzzle.start);
    selectedMatch = -1;
    pointerAction = null;

    feedback.textContent = "Úloha je obnovená.";

    updateGameButtons();
    saveProgress();
    renderTaskNavigation();
    drawBoard();
}

// Find the next unfinished task.
function nextTask() {
    if (!currentTask) return;

    stopRecording();
    saveProgress();

    const saved = currentProgress();
    const currentIndex = saved.index;

    let nextIndex = -1;

    // Search forward first.
    for (let i = currentIndex + 1; i < saved.order.length; i++) {
        if (saved.tasks[saved.order[i]].status !== "solved") {
            nextIndex = i;
            break;
        }
    }

    // If necessary, search from the beginning.
    if (nextIndex === -1) {
        for (let i = 0; i < currentIndex; i++) {
            if (saved.tasks[saved.order[i]].status !== "solved") {
                nextIndex = i;
                break;
            }
        }
    }

    if (nextIndex === -1) {
        if (isCategoryComplete(saved)) {
            showCompletion();
        } else {
            feedback.textContent =
                "Všetky ostatné úlohy sú vyriešené. Vráť sa k preskočeným úlohám.";
        }

        return;
    }

    saved.index = nextIndex;
    loadCurrentTask();
}

// Skip current task without solving it.
function skipTask() {
    if (
        !currentTask ||
        taskProgress().status === "solved" ||
        isCategoryComplete()
    ) return;

    taskProgress().status = "skipped";

    stopRecording();
    saveProgress();

    nextTask();
}

// Check the player's solution.
function checkSolution() {
    if (!currentTask) return;

    const saved = currentProgress();

    if (isCategoryComplete(saved)) {
        return showCompletion();
    }

    if (taskProgress().status === "solved") return;

    if (!isSolved(currentMatches, currentPuzzle, currentTask.moves)) {
        feedback.textContent =
            "Ešte to nie je správne. Skontroluj rozloženie aj počet presunutých zápaliek a skús to znova.";

        return;
    }

    taskProgress().status = "solved";

    selectedMatch = -1;

    updateGameButtons();
    renderTaskNavigation();
    drawBoard();
    saveProgress();

    if (isCategoryComplete(saved)) {
        showCompletion();
    } else {
        openDialog(
            "Správne!",
            "Úloha je vyriešená.",
            "check",
            [
                {
                    label: "Ďalšia úloha",
                    run: nextTask
                }
            ]
        );
    }
}

// Show category completion dialog.
function showCompletion() {
    const category = catalogue.categories.find(
        item => item.id === progress.category
    );

    openDialog(
        "Výborne!",
        `Dokončil si všetky úlohy (${currentProgress().order.length}) v kategórii ${category.name}.`,
        "check",
        [
            {
                label: "Vybrať kategóriu",
                run: () => {
                    const other = document.querySelector(
                        `#categories button:not([data-category="${progress.category}"])`
                    );

                    if (other) other.focus();

                    feedback.textContent =
                        "Vyber si kategóriu v hornom menu.";
                }
            },
            {
                label: "Hrať znova",
                run: () => {
                    const saved = currentProgress();

                    saved.order = shuffled(saved.order);
                    saved.index = 0;

                    saved.tasks = Object.fromEntries(
                        saved.order.map(id => [
                            id,
                            {
                                status: "todo",
                                matches: [],
                                compact: false,
                                layoutVersion: 2
                            }
                        ])
                    );

                    loadCurrentTask();
                }
            }
        ]
    );
}

// Reuse one dialog with different text, icons and actions.
function openDialog(title, text, icon, actions) {
    document.querySelector("#recording-preview").pause();
    document.querySelector("#recording-preview").hidden = true;

    document.querySelector("#dialog-title").textContent = title;
    document.querySelector("#dialog-text").textContent = text;

    document.querySelector("#dialog-symbol").setAttribute(
        "href",
        `img/icons.svg#${icon}`
    );

    const container = document.querySelector("#dialog-actions");
    container.replaceChildren();

    actions.forEach((action, index) => {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = action.label;
        button.className =
            index === 0 ? "primary-button" : "outline-button";

        button.addEventListener("click", () => {
            gameDialog.close();

            if (action.run) action.run();
        });

        container.append(button);
    });

    if (!gameDialog.open) gameDialog.showModal();
}

// Switch between home, game and instructions.
function renderPage() {
    const page = location.hash.slice(1) || "home";

    const home = document.querySelector("#home");
    const game = document.querySelector("#game");
    const instructions = document.querySelector("#instructions");
    const recordButton = document.querySelector("#record-button");
    const helpLink = document.querySelector("#help-link");

    home.hidden = page !== "home";
    game.hidden = page !== "game";
    instructions.hidden = page !== "instructions";

    const isHelp = page === "instructions";

    recordButton.hidden = page !== "game";

    // Stop recording and save when leaving the game.
    if (page !== "game") {
        stopRecording();
        saveProgress();
    }

    helpLink.textContent = isHelp ? "Späť do hry" : "Návod";
    helpLink.href = isHelp ? "#game" : "#instructions";
    helpLink.hidden = page === "home";

    if (page === "game" && currentPuzzle) {
        drawBoard();

        if (isCategoryComplete() && !gameDialog.open) {
            showCompletion();
        }
    }
}

// Load game data and initialize the application.
async function startGame() {
    renderPage();

    const status = document.querySelector("#load-status");

    try {
        const response = await fetch("data/tasks.json");

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        catalogue = await response.json();

        loadProgress();
        renderCategories();
        loadCurrentTask();

        document.querySelector("#total-tasks").textContent =
            catalogue.tasks.length;

        document.querySelector("#game-content").hidden = false;
        status.hidden = true;

        setupRecording();
        setupSensors();

        updateProgressBars();
    } catch (error) {
        console.error("Game initialization failed:", error);

        status.textContent = location.protocol === "file:"
            ? "Otvor hru cez Live Server alebo HTTP(S) server, nie priamo ako súbor."
            : "Hlavolamy sa nepodarilo načítať. Skontroluj pripojenie a skús to znova.";

        document.querySelector("#retry-button").hidden = false;
    }
}

// Event listeners.
// Open the selected category from the home page.
document.querySelector(".category-cards").addEventListener("click", event => {
    const card = event.target.closest(".category-card");

    if (!card || !catalogue) return;

    selectCategory(card.dataset.category);
});

checkButton.addEventListener("click", checkSolution);

document.querySelector("#skip-button").addEventListener(
    "click",
    skipTask
);

document.querySelector("#hint-button").addEventListener("click", () => {
    if (!currentTask) return;

    openDialog(
        "Nápoveda",
        currentTask.hint,
        "bulb",
        [{ label: "Pokračovať" }]
    );
});

document.querySelector("#reset-button").addEventListener(
    "click",
    resetTask
);

document.querySelector("#solution-button").addEventListener(
    "click",
    () => showingSolution ? hideSolution() : showSolution()
);

document.querySelector("#return-button").addEventListener(
    "click",
    hideSolution
);

document.querySelector("#dialog-close").addEventListener(
    "click",
    () => gameDialog.close()
);

gameDialog.addEventListener("close", () => {
    document.querySelector("#recording-preview").pause();
});

document.querySelector("#retry-button").addEventListener(
    "click",
    () => location.reload()
);

window.addEventListener("hashchange", renderPage);
window.addEventListener("pagehide", saveProgress);

// Adjust match positions when the screen layout changes.
mobileLayout.addEventListener("change", () => {
    if (!currentTask) return;

    stopRecording();
    saveProgress();
    loadCurrentTask();
});

// Save progress when the player switches apps.
document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveProgress();
});

document.addEventListener("DOMContentLoaded", startGame);
