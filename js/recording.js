const recordButton = document.querySelector("#record-button");
let recorder = null;
let recordingStream = null;
let recordingTimer = null;
let recordingUrl = null;
let recordingBusy = false;

function setupRecording() {
    recordButton.disabled = false;

    recordButton.addEventListener("click", () => {
        if (recordingBusy) return;

        if (recorder && recorder.state === "recording") {
            stopRecording();
        } else {
            startRecording();
        }
    });
}

function updateRecordButton(active) {
    const label = active ? "Zastaviť nahrávanie" : "Nahrať riešenie";

    recordButton.setAttribute("aria-label", label);
    recordButton.title = label;
    recordButton.classList.toggle("recording", active);
    recordButton.querySelector("use").setAttribute(
        "href",
        `img/icons.svg#${active ? "stop" : "camera"}`
    );
}

// Stop the stream and redraw timer.
function releaseRecording() {
    clearInterval(recordingTimer);

    if (recordingStream) {
        recordingStream.getTracks().forEach(track => track.stop());
    }

    recordingStream = null;
    recordingTimer = null;
    recorder = null;
    recordingBusy = false;
    updateRecordButton(false);
}

function recordingError() {
    releaseRecording();

    openDialog(
        "Záznam nie je dostupný",
        "Tento prehliadač nedokázal nahrať herné pole. Skús aktuálny Chrome alebo Firefox.",
        "info",
        [{ label: "Späť k hre" }]
    );
}

// Create a temporary URL for playback and download.
function showRecording(chunks, type, taskId) {
    const video = new Blob(chunks, { type });

    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl = URL.createObjectURL(video);

    openDialog(
        "Tvoj záznam",
        "Pozri si svoj postup alebo si video stiahni.",
        "camera",
        [{ label: "Späť k hre" }]
    );

    const preview = document.querySelector("#recording-preview");
    preview.src = recordingUrl;
    preview.hidden = false;

    const download = document.createElement("a");
    download.textContent = "Stiahnuť video";
    download.className = "primary-button";
    download.href = recordingUrl;
    download.download = `iskra-${taskId}.${type.includes("mp4") ? "mp4" : "webm"}`;

    document.querySelector("#dialog-actions button").className = "outline-button";
    document.querySelector("#dialog-actions").prepend(download);
}

function startRecording() {
    if (!currentTask || document.querySelector("#game").hidden || gameDialog.open) return;
    if (!canvas.captureStream || !window.MediaRecorder) return recordingError();

    try {
        const chunks = [];
        const taskId = currentTask.id;
        const formats = [
            "video/webm;codecs=vp9",
            "video/webm;codecs=vp8",
            "video/webm",
            "video/mp4"
        ];

        // Choose a supported video format.
        const mimeType = formats.find(type => MediaRecorder.isTypeSupported(type));

        // Record only the game canvas.
        recordingStream = canvas.captureStream(25);
        recorder = new MediaRecorder(
            recordingStream,
            mimeType ? { mimeType } : {}
        );

        const activeRecorder = recorder;
        let failed = false;

        recorder.addEventListener("dataavailable", event => {
            if (event.data.size > 0) chunks.push(event.data);
        });

        recorder.addEventListener("error", () => {
            failed = true;
            recordingError();
        });

        // Video data is complete when stop fires.
        recorder.addEventListener("stop", () => {
            const type = activeRecorder.mimeType || chunks[0]?.type || "video/webm";

            releaseRecording();

            if (failed) return;
            if (!chunks.length) return recordingError();

            showRecording(chunks, type, taskId);
        });

        recorder.start(250);
        updateRecordButton(true);

        // Include pauses in the recorded video.
        recordingTimer = setInterval(drawBoard, 40);
        drawBoard();
    } catch {
        recordingError();
    }
}

function stopRecording() {
    if (recorder && recorder.state === "recording") {
        recordingBusy = true;
        recorder.stop();
        clearInterval(recordingTimer);
        updateRecordButton(false);
    }
}

window.addEventListener("pagehide", () => {
    stopRecording();
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
});
