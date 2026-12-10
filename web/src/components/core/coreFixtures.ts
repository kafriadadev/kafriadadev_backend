export const CORE_ROLES = ["athlete", "club", "coach", "organization", "fan"] as const;
export type CoreRole = (typeof CORE_ROLES)[number];
export type CoreTab = "home" | "club" | "profile" | "community" | "marketplace";

export const ROLE_LABELS: Record<CoreRole, string> = {
  athlete: "Athlete account",
  club: "Club account",
  coach: "Coach account",
  organization: "Sports organization",
  fan: "General user / fan",
};

export const ROLE_PEOPLE: Record<CoreRole, { name: string; initials: string; id: string; location: string; credential: string }> = {
  athlete: { name: "Yarouba Ibrahim", initials: "YI", id: "KAF-2026-001234", location: "Birnin Kudu, Jigawa", credential: "Verified athlete" },
  club: { name: "Birnin Kudu FC", initials: "BK", id: "KGC-2026-0001", location: "Birnin Kudu, Jigawa", credential: "Verified club" },
  coach: { name: "Musa Abdullahi", initials: "MA", id: "KAF-CCH-2026-0412", location: "Birnin Kudu, Jigawa", credential: "Licensed coach" },
  organization: { name: "Jigawa State Football Association", initials: "JS", id: "KAF-ORG-2026-0007", location: "Dutse, Jigawa", credential: "Governing organization" },
  fan: { name: "Aisha Bello", initials: "AB", id: "KAF-FAN-2026-01824", location: "Kano, Nigeria", credential: "Sports supporter" },
};

export type CoreModule = { key: string; label: string; detail: string; metric: string };

