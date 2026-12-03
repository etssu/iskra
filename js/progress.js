
// Each category stores its task order, selected index and individual task states.
const storageKey = "iskra-progress-v1";
let progress = { category: "numbers", categories: {} };

function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function currentProgress() {
    return progress.categories[progress.category];
}

// Get the saved state of an individual task.
function taskProgress(taskId = currentTask.id) {
    return currentProgress().tasks[taskId];
}

function isCategoryComplete(saved = currentProgress()) {
    return saved.order.every(id => saved.tasks[id]?.status === "solved");
}

function countSolved(saved = currentProgress()) {
    return saved.order.filter(id => saved.tasks[id]?.status === "solved").length;
}

// Convert progress saved by the previous version.
function migrateProgress(saved) {
    const tasks = {};

    saved.order.forEach((id, index) => {
        let status = "todo";

        if (index < saved.index) {
            status = "solved";
        } else if (index === saved.index && saved.solved) {
            status = "solved";
        }

        tasks[id] = {
            status,
            matches: [],
            compact: false,
            layoutVersion: 2
        };
    });

    // Restore the currently active task's saved positions.
    if (saved.taskId && tasks[saved.taskId]) {
        tasks[saved.taskId].matches = saved.matches || [];
        tasks[saved.taskId].compact = Boolean(saved.compact);
        tasks[saved.taskId].layoutVersion = saved.layoutVersion || 1;
    }

    return {
        order: saved.order,
        index: Math.min(saved.index, saved.order.length - 1),
        tasks
    };
}

function loadProgress() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey));

        if (saved && saved.categories && typeof saved.categories === "object") {
            progress = saved;
        }
    } catch {
        showStorageNotice();
    }

    if (!catalogue.categories.some(category => category.id === progress.category)) {
        progress.category = catalogue.categories[0].id;
    }

    for (const category of catalogue.categories) {
        const ids = catalogue.tasks
            .filter(task => task.category === category.id)
            .map(task => task.id);

        const saved = progress.categories[category.id];

        const valid = saved
            && Array.isArray(saved.order)
            && new Set(saved.order).size === saved.order.length
            && saved.order.every(id => ids.includes(id))
            && Number.isInteger(saved.index)
            && saved.index >= 0
            && saved.index <= saved.order.length;

        if (!valid) {
            progress.categories[category.id] = {
                order: shuffled(ids),
                index: 0,
                tasks: Object.fromEntries(ids.map(id => [id, {
                    status: "todo",
                    matches: [],
                    compact: false,
                    layoutVersion: 2
                }]))
            };

            continue;
        }

        // Migrate old progress format.
        if (!saved.tasks || typeof saved.tasks !== "object") {
            progress.categories[category.id] = migrateProgress(saved);
        }

        const categoryProgress = progress.categories[category.id];

        // Append new tasks without repeating existing ones.
        const newIds = shuffled(ids.filter(id => !categoryProgress.order.includes(id)));

        for (const id of newIds) {
            categoryProgress.order.push(id);
            categoryProgress.tasks[id] = {
                status: "todo",
                matches: [],
                compact: false,
                layoutVersion: 2
            };
        }

        // Ensure every task has valid state data.
        for (const id of categoryProgress.order) {
            const state = categoryProgress.tasks[id];

            if (!state || typeof state !== "object") {
                categoryProgress.tasks[id] = {
                    status: "todo",
                    matches: [],
                    compact: false,
                    layoutVersion: 2
                };
                continue;
            }

            if (!["todo", "skipped", "solved"].includes(state.status)) {
                state.status = "todo";
            }

            if (!Array.isArray(state.matches)) state.matches = [];
            state.compact = Boolean(state.compact);
            state.layoutVersion = state.layoutVersion || 2;
        }

        // Keep the selected index within the available tasks.
        if (categoryProgress.order.length) {
            categoryProgress.index = Math.min(
                categoryProgress.index,
                categoryProgress.order.length - 1
            );
        } else {
            categoryProgress.index = 0;
        }
    }
}

