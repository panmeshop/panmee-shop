# Project rules

- Use TanStack Router `Link` with `reloadDocument` for dashboard section navigation, including sidebar entries and internal quick links, so each click opens a fresh document and reloads section data.
- Keep one section loading provider at the root; register actual page loading booleans with useSectionLoading and replace data placeholders, without intercepting global fetch or showing timed/simulated progress. Background polling and payment confirmation logic remain independent.