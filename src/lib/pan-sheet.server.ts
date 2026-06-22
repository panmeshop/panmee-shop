// Server-only helper for PAN backup + cache lookup via Google Sheets.
// Sheet tab: `pan_backup`, columns: A=DateTime(IST), B=Aadhaar, C=PAN, D=Email, E=TxnRef

const GATEWAY = "https://connector-gateway.lovable.dev/google_sheets/v4";
const TAB = "pan_backup";
const RANGE_TAB = `'${TAB}'`;

function headers() {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const sheetsKey = process.env.GOOGLE_SHEETS_API_KEY;
  if (!lovableKey || !sheetsKey) throw new Error("Sheets connector not configured");
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": sheetsKey,
    "Content-Type": "application/json",
  };
}

function getSheetId(): string {
  const raw = (process.env.PAN_BACKUP_SHEET_ID || "").trim();
  if (!raw) throw new Error("PAN_BACKUP_SHEET_ID not set");

  // Accept either the raw spreadsheet ID or a full Google Sheets URL.
  // A full URL contains `/` characters, which breaks the gateway path and returns a 400 HTML page.
  const fromUrl = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/)?.[1];
  const sheetId = fromUrl || raw.split(/[?#]/)[0];
  if (!/^[a-zA-Z0-9-_]+$/.test(sheetId)) throw new Error("PAN_BACKUP_SHEET_ID must be a Google Sheet ID or URL");
  return sheetId;
}

// In-memory cache of Aadhaar -> PAN, refreshed at most every 60s.
let cache: { at: number; map: Map<string, string> } | null = null;
const TTL_MS = 60_000;

async function loadSheet(): Promise<Map<string, string>> {
  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) return cache.map;

  const sheetId = getSheetId();

  const url = `${GATEWAY}/spreadsheets/${sheetId}/values/${RANGE_TAB}!B2:C?majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE`;
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Sheets read failed ${res.status}: ${body.slice(0, 200)}`);
  }
  const json: any = await res.json();
  const rows: any[][] = json.values ?? [];
  const map = new Map<string, string>();
  for (const r of rows) {
    const aadhaar = String(r?.[0] ?? "").replace(/\D/g, "");
    const pan = String(r?.[1] ?? "").trim().toUpperCase();
    if (/^\d{12}$/.test(aadhaar) && pan) map.set(aadhaar, pan);
  }
  cache = { at: now, map };
  console.log(`[pan-sheet] loadSheet: rawRows=${rows.length}, validRows=${map.size}`);
  return map;
}

export async function lookupPanByAadhaar(aadhaar: string): Promise<{ pan: string } | null> {
  try {
    const map = await loadSheet();
    const pan = map.get(aadhaar);
    console.log(`[pan-sheet] lookup ${aadhaar.slice(-4)}: ${pan ? "HIT" : "MISS"} (mapSize=${map.size})`);
    return pan ? { pan } : null;
  } catch (e) {
    console.error("[pan-sheet] lookup error:", (e as Error).message);
    return null; // fail open — fall back to API
  }
}

function istTimestamp(): string {
  // YYYY-MM-DD HH:mm:ss IST
  const d = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} IST`;
}

export async function appendPanRow(args: {
  aadhaar: string;
  pan: string;
  email: string;
  txnRef: string;
}): Promise<void> {
  try {
    const sheetId = getSheetId();

    const url = `${GATEWAY}/spreadsheets/${sheetId}/values/${RANGE_TAB}!A:E:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
    const body = {
      values: [[istTimestamp(), args.aadhaar, args.pan, args.email || "", args.txnRef]],
    };
    const res = await fetch(url, { method: "POST", headers: headers(), body: JSON.stringify(body) });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Sheets append failed ${res.status}: ${text.slice(0, 200)}`);
    }
    console.log(`[pan-sheet] append OK aadhaar=${args.aadhaar.slice(-4)} pan=${args.pan}`);
    // Update in-memory cache so subsequent reads see the new row immediately.
    if (cache) cache.map.set(args.aadhaar, args.pan.toUpperCase());
  } catch (e) {
    console.error("[pan-sheet] append error:", (e as Error).message);
    throw e; // bubble up so caller knows the row didn't land
  }
}