export const ROLE_MODULES: Record<CoreRole, CoreModule[]> = {
  athlete: [
    { key: "my-club", label: "My Club", detail: "Affiliation, club notices and verification", metric: "Verified" },
    { key: "team", label: "My Team & Coach", detail: "Your squad, coach and team roster", metric: "Squad 10" },
    { key: "activities", label: "Club Activities", detail: "Training notices and club announcements", metric: "3 updates" },
    { key: "matches", label: "Upcoming Matches", detail: "Fixtures for your assigned team", metric: "Next · Sat 4:00 PM" },
    { key: "roster", label: "Coaches & Teams", detail: "Your team and coaching staff", metric: "2 teams" },
    { key: "transfers", label: "Transfer Requests", detail: "Consent and approval stage tracker", metric: "Window open" },
    { key: "performance", label: "My Performance", detail: "Verified match record and achievements", metric: "24 matches" },
    { key: "settings", label: "Settings", detail: "Account preferences and security", metric: "Secure" },
  ],
  club: [
    { key: "overview", label: "Overview", detail: "Club KPIs, verification and next match", metric: "125 athletes" },
    { key: "club-profile", label: "Club Profile", detail: "Identity, contacts, crest and QR badge", metric: "KGC-2026-0001" },
    { key: "verification", label: "Verification", detail: "Documents, affiliation and renewals", metric: "Approved" },
    { key: "athletes", label: "Athlete Management", detail: "Roster, invitations and status", metric: "125 athletes" },
    { key: "teams", label: "Teams & Squads", detail: "Teams, coaches, formations and fixtures", metric: "4 teams" },
    { key: "officials", label: "Officials & Staff", detail: "Chairman, secretary, coaches and team manager", metric: "8 officials" },
    { key: "invitations", label: "Invitations", detail: "Athlete, coach and admin invitations", metric: "6 pending" },
    { key: "transfers", label: "Transfer Management", detail: "Incoming, outgoing and history", metric: "2 requests" },
    { key: "leagues", label: "League Registration", detail: "Sanctioned leagues and tournaments", metric: "3 competitions" },
    { key: "reports", label: "Reports & Analytics", detail: "Rosters, match logs and performance", metric: "Export centre" },
    { key: "settings", label: "Club Settings", detail: "Account, alerts, security and support", metric: "Preferences" },
  ],
  coach: [
    { key: "my-verification", label: "My Verification", detail: "Coaching ID, licence and qualifications", metric: "Licensed" },
    { key: "my-club", label: "My Club", detail: "Club profile and internal notices", metric: "Birnin Kudu FC" },
    { key: "my-teams", label: "My Teams", detail: "Assigned teams and match-day squads", metric: "2 teams" },
    { key: "assigned-athletes", label: "Assigned Athletes", detail: "Technical and availability records", metric: "46 athletes" },
    { key: "training", label: "Training Management", detail: "Schedules, drills and tactical plans", metric: "4 sessions / wk" },
    { key: "attendance", label: "Digital Attendance", detail: "Session roll-call and attendance trends", metric: "22 / 24 present" },
    { key: "performance", label: "Performance Records", detail: "Restricted technical assessment records", metric: "Private" },
    { key: "invitations", label: "Invitations", detail: "Club and team appointments", metric: "1 pending" },
    { key: "reports", label: "Reports", detail: "Attendance and team development", metric: "Monthly" },
  ],
  organization: [
    { key: "overview", label: "Overview & Audit Queue", detail: "Jurisdiction KPIs and approvals", metric: "27 LGAs" },
    { key: "organization-profile", label: "Organization Profile", detail: "Official identity, scope and contacts", metric: "Verified body" },
    { key: "verification", label: "Verification", detail: "Accreditation and federation status", metric: "Current" },
    { key: "athletes", label: "Athlete Directory", detail: "Search and licence actions", metric: "4,820 athletes" },
    { key: "clubs", label: "Club Directory", detail: "Licences, renewals and club status", metric: "142 clubs" },
    { key: "coaches", label: "Coach Directory", detail: "Qualifications and licence actions", metric: "310 coaches" },
    { key: "registrations", label: "Registration Management", detail: "Athlete, club and coach approval queues", metric: "3 pipelines" },
    { key: "transfers", label: "Transfer Management", detail: "Windows, consent, decisions and audit", metric: "Window open" },
    { key: "leagues", label: "League Registration", detail: "Competitions, fixtures and standings", metric: "14 leagues" },
    { key: "lgas", label: "LGA Management", detail: "Coordinators, grassroots and due process", metric: "27 LGAs" },
    { key: "staff", label: "Staff & Permissions", detail: "Secretariat and role-based access", metric: "RBAC" },
    { key: "announcements", label: "Official Announcements", detail: "Verified notices for the ecosystem", metric: "Marketplace" },
    { key: "reports", label: "Reports & Analytics", detail: "Registration, licensing and competition", metric: "Reports" },
  ],
  fan: [
    { key: "following", label: "Following Overview", detail: "Your sports and followed accounts", metric: "6 clubs" },
    { key: "sports", label: "Favourite Sports", detail: "Choose sports for a relevant feed", metric: "4 sports" },
    { key: "followed-clubs", label: "Followed Clubs", detail: "Club news, fixtures and live scores", metric: "6 clubs" },
    { key: "athlete-tracker", label: "Athlete & Coach Tracker", detail: "Follow public updates and milestones", metric: "18 people" },
    { key: "leagues", label: "Tournaments & Leagues", detail: "Follow fixtures and standings", metric: "4 leagues" },
    { key: "alerts", label: "Alert Settings", detail: "Match and announcement alerts", metric: "On" },
  ],
};

export const CORE_HOME_FEATURES = [
  { title: "Find athletes", text: "Search verified players by sport, position and location.", href: "/core/home#athletes", tag: "Directory" },
  { title: "Explore clubs", text: "Browse verified clubs, squads and public profiles.", href: "/core/home#clubs", tag: "Directory" },
  { title: "Tournaments", text: "Discover grassroots cups and sanctioned leagues.", href: "/core/club/leagues", tag: "Competitions" },
  { title: "KAFRIADA EDU", text: "Coaching, officiating and athlete development.", href: "/core/club/training", tag: "Learn" },
  { title: "Scout portal", text: "Explore verified player profiles and public form.", href: "/core/home#trending", tag: "Discover" },
  { title: "More sports services", text: "News, events, opportunities and support.", href: "/core/home#more", tag: "More" },
];

