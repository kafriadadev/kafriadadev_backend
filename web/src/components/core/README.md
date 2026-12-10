# KAFRIADA CORE

CORE is implemented as the web option selected in `Next.Md`. The UI follows the five-tab layout and role workspaces from the CORE functional specification, with additional screen details from `build.md`. Current Community, Marketplace, transfer, match, training, and role previews use sample data; local actions are not persisted.

## Run

From the repository root, start the existing Next.js app with `npm.cmd run dev`, then visit `http://localhost:3000/core/home`. After changing `next.config.ts`, restart the dev server once so Next loads the new root and import settings.

## Build sequence

1. Shared visual tokens, motion values, fixture data, and `GlassCard` are in `coreTheme.ts`, `coreMotion.ts`, `coreFixtures.ts`, and `GlassCard.tsx`.
2. `CoreWorkspace.tsx` provides the shared top bar, role switch, tabs, and role specific screens. `/core/end-card` is the closing/splash card.
3. Athlete Home, My Club, Profile, Community, and Marketplace are available in the tabs.
4. Profile rooms and sport scenes remain at `/profiles` and `/profiles/[id]`, implemented in `src/components/profiles`.
5. Club modules include profile and QR flip, squad formation, transfer review preview, settings, management, and league screens. Role workspaces from the V04 specification remain available.
6. Community and Marketplace interactions are local preview actions.
7. Reduced-motion support is applied; glass blur is removed on touch-size screens for a lighter render path.
8. This README records API boundaries and remaining integration gaps.

## Data and API boundary

Screen components receive a `CoreDataSource` through the screen route. `CORE_PREVIEW_DATA` is the current source. `coreData.ts` owns the view model contract, API response mappers, and `withCoreApiRecords` composition function. UI components do not import fixture arrays directly.

The established server-only API client in `src/lib/api.ts` already covers registration, account/session, athlete identity/details, athlete club membership, club records, invitations, verification, payment, coordinator, and admin workflows. Existing `/me`, `/clubs`, `/details`, `/verify`, and administrative routes continue using those APIs and their current authorization rules. Profile and club actions in CORE link back to those established screens where applicable.

`src/lib/api.ts` currently has no feed, community post, marketplace listing, competition/match, team formation, training attendance, or transfer endpoint. Those CORE areas stay visibly in preview mode until the backend developer provides the endpoint paths, request/response types, role requirements, and action rules. Do not add speculative calls or write operations. The athlete cannot finalize transfers; club decisions remain one stage before athlete consent and governing-organization approval.

## V04 feature coverage

The frontend implements the web presentation and interaction layer for the V04 shell, five tabs, profile rooms, athlete and club workspaces, role-specific workspaces, community, marketplace, club modules, settings, and end card. Fixture-based UI interactions demonstrate filtering, composing with local image preview, saving, attendance, invitations, formation selection, QR flips, unread notification dismissal, transfer detail/confirmation, and workflow review. Dashboard counters animate unless reduced motion is requested. These demonstrations are not live records unless an existing API route is explicitly used.

The CORE profile provides shortcuts into the established account, athlete details, verification, and profile-room routes. CORE sign-out uses the existing `signOutAction`, so it keeps the current server-side sign-out behavior. Club administrators, club alert preferences, security toggles inside the preview, sample posts/listings, match data, attendance, and transfers still require the backend contracts listed above before they can save or change live records.

The V04 target of 60 fps on a mid-range Android device has not been measured. The selected implementation is responsive web as allowed by `Next.Md`; a device frame-time report requires profiling the deployed build on the target Android hardware.

## Performance and verification notes

`next.config.ts` pins Next's project root to the repository and enables the icon package import optimization. The `dev` script uses Next.js 15's stable Turbopack mode for lazy route bundling. Existing API requests are deliberately uncached and have a 10-second deadline for private or changing records. A page that waits for an unavailable backend may take close to that deadline before the existing unavailable state appears.

No device-level Android frame-time measurement is claimed. The 60 fps target requires profiling on a mid-range Android device. The Next dev server should not be used as the production speed benchmark; run a production build/start only when the active dev process is stopped, since both modes use `.next`.

## Where things live

- `coreTheme.ts`: shared color, radius, blur, spacing, and surface tokens.
- `coreMotion.ts`: shared motion timing and spring presets.
- `coreFixtures.ts`: preview roles, modules, athletes, clubs, matches, posts, and listings.
- `coreData.ts`: screen data contract and API-to-view-model mappings.
- `CoreWorkspace.tsx`: shell and role screen rendering.
- `GlassCard.tsx`: shared glass surface.
- `src/styles/core.css`: responsive, reduced-motion aware CORE presentation.
- `src/app/core`: CORE routes.

To connect a new backend feature, add its typed request to the existing server-only API client using the backend's confirmed contract, map the response in `coreData.ts`, then provide that mapped data from the route. Keep authorization decisions on the API and reuse its existing session cookie and error handling.
