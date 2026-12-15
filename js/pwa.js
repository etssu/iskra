// Register the service worker on HTTPS or localhost.
if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("./sw.js").catch(error => {
        console.warn("Offline cache could not be installed:", error);
    });
}
