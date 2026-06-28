Replace the hero image on the login/register page with the uploaded WhatsApp PAN Card Finder banner.

Steps:
1. Upload the uploaded image (WhatsApp_Image_2026-06-28_at_3.25.59_PM.jpeg) to Lovable CDN using `lovable-assets create`, creating `src/assets/login-hero.asset.json`.
2. In `src/routes/index.tsx`:
   - Replace the import `import heroImage from "@/assets/find-pan-hero.asset.json";` with the new asset import.
   - Keep the exact same `<img>` position, sizing, classes, and animation (`animate-in fade-in zoom-in-95 duration-700`, `max-h-[420px]`, `object-contain`, `rounded-2xl`, `drop-shadow-2xl`).
3. No other changes to the login/register page, forms, animations, colors, or layout.

Acceptance: the new image displays in the left panel hero area exactly where the old image was, with identical styling and animation.