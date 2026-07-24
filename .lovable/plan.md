Update the `AUTOUPI_API_KEY` secret value only. No code changes.

Steps:
1. Call `secrets--update_secret` for `AUTOUPI_API_KEY` — opens a secure form for you to paste the new key.
2. No files touched; `src/lib/topup.functions.ts` and the AutoUPI webhook continue to read `process.env.AUTOUPI_API_KEY` as-is.