function showStorageNotice() {
    const notice = document.querySelector("#storage-notice");
    notice.hidden = false;
    notice.textContent = "Uložený postup sa nepodarilo načítať alebo zapísať. Ak máš ukladanie zablokované, postup sa po zatvorení stránky nezachová.";
}

function saveProgress() {
    if (!currentTask) return;

    cancelDrag();

    const state = taskProgress();

    state.matches = copyMatches(currentMatches);
    state.compact = currentPuzzle.compact;
    state.layoutVersion = 2;

    try {
        localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch {
        showStorageNotice();
    }

    updateProgressBars();
}

// Check saved coordinates before drawing.
function validSavedMatches(matches, puzzle) {
    return Array.isArray(matches)
        && matches.length === puzzle.start.length
        && matches.every(match =>
            match
            && Number.isFinite(match.x)
            && Number.isFinite(match.y)
            && Number.isFinite(match.angle)
            && match.x >= 0
            && match.x <= puzzle.width
            && match.y >= 0
            && match.y <= puzzle.height
        );
}

function restoreTaskProgress(saved) {
    const state = taskProgress();

    let matches;

    const legacyNumbers = currentTask.type === "numbers"
        && state.compact
        && state.layoutVersion !== 2;

    const savedPuzzle = preparePuzzle(
        currentTask,
        Boolean(state.compact),
        legacyNumbers
    );

    if (validSavedMatches(state.matches, savedPuzzle)) {
        matches = currentTask.type === "roman" && state.layoutVersion !== 2
            ? enlargeSavedRoman(state.matches, currentTask)
            : copyMatches(state.matches);

        if (legacyNumbers || savedPuzzle.compact !== currentPuzzle.compact) {
            matches = moveMatchesToLayout(matches, savedPuzzle, currentPuzzle);
        }

        // Never trust a saved solved status without checking the answer.
        if (state.status === "solved"
            && !isSolved(matches, currentPuzzle, currentTask.moves)) {
            state.status = "todo";
        }
    } else {
        matches = copyMatches(currentPuzzle.start);

        if (state.status === "solved") {
            state.status = "todo";
        }
    }

    return matches;
}

function updateProgressBars() {
    const saved = currentProgress();

    const completed = countSolved(saved);
    const total = saved.order.length;

    const percentage = total ? completed / total * 100 : 0;

    document.querySelector("#category-progress").style.width = `${percentage}%`;
    document.querySelector("#category-progress-text").textContent = `${completed} / ${total}`;

    let allCompleted = 0;
    let allTasks = 0;

    const container = document.querySelector("#category-progress-list");
    container.replaceChildren();

    for (const category of catalogue.categories) {
        const categoryProgress = progress.categories[category.id];

        const done = countSolved(categoryProgress);
        const count = categoryProgress.order.length;

        allCompleted += done;
        allTasks += count;

        const item = document.createElement("div");
        item.className = "category-progress-item";

        const info = document.createElement("div");
        info.className = "progress-info";

        const name = document.createElement("span");
        name.textContent = category.name;

        const countText = document.createElement("span");
        countText.textContent = `${done} / ${count}`;

        info.append(name, countText);

        const track = document.createElement("div");
        track.className = "progress-track";

        const fill = document.createElement("div");
        fill.className = "progress-fill";
        fill.style.width = `${count ? done / count * 100 : 0}%`;

        track.append(fill);
        item.append(info, track);
        container.append(item);
    }

    document.querySelector("#overall-progress").style.width =
        `${allTasks ? allCompleted / allTasks * 100 : 0}%`;

    document.querySelector("#overall-progress-text").textContent =
        `${allCompleted} / ${allTasks}`;

    document.querySelector("#game-overall-progress").style.width =
        `${allTasks ? allCompleted / allTasks * 100 : 0}%`;

    document.querySelector("#game-overall-progress-text").textContent =
        `${allCompleted} / ${allTasks}`;
}


