# Project rules

- Admin passbook reads verify the authenticated admin before using the privileged client, filter both wallet and transactions by the selected user ID, and paginate the full ledger; this prevents cross-user leakage and truncated histories.

- Admin user directory reads use the service-only paginated RPC after the authenticated server function verifies the admin role; this avoids downloading the full auth directory for each search or page.

- Use TanStack Router `Link` with `reloadDocument` for dashboard section navigation, including sidebar entries and internal quick links, so each click opens a fresh document and reloads section data.
- Keep one section loading provider at the root; register actual page loading booleans with useSectionLoading and replace data placeholders, without intercepting global fetch or showing timed/simulated progress. Background polling and payment confirmation logic remain independent.