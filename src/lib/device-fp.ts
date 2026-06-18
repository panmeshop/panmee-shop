// Lightweight device fingerprint (client-only). Returns a stable-ish SHA-256
// hex hash derived from UA + screen + timezone + language + canvas + WebGL.
// Not a hard identifier — just one signal among many for referral anti-abuse.

async function sha256Hex(text: string): Promise<string> {
  try {
    const buf = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    // Fallback: simple non-cryptographic hash
    let h = 0;
    for (let i = 0; i < text.length; i++) {
      h = (h << 5) - h + text.charCodeAt(i);
      h |= 0;
    }
    return "fb" + Math.abs(h).toString(16);
  }
}

function safeCanvas(): string {
  try {
    const c = document.createElement("canvas");
    c.width = 220; c.height = 40;
    const ctx = c.getContext("2d");
    if (!ctx) return "";
    ctx.textBaseline = "top";
    ctx.font = "14px 'Arial'";
    ctx.fillStyle = "#f60";
    ctx.fillRect(0, 0, 220, 40);
    ctx.fillStyle = "#069";
    ctx.fillText("panme.shop|fp|2026", 2, 2);
    ctx.fillStyle = "rgba(102,204,0,0.7)";
    ctx.fillText("panme.shop|fp|2026", 4, 17);
    return c.toDataURL();
  } catch { return ""; }
}

function safeWebGL(): string {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl") || c.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return "";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return `${vendor}|${renderer}`;
  } catch { return ""; }
}

export async function computeDeviceFingerprint(): Promise<string> {
  if (typeof window === "undefined") return "";
  const nav = window.navigator;
  const scr = window.screen;
  const parts = [
    nav.userAgent || "",
    nav.language || "",
    (nav.languages || []).join(","),
    String(nav.hardwareConcurrency || ""),
    String((nav as any).deviceMemory || ""),
    `${scr.width}x${scr.height}x${scr.colorDepth}`,
    String(new Date().getTimezoneOffset()),
    Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    safeCanvas(),
    safeWebGL(),
  ];
  return await sha256Hex(parts.join("||"));
}
