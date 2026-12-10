# KAFRIADA CORE profile rooms

This is a web UI built into the existing Next.js app. It uses local example data and does not replace or alter registration, account, API, or backend profile flows.

## Run it

From the repository root:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000/profiles`. Choose a sport, open a room, use **Back to profiles** or Escape to return, and use **Walk to next room** to move through the current filtered set.

## Where things live

- `fixtures.ts` is the single source for the example profiles and their room content.
- `profileTheme.ts` holds profile colors, sport accents, radii, spring values, and animation durations.
- `SportScene.tsx` draws the five sport scenes as inline SVG and supplies a fallback scene.
- `ProfileHub.tsx` owns the sport filter and spring-driven profile ring.
- `ProfileRoom.tsx` owns the room, doors, tilt, parallax, stats, and walk-through.
- `src/styles/profiles.css` contains the profile-only layout, glass, responsive, and reduced-motion rules.

## Add a sport

Add the sport and its accent to `profileTheme.ts`, add its filter label to `PROFILE_SPORTS`, and add at least one fixture in `fixtures.ts`. Add an SVG scene branch in `SportScene.tsx`; otherwise the neutral fallback is used. The routes accept only the fixed sport filters, so changing the list does not require a backend change.

## Scope and prototype notes

The existing repository is a Next.js web app, so this build uses the web option in `Next.Md`. Profile examples remain in a local fixture file. The green/red carpet event styles and real profile photos were not included because they are outside the profile-room behaviors and no licensed image source was supplied. The linked prototype was not accessible in this environment, so its exact visual details could not be compared. The target-device 60 fps measurement also remains to be collected on a mid-range Android device.
