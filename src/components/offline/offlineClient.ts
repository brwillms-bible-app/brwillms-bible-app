/** Messages between Emmaus pages and the offline service worker. */
export async function offlineWorker(): Promise<ServiceWorker | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  if (navigator.serviceWorker.controller) return navigator.serviceWorker.controller;
  return new Promise((resolve) => {
    let done = false;
    const finish = (sw: ServiceWorker | null) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      navigator.serviceWorker.removeEventListener("controllerchange", changed);
      resolve(sw);
    };
    const changed = () => finish(navigator.serviceWorker.controller);
    const timer = window.setTimeout(async () => {
      const reg = await navigator.serviceWorker.getRegistration("/");
      finish(navigator.serviceWorker.controller || reg?.active || null);
    }, 15000);
    navigator.serviceWorker.addEventListener("controllerchange", changed);
    void navigator.serviceWorker.ready.then((reg) => {
      if (reg.active) finish(reg.active);
    });
  });
}

export async function askOffline<T>(message: Record<string, unknown>, timeout = 15000): Promise<T | null> {
  const sw = await offlineWorker();
  if (!sw) return null;
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    const timer = window.setTimeout(() => resolve(null), timeout);
    ch.port1.onmessage = (e) => {
      window.clearTimeout(timer);
      resolve(e.data as T);
    };
    sw.postMessage(message, [ch.port2]);
  });
}
