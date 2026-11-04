declare global {
  interface Window {
    AutoUpi?: { open(options: { url: string; onSuccess: () => void; onFailure: () => void }): void };
  }
}

let scriptReady: Promise<void> | undefined;
export function loadAutoUpi2Checkout() {
  if (window.AutoUpi) return Promise.resolve();
  if (scriptReady) return scriptReady;
  scriptReady = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://autoupi.in/checkout.js";
    script.async = true;
    script.onload = () => window.AutoUpi ? resolve() : reject(new Error("Payment checkout unavailable"));
    script.onerror = () => { script.remove(); scriptReady = undefined; reject(new Error("Payment checkout unavailable")); };
    document.head.appendChild(script);
  });
  return scriptReady;
}

export async function openAutoUpi2Checkout(url: string, confirm: () => void) {
  await loadAutoUpi2Checkout();
  if (!window.AutoUpi) throw new Error("Payment checkout unavailable");
  window.AutoUpi.open({ url, onSuccess: confirm, onFailure: confirm });
}