export const CORE_ATHLETES = [
  { name: "Yarouba Ibrahim", role: "Midfielder", location: "Birnin Kudu, Jigawa", sport: "Football", stats: "24 matches · 12 goals · 8 assists", verified: true, followers: 2450, engagement: 32 },
  { name: "Amina Yusuf", role: "Forward", location: "Kano, Nigeria", sport: "Football", stats: "47 appearances · 18 goals", verified: true, followers: 1800, engagement: 25 },
  { name: "Zainab Musa", role: "Point guard", location: "Abuja, Nigeria", sport: "Basketball", stats: "31 games · 14.6 points", verified: true, followers: 3200, engagement: 21 },
  { name: "Bola Adeyemi", role: "400 m", location: "Lagos, Nigeria", sport: "Athletics", stats: "Personal best · 51.8 s", verified: false, followers: 975, engagement: 14 },
];

export const CORE_CLUBS = [
  { name: "Birnin Kudu FC", location: "Birnin Kudu, Jigawa", sport: "Football", members: "125 athletes", verified: true },
  { name: "Dutse United FC", location: "Dutse, Jigawa", sport: "Football", members: "82 athletes", verified: true },
  { name: "Kaduna Spikers", location: "Kaduna", sport: "Volleyball", members: "14 athletes", verified: true },
];

export const CORE_MATCHES = [
  { home: "Birnin Kudu FC", away: "Dutse United", date: "Sat, Dec 6", time: "4:00 PM", venue: "Birnin Kudu Stadium", score: null },
  { home: "Kano Falcons", away: "Hadejia Stars", date: "Sun, Dec 7", time: "3:30 PM", venue: "Sani Abacha Ground", score: null },
  { home: "Kaduna Spikers", away: "Abuja Flyers", date: "Live now", time: "Set 2", venue: "Ahmadu Bello Arena", score: "18 – 14" },
];

export const CORE_POSTS = [
  { id: "p1", author: "Birnin Kudu FC", initials: "BK", type: "Club", text: "Pre-season camp begins on Monday. All squad members should confirm their attendance with the coaching staff.", time: "24 min ago", likes: 48, comments: 12, verified: true },
  { id: "p2", author: "Yarouba Ibrahim", initials: "YI", type: "Athlete", text: "Proud of the work we put in this week. Ready for match day.", time: "2 hr ago", likes: 31, comments: 6, verified: true },
  { id: "p3", author: "Jigawa State Football Association", initials: "JS", type: "Organization", text: "The Jigawa State Premier League transfer window is open. Review the eligibility notice before submitting an application.", time: "Yesterday", likes: 106, comments: 24, verified: true },
  { id: "p4", author: "Jigawa State Sports Council", initials: "JC", type: "State", text: "Grassroots registration clinics will visit three LGAs this month. See the event schedule and bring your club documents.", time: "Yesterday", likes: 29, comments: 8, verified: true },
  { id: "p5", author: "Coaches of Jigawa", initials: "CJ", type: "Group", text: "Share your best warm-up routines for hot-weather training sessions.", time: "2 days ago", likes: 17, comments: 14, verified: false },
];

export const CORE_LISTINGS = [
  { id: "m1", title: "Match footballs · size 5", category: "Products", price: "₦28,000", seller: "Kano Sports Supply", location: "Kano", verified: true, icon: "05" },
  { id: "m2", title: "Performance photography", category: "Services", price: "From ₦45,000", seller: "Touchline Media", location: "Jigawa", verified: true, icon: "IMG" },
  { id: "m3", title: "Licensed midfielder · transfer notice", category: "Transfers", price: "Official listing", seller: "Jigawa State FA", location: "Jigawa", verified: true, icon: "FA" },
  { id: "m4", title: "Football boots · size 42", category: "Products", price: "₦36,500", seller: "Grassroots Gear", location: "Abuja", verified: false, icon: "42" },
];

export const CORE_MORE_LINKS = ["Sports news", "Organizations", "Coaches directory", "Leagues", "States & LGAs", "Opportunities", "Sports events", "Help & support"];

