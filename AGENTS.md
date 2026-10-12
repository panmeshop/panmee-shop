# Project rules

- Use TanStack Router `Link` with `reloadDocument` for dashboard section navigation, including sidebar entries and internal quick links, so each click opens a fresh document and reloads section data.
- Keep the section loading overlay shared at the root, observe browser fetch response-body completion only during initial dashboard loading, and reserve 100% for settled successful requests so payment and data logic remain unchanged.