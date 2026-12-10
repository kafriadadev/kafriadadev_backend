"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { signOutAction } from "@/app/me/actions";
import {
  IconActivity, IconArrowRight, IconBell,
  IconCheck, IconChevronRight, IconHeart, IconHome2, IconMapPin, IconMessageCircle, IconPlus,
  IconQrcode, IconSearch, IconShieldCheck, IconShoppingBag, IconShare, IconShirtSport,
  IconSettings, IconTrophy, IconUserCircle, IconUsersGroup,
} from "@tabler/icons-react";
import {
  type CoreModule, type CoreRole, type CoreTab,
} from "./coreFixtures";
import type { CoreDataSource } from "./coreData";
import { CORE_THEME_STYLE } from "./coreTheme";
import { CORE_MOTION, CORE_MOTION_STYLE } from "./coreMotion";
import { GlassCard } from "./GlassCard";

const TABS: { key: CoreTab; label: string; href: string; icon: typeof IconHome2 }[] = [
  { key: "home", label: "Home", href: "/core/home", icon: IconHome2 },
  { key: "club", label: "Club", href: "/core/club", icon: IconShirtSport },
  { key: "profile", label: "Profile", href: "/core/profile", icon: IconUserCircle },
  { key: "community", label: "Community", href: "/core/community", icon: IconUsersGroup },
  { key: "marketplace", label: "Market", href: "/core/marketplace", icon: IconShoppingBag },
];

type Props = { tab: CoreTab; role: CoreRole; module?: string; data: CoreDataSource };

export function CoreWorkspace({ tab, role, module, data }: Props) {
  const router = useRouter();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // A signed-in account has no notification inbox yet: show none rather than samples.
  const [notificationsRead, setNotificationsRead] = useState(Boolean(data.live));
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const person = data.rolePeople[role];
  const query = `?role=${role}`;
  const selectedModule = module ? data.roleModules[role].find((item) => item.key === module) : undefined;

  function changeRole(next: CoreRole) {
    router.push(`/core/club?role=${next}`);
  }

  useEffect(() => {
    const updateHeader = () => setHeaderScrolled(window.scrollY > 12);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  return (
    <div className="core-app" style={{ ...CORE_THEME_STYLE, ...CORE_MOTION_STYLE }}>
      <div className="core-app__backdrop" aria-hidden="true" />
      <div className="core-frame">
        <header className={`core-header${headerScrolled ? " is-scrolled" : ""}`}>
          {tab === "community" || tab === "marketplace"
            ? <p className="core-header__title">{tab === "community" ? "Community" : "Marketplace"}</p>
            : <Link href={`/core/home${query}`} className="core-brand">
              <span className="core-brand__mark" aria-hidden="true">K</span>
              <span><strong>KAFRIADA</strong><small>CORE</small></span>
            </Link>}
          <div className="core-header__right">
            <form className="core-role-control" action="/core/club" method="get">
              <span className="core-avatar" aria-hidden="true">{person.initials}</span>
              {data.roles.length > 1 ? <>
                <label className="sr-only" htmlFor="core-role">Active account role</label>
                <select id="core-role" name="role" defaultValue={role} onChange={(event) => changeRole(event.target.value as CoreRole)}>
                  {data.roles.map((item) => <option key={item} value={item}>{data.roleLabels[item]}</option>)}
                </select>
                <noscript><button type="submit" className="core-role-go">Switch</button></noscript>
              </> : <span className="core-role-label">{data.roleLabels[role]}</span>}
            </form>
            <Link className="core-icon-button core-context-action" href={tab === "community" ? `/core/community${query}#community-search` : tab === "marketplace" ? `/core/marketplace${query}#marketplace-search` : `/core/club${query}`} aria-label={tab === "community" ? "Search community" : tab === "marketplace" ? "Search marketplace" : "Open workspace tools"}>
              {tab === "community" ? <IconSearch size={20} aria-hidden="true" /> : tab === "marketplace" ? <IconShoppingBag size={20} aria-hidden="true" /> : tab === "profile" ? <IconSettings size={20} aria-hidden="true" /> : <IconActivity size={20} aria-hidden="true" />}
            </Link>
            <div className="core-notification-wrap">
              <button className="core-icon-button" type="button" aria-label={notificationsRead ? "Notifications" : "Notifications, 3 unread"} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}>
                <IconBell size={21} aria-hidden="true" />{!notificationsRead ? <span className="core-notification-count">3</span> : null}
              </button>
              {notificationsOpen ? (
                <div className="core-notification-panel" role="dialog" aria-label="Notifications">
                  <div className="core-notification-panel__heading"><strong>Notifications</strong>{!notificationsRead ? <button type="button" onClick={() => setNotificationsRead(true)}>Mark all read</button> : <span>All caught up</span>}</div>
                  {data.live ? <p>No notifications yet.</p> : <>
                    <p>Birnin Kudu FC shared a training update.</p>
                    <p>The next Jigawa Premier League fixture is Saturday.</p>
                    <span>Sample notifications · preview only</span>
                  </>}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className="core-preview-note"><span className="core-preview-note__dot" /> {data.source === "api" ? "Connected workspace" : data.source === "mixed" ? "Workspace preview" : "Preview workspace"} <span>{data.source === "api" ? "Live account data" : data.source === "mixed" ? "Some live records · some sample records" : "Sample data · changes are not saved"}</span></div>

        <div className="core-page-content">
          {module && selectedModule
            ? <ModuleScreen role={role} item={selectedModule} data={data} />
            : tab === "home" ? <HomeScreen role={role} data={data} />
              : tab === "club" ? <ClubScreen role={role} data={data} />
                : tab === "profile" ? <ProfileScreen role={role} data={data} />
                  : tab === "community" ? <CommunityScreen data={data} />
                    : <MarketplaceScreen role={role} data={data} />}
        </div>
      </div>

      <nav className="core-tabs" aria-label="Main navigation">
        {TABS.map(({ key, label, href, icon: Icon }) => (
          <Link key={key} href={`${href}${query}`} aria-current={tab === key ? "page" : undefined} className={`core-tab${tab === key ? " is-active" : ""}`}>
            <span className="core-tab__icon"><Icon size={21} stroke={1.8} aria-hidden="true" />{key === "community" && !notificationsRead ? <i className="core-tab-badge" aria-label="3 unread" /> : null}</span><span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function HomeScreen({ role, data }: { role: CoreRole; data: CoreDataSource }) {
  const person = data.rolePeople[role];
  const [search, setSearch] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [following, setFollowing] = useState<string[]>([]);
  const [sportFilter, setSportFilter] = useState("All sports");
  const [positionFilter, setPositionFilter] = useState("All positions");
  const [locationFilter, setLocationFilter] = useState("All locations");
  const [clubSport, setClubSport] = useState("All sports");
  const [campaignIndex, setCampaignIndex] = useState(0);
  const [leaderboardScope, setLeaderboardScope] = useState("LGA");
  const [trendMetric, setTrendMetric] = useState("Engagement");
  const [inviteMessage, setInviteMessage] = useState("");
  const campaignStart = useRef<number | null>(null);
  const campaigns = [
    { eyebrow: "One account · one athlete identity", title: "Your sport.\nYour story.", detail: "Build your verified identity and connect with the wider sports community.", cta: "Join KAFRIADA", href: "/register" },
    { eyebrow: "KAFRIADA EDU", title: "Keep learning.\nKeep growing.", detail: "Find coaching, officiating and athlete development opportunities.", cta: "Explore learning", href: "/core/club?role=coach" },
    { eyebrow: "Grassroots to the world", title: "The next match\nstarts here.", detail: "Discover clubs, competitions and people shaping African sport.", cta: "Explore community", href: `/core/community?role=${role}` },
  ];
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setCampaignIndex((index) => (index + 1) % campaigns.length), CORE_MOTION.heroAutoAdvance);
    return () => window.clearInterval(timer);
  }, [campaigns.length]);
  const athletes = useMemo(() => data.athletes.filter((item) => {
    const matchesText = `${item.name} ${item.role} ${item.location} ${item.sport}`.toLowerCase().includes(search.toLowerCase());
    const matchesSport = sportFilter === "All sports" || item.sport === sportFilter;
    const matchesPosition = positionFilter === "All positions" || item.role.toLowerCase().includes(positionFilter.toLowerCase());
    const matchesLocation = locationFilter === "All locations" || locationFilter === "Nigeria" || item.location.toLowerCase().includes(locationFilter.toLowerCase());
    return matchesText && matchesSport && matchesPosition && matchesLocation;
  }), [data.athletes, search, sportFilter, positionFilter, locationFilter]);
  const clubs = useMemo(() => data.clubs.filter((item) => clubSport === "All sports" || item.sport === clubSport), [data.clubs, clubSport]);
  const trending = [...data.athletes].sort((a, b) => trendMetric === "Followers" ? b.followers - a.followers : trendMetric === "Verified stats" ? Number(b.verified) - Number(a.verified) : b.engagement - a.engagement).slice(0, 3);
  return (
    <>
      <section className="core-hero">
        <div className="core-hero__copy">
          <p className="core-eyebrow">Sports discovery · {data.roleLabels[role]}</p>
          <h1>One account.<br /><em>Every side of sport.</em></h1>
          <p>Discover athletes, clubs and competitions across your sports community.</p>
          <label className="core-search"><IconSearch size={19} aria-hidden="true" /><span className="sr-only">Search athletes</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search verified athletes" /></label>
        </div>
        <div className="core-hero__campaign" role="region" aria-label="KAFRIADA CORE promotions" onPointerMove={(event) => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const rect = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--campaign-x", `${((event.clientX - rect.left) / rect.width - .5) * 18}px`); event.currentTarget.style.setProperty("--campaign-y", `${((event.clientY - rect.top) / rect.height - .5) * 14}px`); }} onPointerLeave={(event) => { event.currentTarget.style.setProperty("--campaign-x", "0px"); event.currentTarget.style.setProperty("--campaign-y", "0px"); }} onPointerDown={(event) => { campaignStart.current = event.clientX; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerUp={(event) => {
          if (campaignStart.current === null) return;
          const delta = event.clientX - campaignStart.current;
          campaignStart.current = null;
          if (Math.abs(delta) > 45) setCampaignIndex((index) => (index + (delta < 0 ? 1 : campaigns.length - 1)) % campaigns.length);
        }}>
          <span className="core-campaign-tag">{campaigns[campaignIndex].eyebrow}</span>
          <strong>{campaigns[campaignIndex].title.split("\n").map((line) => <span key={line}>{line}</span>)}</strong>
          <p>{campaigns[campaignIndex].detail}</p>
          <span className="core-campaign-mark" aria-hidden="true" data-n="CORE" />
          <span className="core-campaign-player" aria-hidden="true"><svg viewBox="0 0 180 240" focusable="false"><circle cx="103" cy="34" r="22" /><path d="M88 62c-12 4-22 16-25 31l-11 44 25 7 12-34 5 36-31 70h28l27-53 20 53h29l-31-83-2-38 22 31 24-12-27-43c-8-13-20-19-36-18z" /><path d="m70 81-36 19 10 17 38-14m55-19 26 26 13-14-26-35" /> <circle cx="39" cy="193" r="15" /></svg></span>
          <Link href={campaigns[campaignIndex].href} className="core-campaign-cta">{campaigns[campaignIndex].cta}<IconArrowRight size={17} aria-hidden="true" /></Link>
          <div className="core-campaign-controls"><button type="button" aria-label="Previous promotion" onClick={() => setCampaignIndex((index) => (index + campaigns.length - 1) % campaigns.length)}><IconChevronRight className="is-flipped" size={17} /></button>{campaigns.map((item, index) => <button key={item.eyebrow} type="button" aria-label={`Show promotion ${index + 1}`} aria-current={campaignIndex === index} onClick={() => setCampaignIndex(index)} />)}<button type="button" aria-label="Next promotion" onClick={() => setCampaignIndex((index) => (index + 1) % campaigns.length)}><IconChevronRight size={17} /></button></div>
        </div>
      </section>

      <SectionHeading eyebrow="Your sports home" title="Find your next connection" text={`A curated starting point for ${person.name} and the wider sports community.`} />
      <section className="core-quick-grid" aria-label="Sports discovery shortcuts">
        {data.homeFeatures.map((item, index) => <Link href={featureHref(item.title, item.href, role)} className="core-quick-card" key={item.title}>
          <span className="core-quick-card__number" aria-hidden="true" data-n={`0${index + 1}`} /><span className="core-quick-card__tag">{item.tag}</span><strong>{item.title}</strong><p>{item.text}</p><span className="core-card-arrow" aria-hidden="true"><IconArrowRight size={18} /></span>
        </Link>)}
      </section>

      <section className="core-section" id="athletes">
        <div className="core-section__head"><div><p className="core-eyebrow">Verified talent</p><h2>Athletes to know</h2></div><span className="core-inline-search-label">{search ? `${athletes.length} matches` : "Across the network"}</span></div>
        <div className="core-directory-filters"><label><span>Sport</span><select value={sportFilter} onChange={(event) => setSportFilter(event.target.value)}><option>All sports</option><option>Football</option><option>Basketball</option><option>Athletics</option><option>Volleyball</option><option>Tennis</option></select></label><label><span>Position</span><select value={positionFilter} onChange={(event) => setPositionFilter(event.target.value)}><option>All positions</option><option>Forward</option><option>Midfielder</option><option>Point guard</option><option>400 m</option></select></label><label><span>Location</span><select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}><option>All locations</option><option>Jigawa</option><option>Kano</option><option>Abuja</option><option>Lagos</option><option>Nigeria</option></select></label></div>
        <div className="core-person-grid">
          {athletes.map((item) => <article className="core-person-card" key={item.name}>
            <span className="core-person-card__avatar">{item.name.split(" ").map((part) => part[0]).join("")}</span>
            <div className="core-person-card__body"><span className="core-pill core-pill--sport">{item.sport}</span><h3>{item.name}{item.verified ? <IconCheck size={16} className="core-verified" aria-label="Verified" /> : null}</h3><p>{item.role} · {item.location}</p><small>{item.stats}</small></div>
            <button className={`core-follow${following.includes(item.name) ? " is-following" : ""}`} type="button" onClick={() => setFollowing((list) => list.includes(item.name) ? list.filter((name) => name !== item.name) : [...list, item.name])}>{following.includes(item.name) ? "Following" : "Follow"}</button>
          </article>)}
          {!athletes.length ? <p className="core-empty">No athletes match “{search}”. Try another name or sport.</p> : null}
        </div>
      </section>

      <section className="core-section core-split" id="clubs">
        <div className="core-section__head"><div><p className="core-eyebrow">Local to national</p><h2>Clubs in the network</h2></div><Link href={`/core/club?role=${role}`} className="core-text-link">View workspace <IconArrowRight size={16} /></Link></div>
        <div className="core-directory-filters"><label><span>Club sport</span><select value={clubSport} onChange={(event) => setClubSport(event.target.value)}><option>All sports</option><option>Football</option><option>Volleyball</option></select></label><span className="core-inline-search-label">Verified clubs · {clubs.length}</span></div><div className="core-club-grid">{clubs.map((club) => <article className="core-club-card" key={club.name}><span className="core-crest">{club.name.split(" ").map((v) => v[0]).join("").slice(0, 2)}</span><div><h3>{club.name}{club.verified ? <IconCheck size={16} className="core-verified" aria-label="Verified" /> : null}</h3><p><IconMapPin size={15} aria-hidden="true" />{club.location}</p><small>{club.sport} · {club.members}</small></div></article>)}</div>
      </section>

      <section className="core-section core-match-section">
        <div className="core-section__head"><div><p className="core-eyebrow">On the calendar</p><h2>Matches & live scores</h2></div><span className="core-live-label"><i /> Live</span></div>
        <div className="core-match-grid">{data.matches.map((match) => <article className="core-match-card" key={`${match.home}-${match.away}`}><div className="core-match-card__meta"><span>{match.date}</span><span>{match.time}</span></div><div className="core-match-card__teams"><strong>{match.home}</strong><b>{match.score ?? "VS"}</b><strong>{match.away}</strong></div><p><IconMapPin size={15} aria-hidden="true" />{match.venue}</p></article>)}</div>
      </section>

      <section className="core-section" id="trending">
        <div className="core-section__head"><div><p className="core-eyebrow">What is moving</p><h2>Trending players</h2></div><label className="core-inline-select"><span className="sr-only">Rank players by</span><select value={trendMetric} onChange={(event) => setTrendMetric(event.target.value)}><option>Engagement</option><option>Followers</option><option>Verified stats</option></select></label></div>
        <div className="core-trending-row">{trending.map((player, index) => <article className="core-trending-card" key={player.name}><span className="core-trending-card__rank">0{index + 1}</span><strong>{player.name}{player.verified ? <IconCheck size={15} className="core-verified" aria-label="Verified profile" /> : null}</strong><span>{player.sport} · {player.role}</span><b><IconActivity size={16} aria-hidden="true" /> {trendMetric === "Followers" ? `${player.followers.toLocaleString()} followers` : trendMetric === "Verified stats" ? player.stats : `+${player.engagement}% engagement`}</b><small>{trendMetric === "Verified stats" ? "Official verified performance" : "Popularity and engagement are shown separately from verified stats"}</small></article>)}</div>
      </section>

      <section className="core-section core-home-bottom">
        <div><p className="core-eyebrow">Across KAFRIADA CORE</p><h2>Learn, follow, take part.</h2><p>Sports education, tournaments, official updates and opportunities in one place.</p><div className="core-action-row"><Link className="core-button core-button--dark" href={`/core/community?role=${role}`}>Latest updates <IconArrowRight size={18} /></Link><Link className="core-button core-button--light" href={`/core/marketplace?role=${role}`}>Explore marketplace <IconArrowRight size={18} /></Link></div></div>
        <div className="core-score-card"><span><IconTrophy size={18} aria-hidden="true" /> Club leaderboard</span><label className="core-leaderboard-select"><span className="sr-only">Rankings by location</span><select value={leaderboardScope} onChange={(event) => setLeaderboardScope(event.target.value)}><option>LGA</option><option>State</option><option>Country</option></select></label><strong>Birnin Kudu FC</strong><small>{leaderboardScope === "LGA" ? "Birnin Kudu LGA" : leaderboardScope === "State" ? "Jigawa State" : "Nigeria"} · 1st place</small><div className="core-score-card__meter"><i style={{ width: "82%" }} /></div><Link href={`/core/club?role=${role}`}>View standings <IconChevronRight size={16} /></Link></div>
      </section>

      <section className="core-section core-home-stream">
        <Section eyebrow="Latest updates" title="From your community" action={<Link className="core-text-link" href={`/core/community?role=${role}`}>Open community <IconArrowRight size={16} /></Link>}>
          {data.posts.slice(0, 2).map((post) => <div className="core-home-post" key={post.id}><span className="core-mini-avatar">{post.initials}</span><div><strong>{post.author}{post.verified ? <IconCheck size={14} className="core-verified" aria-label="Verified" /> : null}</strong><small>{post.type} · {post.time}</small><p>{post.text}</p></div></div>)}
        </Section>
        <Section eyebrow="Marketplace highlights" title="Around the game" action={<Link className="core-text-link" href={`/core/marketplace?role=${role}`}>Explore <IconArrowRight size={16} /></Link>}>
          {data.listings.slice(0, 2).map((item) => <div className="core-home-listing" key={item.id}><span className="core-listing-mini">{item.category === "Products" ? "GEAR" : item.category === "Services" ? "PRO" : "OFFICIAL"}</span><span><strong>{item.title}</strong><small>{item.seller} · {item.price}</small></span></div>)}
        </Section>
      </section>

      <section className="core-section" id="more">
        <button className="core-more-toggle" type="button" aria-expanded={showMore} onClick={() => setShowMore((open) => !open)}><span><IconPlus size={20} /> More in KAFRIADA CORE</span><span>{showMore ? "Close" : "Explore"}</span></button>
        {showMore ? <div className="core-more-grid">{data.moreLinks.map((item) => <Link href={moreLink(item, role)} key={item}>{item}<IconArrowRight size={16} /></Link>)}</div> : null}
      </section>

      <section className="core-invite-card"><div><p className="core-eyebrow">Grow the game</p><h2>Bring your team into the network.</h2><p>Invite athletes, coaches, clubs and fans to join KAFRIADA CORE.</p></div><button type="button" className="core-button core-button--dark" onClick={async () => {
        const inviteUrl = `${window.location.origin}/register`;
        try {
          if (navigator.share) await navigator.share({ title: "Join KAFRIADA CORE", text: "One account. One athlete identity. One ecosystem.", url: inviteUrl });
          else { await navigator.clipboard.writeText(inviteUrl); setInviteMessage("Invite link copied."); }
        } catch { setInviteMessage("Share KAFRIADA CORE with your teammates."); }
      }}><IconPlus size={17} /> Invite friends</button>{inviteMessage ? <span role="status">{inviteMessage}</span> : null}</section>
    </>
  );
}

function ClubScreen({ role, data }: { role: CoreRole; data: CoreDataSource }) {
  // Module figures are samples: a real account sees "Preview" until each is built.
  const modules = data.live ? data.roleModules[role].map((m) => ({ ...m, metric: "Preview" })) : data.roleModules[role];
  const isFan = role === "fan";
  const heading: Record<CoreRole, { eyebrow: string; title: string; text: string }> = {
    athlete: { eyebrow: "Athlete workspace", title: "My club, my season.", text: "Your club affiliation, team, match schedule and regulated transfer status." },
    club: { eyebrow: "Club management", title: "Your club at a glance.", text: "Manage operations, squad administration and competition readiness." },
    coach: { eyebrow: "Coach workspace", title: "Prepare the next session.", text: "Your teams, training plan, attendance and private performance records." },
    organization: { eyebrow: "Governance portal", title: "The whole jurisdiction.", text: "Review registrations, licences, transfers and competition operations." },
    fan: { eyebrow: "My sports interests", title: "Follow what you love.", text: "Your clubs, athletes, sports and competitions in one read-only space." },
  };
  const summary = heading[role];
  return (
    <>
      <section className="core-page-hero"><div><p className="core-eyebrow">{summary.eyebrow}</p><h1>{summary.title}</h1><p>{summary.text}</p></div><div className="core-page-hero__badge"><span className="core-avatar core-avatar--large">{data.rolePeople[role].initials}</span><span>{data.rolePeople[role].credential}<small>{data.rolePeople[role].id}</small></span></div></section>
      <div className={`core-metric-row${role === "club" ? " core-metric-row--club" : ""}`}>{workspaceMetrics(role, data).map((metric) => <Metric key={metric.label} {...metric} />)}</div>
      {role === "athlete" ? <AthleteWorkspace data={data} /> : role === "club" ? (data.live?.club ? <LiveClubWorkspace club={data.live.club} /> : <ClubWorkspace />) : role === "organization" && data.live?.organization ? <LiveOrganizationWorkspace org={data.live.organization} /> : role === "coach" ? <CoachWorkspace /> : role === "organization" ? <OrganizationWorkspace /> : <FanWorkspace />}
      <section className="core-section"><div className="core-section__head"><div><p className="core-eyebrow">Your workspace</p><h2>{isFan ? "Followed spaces" : "Management modules"}</h2></div><span className="core-inline-search-label">{modules.length} sections</span></div><ModuleGrid role={role} modules={modules} /></section>
    </>
  );
}

function roleHref(href: string, role: CoreRole) {
  const [route, anchor] = href.split("#", 2);
  const [path, search] = route.split("?", 2);
  const query = new URLSearchParams(search);
  if (!query.has("role")) query.set("role", role);
  return `${path}?${query.toString()}${anchor ? `#${anchor}` : ""}`;
}

function featureHref(title: string, fallback: string, role: CoreRole) {
  const destinations: Record<string, Partial<Record<CoreRole, string>>> = {
    Tournaments: {
      athlete: "/core/club/matches",
      club: "/core/club/leagues",
      coach: "/core/club/my-teams",
      organization: "/core/club/leagues",
      fan: "/core/club/leagues",
    },
    "KAFRIADA EDU": {
      athlete: "/core/club/performance",
      club: "/core/club/teams",
      coach: "/core/club/training",
      organization: "/core/club/reports",
      fan: "/core/club/sports",
    },
  };
  return roleHref(destinations[title]?.[role] ?? fallback, role);
}

function moreLink(label: string, role: CoreRole) {
  const routes: Record<string, string> = {
    "Sports news": "/core/community",
    Organizations: "/core/club?role=organization",
    "Coaches directory": "/core/club?role=coach",
    Leagues: "/core/club?role=fan",
    "States & LGAs": "/core/club?role=organization",
    Opportunities: "/core/marketplace",
    "Sports events": "/core/club?role=fan",
    "Help & support": "/privacy",
  };
  return roleHref(routes[label] ?? "/core/home", role);
}

function roleMetrics(role: CoreRole, includeMatchCount = false) {
  const data: Record<CoreRole, { label: string; value: string; note: string }[]> = {
    athlete: [{ label: "Matches", value: "24", note: "This season" }, { label: "Goals", value: "12", note: "Verified record" }, { label: "Assists", value: "8", note: "Verified record" }],
    club: [{ label: "Athletes", value: "125", note: "Across 4 teams" }, { label: "Coaches", value: "8", note: "6 licensed" }, { label: "Teams", value: "4", note: "Active squads" }, ...(includeMatchCount ? [{ label: "Matches", value: "12", note: "This season" }] : [])],
    coach: [{ label: "Teams", value: "2", note: "Assigned" }, { label: "Athletes", value: "46", note: "On roster" }, { label: "Sessions", value: "4 / wk", note: "Training plan" }],
    organization: [{ label: "LGAs", value: "27", note: "Jurisdiction" }, { label: "Athletes", value: "4,820", note: "Registered" }, { label: "Pending", value: "18", note: "Needs review" }],
    fan: [{ label: "Clubs", value: "6", note: "Followed" }, { label: "Athletes", value: "18", note: "Followed" }, { label: "Leagues", value: "4", note: "Followed" }],
  };
  return data[role];
}

const CLUB_STATUS: Record<string, string> = {
  unconfirmed: "Email not confirmed", pending_review: "Awaiting approval", approved: "Approved", suspended: "Suspended",
};

/** Figures from the account's own records; null where the API has none for this role. */
function liveMetrics(role: CoreRole, data: CoreDataSource) {
  const live = data.live;
  if (role === "athlete" && live?.athlete) {
    const { profile, club } = live.athlete;
    return [
      { label: "Verification", value: `Stage ${profile.stage}`, note: data.rolePeople.athlete.credential },
      { label: "Club", value: club ? club.club_name : "None", note: club ? club.lga_name : "Not in a club yet" },
      { label: "Registered", value: String(profile.registered_year), note: profile.lga_name, count: false },
    ];
  }
  if (role === "club" && live?.club) {
    const c = live.club;
    return [
      { label: "Athletes", value: String(c.players), note: `Limit ${c.player_limit} at stage ${c.stage}` },
      { label: "Verified", value: String(c.verified_players), note: "Verified athletes" },
      { label: "Invitations", value: String(c.invites_out), note: "Waiting for an answer" },
      { label: "Status", value: CLUB_STATUS[c.status] ?? c.status, note: c.verified ? "Verified club" : "Not yet verified" },
    ];
  }
  // Signed in, but no figures behind this role yet: show none rather than samples.
  return live ? [] : null;
}

function workspaceMetrics(role: CoreRole, data: CoreDataSource) {
  const live = liveMetrics(role, data);
  if (live) return live;
  if (role === "athlete") return [
    { label: "Club athletes", value: "125", note: "Across four teams" },
    { label: "Club coaches", value: "8", note: "Six licensed" },
    { label: "Club teams", value: "4", note: "Active squads" },
  ];
  return roleMetrics(role, role === "club");
}

function LiveAthleteWorkspace({ athlete }: { athlete: NonNullable<NonNullable<CoreDataSource["live"]>["athlete"]> }) {
  const { club, invitations } = athlete;
  return <div className="core-dashboard-grid">
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow="Affiliation" title={club ? club.club_name : "No club yet"} action={club?.verified_club ? <span className="core-status core-status--good"><IconShieldCheck size={15} /> Verified club</span> : null}>
      {club
        ? <div className="core-affiliation"><span className="core-crest core-crest--large">{club.club_name.slice(0, 2).toUpperCase()}</span><div><p>{club.sport}</p><strong>{club.lga_name}</strong></div><Link href="/clubs" className="core-text-link">My clubs <IconArrowRight size={16} /></Link></div>
        : <p className="core-section-copy">A club adds you by your KAFRIADA NET ID. Share your ID with your club’s administrator.</p>}
    </Section>
    <Section className="core-dashboard-card" eyebrow="Invitations" title={invitations === 1 ? "1 invitation" : `${invitations} invitations`}>
      <p className="core-section-copy">{invitations ? "A club has invited you to join. Accepting moves you to that club." : "No club invitations are waiting."}</p>
      {invitations ? <Link href="/clubs" className="core-text-link">Answer invitations <IconArrowRight size={16} /></Link> : null}
    </Section>
    <Section className="core-dashboard-card" eyebrow="Transfers" title="Not open yet">
      <p className="core-section-copy">Transfer requests open in a later release.</p>
    </Section>
  </div>;
}

const OFFICIAL_ROLE: Record<string, string> = {
  chairman: "Chairman", secretary: "Secretary", team_manager: "Team manager", head_coach: "Head coach",
  assistant_coach: "Assistant coach", technical_director: "Technical director", other: "Other",
};

function LiveClubWorkspace({ club }: { club: NonNullable<NonNullable<CoreDataSource["live"]>["club"]> }) {
  const base = `/clubs/${encodeURIComponent(club.club_id)}`;
  return <div className="core-dashboard-grid">
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow="Club overview" title={club.name} action={club.verified ? <span className="core-status core-status--good"><IconShieldCheck size={15} /> Verified</span> : null}>
      <div className="core-affiliation"><span className="core-crest core-crest--large">{club.name.slice(0, 2).toUpperCase()}</span><div><p>{club.sport} · Stage {club.stage}</p><strong>{club.lga_name}</strong>{club.year_founded ? <small>Founded {club.year_founded}</small> : null}</div><Link href={base} className="core-text-link">Club dashboard <IconArrowRight size={16} /></Link></div>
    </Section>
    <Section className="core-dashboard-card" eyebrow="Squad" title={`${club.players} of ${club.player_limit} players`}>
      {club.roster.length
        ? <ul className="core-activity-list">{club.roster.slice(0, 5).map((p) => <li key={p.roster_id}><span>{p.jersey_no !== null ? <b className="core-jersey">{p.jersey_no}</b> : null}{p.full_name}</span><small>{p.position ?? "Position not set"} · {p.state === "verified" ? "Verified" : p.state === "invited" ? "Invited" : "Registered"}</small></li>)}</ul>
        : <p className="core-section-copy">No players yet. Invite athletes by their KAFRIADA NET ID.</p>}
      <Link href={`${base}/invite`} className="core-text-link">Invite a player <IconArrowRight size={16} /></Link>
    </Section>
    <Section className="core-dashboard-card" eyebrow="Officials" title={club.officials.length === 1 ? "1 official" : `${club.officials.length} officials`}>
      {club.officials.length
        ? <ul className="core-activity-list">{club.officials.slice(0, 5).map((o) => <li key={o.official_id}><span>{o.full_name}</span><small>{o.role === "other" && o.title ? o.title : OFFICIAL_ROLE[o.role]}</small></li>)}</ul>
        : <p className="core-section-copy">Add the chairman, secretary, coaches and team manager.</p>}
      <Link href={`${base}?tab=officials`} className="core-text-link">Manage officials <IconArrowRight size={16} /></Link>
    </Section>
    <Section className="core-dashboard-card" eyebrow="Verification" title={club.verified ? "Verified club" : "Not yet verified"}>
      <p className="core-section-copy">{club.verified ? "Your club carries the verified badge." : "Verify the club to raise the player limit and show the badge."}</p>
      <Link href={`${base}/verify`} className="core-text-link">Club verification <IconArrowRight size={16} /></Link>
    </Section>
  </div>;
}

function LiveOrganizationWorkspace({ org }: { org: NonNullable<NonNullable<CoreDataSource["live"]>["organization"]> }) {
  return <div className="core-dashboard-grid">
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow={org.scope} title={org.title}>
      <p className="core-section-copy">Registrations, verification reviews, card printing and payments are handled in your console.</p>
      <Link href={org.href} className="core-text-link">Open the console <IconArrowRight size={16} /></Link>
    </Section>
  </div>;
}

function AthleteWorkspace({ data }: { data: CoreDataSource }) {
  if (data.live?.athlete) return <LiveAthleteWorkspace athlete={data.live.athlete} />;
  return <AthleteWorkspacePreview data={data} />;
}

function AthleteWorkspacePreview({ data }: { data: CoreDataSource }) {
  const [consent, setConsent] = useState(false);
  const [clubTab, setClubTab] = useState<"Club Info" | "Upcoming Matches">("Club Info");
  return <div className="core-dashboard-grid">
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow="Affiliation" title="Birnin Kudu FC" action={<span className="core-status core-status--good"><IconShieldCheck size={15} /> Verified</span>}>
      <div className="core-affiliation"><span className="core-crest core-crest--large">BK</span><div><p>Football · Jigawa State Premier League</p><strong>Senior First Team · Squad #10</strong><small>Coach Musa Abdullahi · Head Coach</small></div><Link href="/core/club/club-profile?role=club" className="core-icon-link" aria-label="View club profile room"><IconChevronRight size={20} /></Link></div>
      <div className="core-module-switch" role="tablist" aria-label="My club information">{(["Club Info", "Upcoming Matches"] as const).map((item) => <button type="button" role="tab" aria-selected={clubTab === item} className={clubTab === item ? "is-selected" : ""} key={item} onClick={() => setClubTab(item)}>{item}</button>)}</div>
      {clubTab === "Club Info" ? <div className="core-detail-list"><span>Club location<strong>Birnin Kudu, Jigawa State</strong></span><span>League<strong>Jigawa State Premier League</strong></span><span>Club contact<strong>Visible to signed-in members</strong></span></div> : <div className="core-match-grid">{data.matches.slice(0, 2).map((match) => <article className="core-match-card" key={`${match.home}-${match.away}`}><div className="core-match-card__meta"><span>{match.date}</span><span>{match.time}</span></div><div className="core-match-card__teams"><strong>{match.home}</strong><b>{match.score ?? "VS"}</b><strong>{match.away}</strong></div><p><IconMapPin size={15} aria-hidden="true" />{match.venue}</p></article>)}</div>}
    </Section>
    <Section className="core-dashboard-card" eyebrow="From your club" title="Club activities"><ul className="core-activity-list"><li><span>Training camp briefing</span><small>Today · 10:30 AM</small></li><li><span>Kit fitting & licence renewal</span><small>Tomorrow · 2:00 PM</small></li><li><span>Pre-season team meeting</span><small>Friday · 5:00 PM</small></li></ul></Section>
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow="Transfer window · open" title="Transfer request status"><TransferStages current={2} /><label className="core-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span><strong>Digital athlete consent</strong><small>{consent ? "Consent recorded for this preview only." : "Consent is required before an application proceeds."}</small></span></label><p className="core-legal-note">Final transfer approval belongs to the governing sports organization. This preview does not submit or finalize transfers.</p></Section>
  </div>;
}

function ClubWorkspace() {
  return <div className="core-dashboard-grid">
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow="Club overview" title="Birnin Kudu FC" action={<span className="core-status core-status--good"><IconShieldCheck size={15} /> Approved</span>}><div className="core-affiliation"><span className="core-crest core-crest--large">BK</span><div><p>KGC-2026-0001 · Football</p><strong>Birnin Kudu, Jigawa</strong><small>Jigawa State Premier League · Next match Saturday</small></div><Link href="/core/club/club-profile?role=club" className="core-text-link">Club profile <IconArrowRight size={16} /></Link></div></Section>
    <Section className="core-dashboard-card" eyebrow="Squad" title="Four teams ready"><div className="core-formation" aria-label="Preview of a 4-3-3 football formation"><div className="core-formation__line"><i /><i /><i /><i /></div><div className="core-formation__line"><i /><i /><i /></div><div className="core-formation__line"><i /><i /><i /></div><div className="core-formation__line"><i /></div><span>4 · 3 · 3 formation preview</span></div></Section>
    <Section className="core-dashboard-card" eyebrow="Next fixture" title="Matchday is close"><div className="core-next-match"><b>Birnin Kudu FC vs Dutse United</b><span>Sat, Dec 6 · 4:00 PM · Birnin Kudu Stadium</span><Link className="core-text-link" href="/core/club/teams?role=club">Team & fixture details <IconArrowRight size={16} /></Link></div></Section>
  </div>;
}

function CoachWorkspace() {
  const [checked, setChecked] = useState<string[]>(["Yarouba Ibrahim", "Amina Yusuf"]);
  const athletes = ["Yarouba Ibrahim", "Amina Yusuf", "Sani Bello", "Musa Salisu"];
  return <div className="core-dashboard-grid">
    <Section className="core-dashboard-card" eyebrow="Next session" title="Pressing & transition"><div className="core-next-match"><b>Tomorrow · 4:00 PM</b><span>Birnin Kudu training ground · Senior First Team</span><Link className="core-text-link" href="/core/club/training?role=coach">Open training plan <IconArrowRight size={16} /></Link></div></Section>
    <Section className="core-dashboard-card" eyebrow="Attendance · preview" title="Training roll-call"><ul className="core-attendance-list">{athletes.map((name) => <li key={name}><span>{name}</span><label><input type="checkbox" checked={checked.includes(name)} onChange={() => setChecked((current) => current.includes(name) ? current.filter((n) => n !== name) : [...current, name])} /><span>{checked.includes(name) ? "Present" : "Absent"}</span></label></li>)}</ul></Section>
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow="Technical staff only" title="Athlete performance records"><p className="core-privacy-note"><IconShieldCheck size={19} /> Assessments are restricted to authorized coaching and club technical staff. They never alter an athlete’s public verified match statistics.</p><div className="core-score-bars"><ScoreBar label="Fitness" value="82%" percent={82} /><ScoreBar label="Technical skills" value="76%" percent={76} /><ScoreBar label="Training participation" value="91%" percent={91} /></div></Section>
  </div>;
}

function OrganizationWorkspace() {
  return <div className="core-dashboard-grid">
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow="Jigawa State Football Association" title="Jurisdiction overview" action={<span className="core-status core-status--open">Transfer window · Open</span>}><div className="core-jurisdiction-row"><span><b>27</b><small>LGAs</small></span><span><b>142</b><small>Clubs</small></span><span><b>310</b><small>Coaches</small></span><span><b>14</b><small>Leagues</small></span></div></Section>
    <Section className="core-dashboard-card" eyebrow="Needs review" title="Approval queue"><ul className="core-queue-list"><li><span>Athlete registration</span><b>8</b></li><li><span>Club registration</span><b>5</b></li><li><span>Coach licence renewal</span><b>3</b></li><li><span>Transfer applications</span><b>2</b></li></ul><Link href="/core/club/registrations?role=organization" className="core-text-link">Open audit queue <IconArrowRight size={16} /></Link></Section>
    <Section className="core-dashboard-card" eyebrow="Due process" title="Regulated transfer pipeline"><TransferStages current={6} /><p className="core-legal-note">Every decision is subject to eligibility checks and an immutable audit record.</p></Section>
  </div>;
}

function FanWorkspace() {
  return <div className="core-dashboard-grid">
    <Section className="core-dashboard-card core-dashboard-card--wide" eyebrow="Your interests" title="Sports you follow"><div className="core-sport-chips"><span>Football</span><span>Athletics</span><span>Basketball</span><span>Volleyball</span><button type="button">Edit interests</button></div></Section>
    <Section className="core-dashboard-card" eyebrow="Followed clubs" title="Club updates"><ul className="core-activity-list"><li><span>Birnin Kudu FC</span><small>Next match · Saturday 4:00 PM</small></li><li><span>Dutse United FC</span><small>Training update · Yesterday</small></li></ul></Section>
    <Section className="core-dashboard-card" eyebrow="Following" title="Athletes & coaches"><ul className="core-follow-list"><li><span className="core-mini-avatar">YI</span><span>Yarouba Ibrahim<small>Midfielder · Verified</small></span><IconChevronRight size={18} /></li><li><span className="core-mini-avatar">MA</span><span>Musa Abdullahi<small>Coach · Licensed</small></span><IconChevronRight size={18} /></li></ul></Section>
  </div>;
}

function ProfileScreen({ role, data }: { role: CoreRole; data: CoreDataSource }) {
  const person = data.rolePeople[role];
  const [qrFlipped, setQrFlipped] = useState(false);
  const kuid = role === "athlete" ? data.live?.athlete?.profile.kuid : undefined;
  return <>
    <section className="core-profile-banner"><span className="core-profile-banner__glow" /><div className="core-profile-banner__top"><span className="core-status core-status--good"><IconShieldCheck size={15} /> {person.credential}</span><Link className="core-icon-button" href="/me" aria-label="Open account settings"><IconActivity size={20} /></Link></div><div className="core-profile-id"><span className="core-profile-avatar">{person.initials}</span><div><p className="core-eyebrow">Your identity</p><h1>{person.name}</h1><p>{data.roleLabels[role]} · <IconMapPin size={15} aria-hidden="true" /> {person.location}</p><span className="core-id-pill">{person.id}</span></div>{data.live && !kuid ? null : <button type="button" className={`core-qr${qrFlipped ? " is-flipped" : ""}`} aria-label={qrFlipped ? (kuid ? "Show QR code" : "Show sample QR code") : "Show identity number"} aria-pressed={qrFlipped} onClick={() => setQrFlipped((value) => !value)}><span className="core-profile-qr__front">{kuid ? <img src={`/qr/${encodeURIComponent(kuid)}`} alt="" width={96} height={96} /> : <QrPattern />}<small>Tap to flip</small></span><span className="core-profile-qr__back"><strong>{person.initials}</strong><small>{kuid ? "KAFRIADA NET" : person.id}</small></span></button>}</div></section>
    <div className="core-metric-row">{(liveMetrics(role, data) ?? roleMetrics(role)).map((metric) => <Metric key={metric.label} {...metric} />)}</div>
    <Section eyebrow="Quick access" title="Your identity and records"><div className="core-profile-shortcuts"><Link href="/me"><span><strong>My profile</strong><small>Account identity and membership</small></span><IconChevronRight size={18} /></Link><Link href="/details"><span><strong>Statistics & achievements</strong><small>Official athlete details and records</small></span><IconChevronRight size={18} /></Link><Link href="/profiles"><span><strong>Career history</strong><small>Explore profile rooms and career information</small></span><IconChevronRight size={18} /></Link>{data.live && !kuid ? null : <button type="button" onClick={() => setQrFlipped(true)}><span><strong>My QR code</strong><small>Flip the identity card above</small></span><IconChevronRight size={18} /></button>}<Link href="/verify"><span><strong>Verification</strong><small>Open the current verification workflow</small></span><IconChevronRight size={18} /></Link><Link href="/me"><span><strong>Settings</strong><small>Account, security, and privacy</small></span><IconChevronRight size={18} /></Link></div></Section>
    <div className="core-profile-grid"><Section eyebrow="Identity" title="About you"><p className="core-profile-bio">Your profile brings your identity, credentials and official record together.</p><div className="core-detail-list"><span>Account type<strong>{data.roleLabels[role]}</strong></span><span>Location<strong>{person.location}</strong></span><span>{data.live && !kuid ? "Level" : "KAFRIADA ID"}<strong>{person.id}</strong></span></div></Section><Section eyebrow="Your records" title="Documents & achievements"><ul className="core-record-list">{kuid ? <li><Link href="/verify" className="core-record-link"><span className="core-record-icon"><IconShieldCheck size={18} /></span><span><strong>Identity verification</strong><small>{person.credential}</small></span><IconChevronRight size={18} /></Link></li> : data.live ? null : <li><span className="core-record-icon"><IconShieldCheck size={18} /></span><span><strong>Identity verification</strong><small>Current · Verified</small></span><IconChevronRight size={18} /></li>}{data.live ? null : <li><span className="core-record-icon"><IconTrophy size={18} /></span><span><strong>Season record</strong><small>2025 / 2026 · Official statistics</small></span><IconChevronRight size={18} /></li>}{kuid ? <li><Link href={`/a/${encodeURIComponent(kuid)}`} className="core-record-link"><span className="core-record-icon"><IconQrcode size={18} /></span><span><strong>Public profile</strong><small>What anyone sees when they scan your card</small></span><IconChevronRight size={18} /></Link></li> : data.live?.club && role === "club" ? <li><Link href={`/clubs/${encodeURIComponent(data.live.club.club_id)}/verify`} className="core-record-link"><span className="core-record-icon"><IconShieldCheck size={18} /></span><span><strong>Club verification</strong><small>{person.credential}</small></span><IconChevronRight size={18} /></Link></li> : data.live ? null : <li><span className="core-record-icon"><IconQrcode size={18} /></span><span><strong>QR identity badge</strong><small>Sample only · not a live credential</small></span><IconChevronRight size={18} /></li>}</ul></Section><Section eyebrow="Account security" title="Privacy & sign-in"><Link className="core-security-row" href="/forgot"><span>Change password</span><IconChevronRight size={18} /></Link><Link className="core-security-row" href="/privacy"><span>Privacy notice</span><IconChevronRight size={18} /></Link></Section></div>
    <section className="core-section"><div className="core-section__head"><div><p className="core-eyebrow">One account, many roles</p><h2>Switch your workspace</h2></div></div><p className="core-section-copy">{data.live ? "These are the roles your account holds." : "This preview shows the role views described in the specification. In the live service, only roles authorized for your account are available."}</p><div className="core-role-grid">{data.roles.map((item) => <Link href={`/core/club?role=${item}`} className={`core-role-card${role === item ? " is-current" : ""}`} key={item}><span className="core-mini-avatar">{data.rolePeople[item].initials}</span><span><strong>{data.roleLabels[item]}</strong><small>{data.rolePeople[item].credential}</small></span><IconChevronRight size={18} /></Link>)}</div></section>
    <div className="core-about-link"><Link href="/profiles">Explore profile rooms <IconArrowRight size={16} /></Link><Link href="/core/end-card">About KAFRIADA CORE <IconArrowRight size={16} /></Link><Link href="/me">Open my KAFRIADA account <IconArrowRight size={16} /></Link></div>
  </>;
}

function CommunityScreen({ data }: { data: CoreDataSource }) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [posts, setPosts] = useState(data.posts);
  const [draft, setDraft] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [liked, setLiked] = useState<string[]>([]);
  const [commentPost, setCommentPost] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentsAdded, setCommentsAdded] = useState<Record<string, string[]>>({});
  const [shareMessage, setShareMessage] = useState("");
  const filters = ["All", "Clubs", "Athletes", "States", "Organizations", "Groups"];
  const visible = posts.filter((post) => (filter === "All" || post.type.toLowerCase() === filter.slice(0, -1).toLowerCase() || (filter === "Organizations" && post.type === "Organization")) && `${post.author} ${post.text}`.toLowerCase().includes(search.toLowerCase()));
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);
  function publish() {
    const content = draft.trim();
    if (!content) return;
    setPosts((current) => [{ id: `draft-${Date.now()}`, author: "Aisha Bello", initials: "AB", type: "Athlete", text: content, time: "Just now", likes: 0, comments: 0, verified: false }, ...current]);
    setDraft("");
    setPhotoName("");
    setPhotoPreview("");
    setFilter("All");
  }
  return <>
    <SectionHeading eyebrow="The sports conversation" title="Community" text="Updates and conversations from athletes, clubs and official organizations." />
    <div className="core-filter-row" role="group" aria-label="Filter community posts">{filters.map((item) => <button type="button" className={filter === item ? "is-selected" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div>
    <label className="core-search core-search--compact"><IconSearch size={18} aria-hidden="true" /><span className="sr-only">Search community posts</span><input id="community-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search community posts" /></label>
    <div className="core-community-layout" id="community"><div className="core-feed-column"><section className="core-composer"><div className="core-mini-avatar" aria-hidden="true">AB</div><div className="core-composer__main"><label className="sr-only" htmlFor="core-post">Share an update</label><textarea id="core-post" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Share a sports update with your community…" maxLength={500} /><div className="core-composer__tools"><div className="core-composer__attachments"><label className="core-attach-button"><IconPlus size={16} /> Photo<input type="file" accept="image/*" aria-label="Attach a photo" onChange={(event) => { const file = event.target.files?.[0]; setPhotoName(file?.name ?? ""); setPhotoPreview(file ? URL.createObjectURL(file) : ""); }} /></label><button type="button" className="core-attach-button" onClick={() => setDraft((value) => value.startsWith("Match update · ") ? value : `Match update · ${value}`)}>Match update</button></div><button type="button" className="core-button core-button--dark" onClick={publish} disabled={!draft.trim()}><IconPlus size={17} /> Share update</button></div>{photoPreview ? <img className="core-photo-thumb" src={photoPreview} alt="Selected image preview for this post" /> : null}{photoName ? <p className="core-photo-preview" role="status">Photo selected for this preview: {photoName}</p> : null}</div></section>
      {visible.map((post) => <article className="core-post" key={post.id}>
        <div className="core-post__head"><span className="core-mini-avatar">{post.initials}</span><div><strong>{post.author}{post.verified ? <IconCheck size={15} className="core-verified" aria-label="Verified" /> : null}</strong><small>{post.type} · {post.time}</small></div></div>
        <p>{post.text}</p>
        <div className="core-post__actions">
          <button type="button" className={liked.includes(post.id) ? "is-liked" : ""} aria-pressed={liked.includes(post.id)} onClick={() => setLiked((items) => items.includes(post.id) ? items.filter((id) => id !== post.id) : [...items, post.id])}><IconHeart size={18} />{post.likes + Number(liked.includes(post.id))}</button>
          <button type="button" aria-expanded={commentPost === post.id} onClick={() => setCommentPost((current) => current === post.id ? null : post.id)}><IconMessageCircle size={18} />{post.comments + (commentsAdded[post.id]?.length ?? 0)} comments</button>
          <button type="button" onClick={async () => { const url = `${window.location.origin}/core/community`; try { if (navigator.share) await navigator.share({ title: `KAFRIADA CORE · ${post.author}`, text: post.text, url }); else { await navigator.clipboard.writeText(url); setShareMessage("Post link copied."); } } catch { setShareMessage("Share cancelled or unavailable."); } }}><IconShare size={18} />Share</button>
        </div>
        {commentPost === post.id ? <form className="core-comment-form" onSubmit={(event) => { event.preventDefault(); if (commentDraft.trim()) { setCommentsAdded((items) => ({ ...items, [post.id]: [...(items[post.id] ?? []), commentDraft.trim()] })); setCommentDraft(""); } }}><label className="sr-only" htmlFor={`comment-${post.id}`}>Write a comment</label><input id={`comment-${post.id}`} value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder="Add to the conversation" /><button type="submit" className="core-button core-button--light">Comment</button>{commentsAdded[post.id]?.map((comment, index) => <p className="core-comment-preview" key={`${post.id}-${index}`}><strong>Aisha Bello</strong> {comment}</p>)}</form> : null}
        {shareMessage ? <p className="core-share-status" role="status">{shareMessage}<button type="button" onClick={() => setShareMessage("")}>Dismiss</button></p> : null}
      </article>)}
      {!visible.length ? <p className="core-empty">No updates in this category yet.</p> : null}</div>
      <aside className="core-community-aside"><Section eyebrow="Popular this week" title="Sports topics"><div className="core-topic-list"><a href="#community">#JigawaPremierLeague <span>2.4k posts</span></a><a href="#community">#GrassrootsFootball <span>1.8k posts</span></a><a href="#community">#WomenInSport <span>960 posts</span></a></div></Section><Section eyebrow="Official" title="Stay informed"><p className="core-aside-copy">Follow verified clubs and governing organizations to see approved notices and competition updates.</p><span className="core-status core-status--good"><IconShieldCheck size={15} /> Verified sources</span></Section></aside></div>
  </>;
}

function MarketplaceScreen({ role, data }: { role: CoreRole; data: CoreDataSource }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [basket, setBasket] = useState<string[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const filters = ["All", "Products", "Services", "Transfers", "Nearby"];
  const listings = data.listings.filter((item) => (filter === "All" || (filter === "Nearby" ? item.location === "Jigawa" : item.category === filter)) && `${item.title} ${item.seller} ${item.location}`.toLowerCase().includes(query.toLowerCase()));
  const canPublish = role === "club" || role === "organization";
  return <>
    <SectionHeading eyebrow="Sports exchange" title="Marketplace" text="Sports gear, trusted services and official notices across the KAFRIADA community." />
    <section className="core-market-hero"><div><p className="core-eyebrow">Buy · book · keep up</p><h2>Everything around<br />the game.</h2><p>Explore community listings. Official transfer notices are clearly identified.</p></div><div className="core-market-orbit" aria-hidden="true"><span>CORE</span><i /><i /><i /></div></section>
    <div className="core-market-controls"><div className="core-filter-row" role="group" aria-label="Filter marketplace listings">{filters.map((item) => <button type="button" className={filter === item ? "is-selected" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div><label className="core-search core-search--compact"><IconSearch size={18} aria-hidden="true" /><span className="sr-only">Search listings</span><input id="marketplace-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search listings" /></label></div>
    {canPublish ? <div className="core-publish-note"><span><strong>{role === "organization" ? "Official organization notice" : "Club or vendor listing"}</strong><small>{role === "organization" ? "Publish a verified transfer window or regulatory announcement." : "Verified clubs can list gear and professional services."}</small></span><button className="core-button core-button--dark" type="button" onClick={() => setComposeOpen((open) => !open)}><IconPlus size={17} /> {composeOpen ? "Close form" : role === "organization" ? "Create notice" : "Create listing"}</button></div> : null}
    {composeOpen ? <form className="core-market-form" onSubmit={(event) => { event.preventDefault(); if (draftTitle.trim()) { setMessage(`${role === "organization" ? "Official notice" : "Listing"} saved in this preview only.`); setDraftTitle(""); setComposeOpen(false); } }}><label htmlFor="core-listing-title">{role === "organization" ? "Notice title" : "Listing title"}</label><input id="core-listing-title" value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} required maxLength={100} placeholder={role === "organization" ? "e.g. Transfer window notice" : "e.g. Training services"} /><label htmlFor="core-listing-category">Category</label><select id="core-listing-category" defaultValue={role === "organization" ? "Official notice" : "Products"}><option>Products</option><option>Services</option><option>Official notice</option></select><button className="core-button core-button--dark" type="submit">Save preview draft</button><p>Nothing is published to the live marketplace from this preview.</p></form> : null}
    <section className="core-listing-grid" id="marketplace" aria-label="Marketplace listings">{listings.map((item) => <article className="core-listing-card" key={item.id}><div className={`core-listing-card__art core-listing-card__art--${item.category.toLowerCase()}`}><span>{item.icon}</span><button type="button" aria-label={`${saved.includes(item.id) ? "Remove saved" : "Save"} ${item.title}`} aria-pressed={saved.includes(item.id)} onClick={() => setSaved((items) => items.includes(item.id) ? items.filter((id) => id !== item.id) : [...items, item.id])} className={saved.includes(item.id) ? "is-saved" : ""}><IconHeart size={18} /></button></div><div className="core-listing-card__body"><div className="core-listing-card__meta"><span className="core-pill core-pill--sport">{item.category}</span>{item.verified ? <span className="core-verified-label"><IconCheck size={14} /> Verified</span> : null}</div><h3>{item.title}</h3><strong className="core-listing-price">{item.price}</strong><p>{item.seller} · {item.location}</p><button className="core-listing-cta" type="button" onClick={() => item.category === "Transfers" ? setMessage("Official transfer notice opened. Applications use the regulated process.") : setBasket((items) => items.includes(item.id) ? items : [...items, item.id])}>{item.category === "Transfers" ? "View official notice" : basket.includes(item.id) ? "Added to basket" : "Add to basket"}<IconArrowRight size={16} /></button></div></article>)}</section>
    {!listings.length ? <p className="core-empty">No listings match those filters.</p> : null}
    {basket.length ? <section className="core-basket-summary"><span><strong>Your basket</strong><small>{basket.length} sample {basket.length === 1 ? "item" : "items"} · no payment is taken</small></span><button type="button" className="core-button core-button--dark" onClick={() => setCheckoutOpen(true)}>Review basket <IconArrowRight size={16} /></button></section> : null}
    <p className="core-market-footnote"><IconShieldCheck size={16} /> Official announcements and transfer listings are issued by verified organizations. This marketplace preview does not accept payment or submit transfer applications.</p>
    {message ? <div className="core-toast" role="status">{message}<button type="button" aria-label="Dismiss message" onClick={() => setMessage("")}>×</button></div> : null}
    {checkoutOpen ? <div className="core-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}><section className="core-checkout-dialog" role="dialog" aria-modal="true" aria-labelledby="core-checkout-title"><button type="button" className="core-dialog-close" aria-label="Close basket" onClick={() => setCheckoutOpen(false)}>×</button><p className="core-eyebrow">Marketplace preview</p><h2 id="core-checkout-title">Review your basket</h2><ul>{basket.map((id) => { const item = data.listings.find((listing) => listing.id === id); return item ? <li key={id}><span>{item.title}</span><strong>{item.price}</strong></li> : null; })}</ul><p>No order or payment will be placed from this preview.</p><button type="button" className="core-button core-button--dark" onClick={() => { setCheckoutOpen(false); setMessage("Basket reviewed. No order was placed."); }}>Done</button></section></div> : null}
  </>;
}

function ModuleScreen({ role, item, data }: { role: CoreRole; item: CoreModule; data: CoreDataSource }) {
  const isTransfer = item.key === "transfers";
  const isAttendance = item.key === "attendance";
  const isPerformance = item.key === "performance";
  const isSquad = item.key === "teams" || item.key === "team" || item.key === "my-teams";
  const needsVerification = item.key === "verification" || item.key === "my-verification";
  const needsInvite = item.key === "invitations";
  const needsTraining = item.key === "training";
  const needsReport = item.key === "reports";
  const needsPermissions = item.key === "staff";
  const needsGovernance = role === "organization" && item.key === "lgas";
  const needsLicenseActions = role === "organization" && ["athletes", "clubs", "coaches"].includes(item.key);
  const needsAlertControls = role === "fan" && item.key === "alerts";
  const isClubProfile = role === "club" && item.key === "club-profile";
  const isClubSettings = role === "club" && item.key === "settings";
  const query = `?role=${role}`;
  const rows = moduleRows(role, item.key, data);
  return <>
    <Link href={`/core/club${query}`} className="core-back-link"><IconArrowRight size={17} /> Back to {role === "fan" ? "interests" : "workspace"}</Link>
    <SectionHeading eyebrow={`${data.roleLabels[role]} · workspace`} title={item.label} text={item.detail} />
    <div className="core-module-banner"><span className="core-module-banner__metric">{item.metric}</span><span>Preview data · updated for demonstration</span></div>
    {isClubProfile ? <ClubProfilePreview /> : null}
    {isClubSettings ? <ClubSettingsPreview /> : null}
    {isTransfer ? <Section className="core-module-card" eyebrow="Regulated transfer workflow" title="Every move has a record"><TransferStages current={role === "organization" ? 6 : 2} /><p className="core-legal-note">An athlete cannot finalize an official transfer alone. The governing organization reviews and approves each application.</p></Section> : null}
    {isPerformance ? <Section className="core-module-card" eyebrow="Private technical record" title="Assessment privacy"><p className="core-privacy-note"><IconShieldCheck size={19} /> Visible only to authorized coaching and club technical staff. Assessments do not overwrite public match statistics.</p><div className="core-score-bars"><ScoreBar label="Fitness" value="82%" percent={82} /><ScoreBar label="Technical skills" value="76%" percent={76} /><ScoreBar label="Tactical understanding" value="88%" percent={88} /></div></Section> : null}
    {isAttendance ? <Section className="core-module-card" eyebrow="Session roll-call" title="Attendance checklist"><AttendanceDemo /></Section> : null}
    {isSquad ? <SquadFormation /> : null}
    {needsTraining ? <TrainingPlanner /> : null}
    {needsInvite ? <InvitationDemo /> : null}
    {needsVerification ? <VerificationUpload /> : null}
    {needsReport ? <ReportDownload /> : null}
    {needsPermissions ? <PermissionDemo /> : null}
    {isTransfer && role === "club" ? <TransferManagementDemo /> : null}
    {needsInvite ? <InvitationReviewDemo role={role} /> : null}
    {needsGovernance ? <DueProcessDemo /> : null}
    {needsLicenseActions ? <LicenseReviewDemo /> : null}
    {needsAlertControls ? <AlertSettingsDemo /> : null}
    <Section className="core-module-card" eyebrow={role === "organization" ? "Jurisdiction records" : "Workspace records"} title={rows.length ? "Recent records" : "Section overview"} action={<span className="core-status">{item.metric}</span>}>
      {rows.length ? <div className="core-table-wrap"><table className="core-table"><thead><tr><th scope="col">Name</th><th scope="col">Details</th><th scope="col">Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row[0]}><th scope="row">{row[0]}</th><td>{row[1]}</td><td><span className={`core-status${row[2] === "Verified" || row[2] === "Approved" || row[2] === "Present" ? " core-status--good" : ""}`}>{row[2]}</span></td></tr>)}</tbody></table></div> : <p className="core-section-copy">This workspace section brings together {item.detail.toLowerCase()}. The live application will connect its controls to authorized records.</p>}
    </Section>
    <div className="core-module-actions"><Link className="core-button core-button--light" href={`/core/club${query}`}>Return to workspace</Link><span>No live records are changed in this preview.</span></div>
  </>;
}

function moduleRows(role: CoreRole, key: string, data: CoreDataSource): [string, string, string][] {
  if (key === "overview") return [["Birnin Kudu FC", "Next fixture · Saturday 4:00 PM", "Approved"], ["Squad registration", "125 athletes · 4 teams", "Updated"], ["League affiliation", "Jigawa State Premier League", "Active"]];
  if (key.includes("profile")) return [[data.rolePeople[role].name, data.rolePeople[role].id, "Verified"], ["Official crest / QR", "Identity badge", "Ready"], ["Annual affiliation", "Current season", "Approved"]];
  if (key === "activities") return [["Pre-season camp briefing", "Club notice · Monday", "New"], ["Kit fitting", "Birnin Kudu training ground", "Scheduled"], ["Licence renewal", "Athlete documents", "Due soon"]];
  if (key === "matches") return data.matches.map((match) => [`${match.home} vs ${match.away}`, `${match.date} · ${match.time} · ${match.venue}`, match.score ? "Live" : "Scheduled"]);
  if (key === "training") return [["Tactical pressing & transition", "Senior First Team · Tomorrow 4:00 PM", "Scheduled"], ["Recovery and mobility", "Senior First Team · Thursday 9:00 AM", "Scheduled"], ["U21 passing patterns", "U21 Squad · Friday 3:30 PM", "Draft"]];
  if (key === "lgas") return [["Birnin Kudu", "Coordinator · A. Yusuf", "Active"], ["Dutse", "Coordinator · M. Lawan", "Active"], ["Hadejia", "Coordinator assignment", "Needs review"]];
  if (key === "staff") return [["Registration reviewer", "Athlete & club queues", "Assigned"], ["Transfer secretary", "Window and transfer records", "Assigned"], ["LGA coordinator", "Birnin Kudu jurisdiction", "Restricted"]];
  if (key === "alerts") return [["Match reminders", "1 day before kick-off", "On"], ["Official announcements", "Followed leagues and clubs", "On"], ["Athlete milestones", "Followed profiles", "On"]];
  if (key.includes("athlete") || key === "roster" || key === "assigned-athletes") return [["Yarouba Ibrahim", "Midfielder · Senior First Team", "Verified"], ["Amina Yusuf", "Forward · Senior First Team", "Verified"], ["Sani Bello", "Goalkeeper · U21", "Pending"]];
  if (key.includes("coach") || key === "my-verification") return [["Musa Abdullahi", "Head Coach · CAF licence", "Verified"], ["Amina Garba", "Assistant Coach · National C", "Verified"], ["Sani Musa", "Goalkeeper Coach", "Pending"]];
  if (key === "transfers") return [["Yarouba Ibrahim", "Permanent · Dutse United", "Awaiting review"], ["Musa Salisu", "Loan · Hadejia Stars", "Athlete consent"]];
  if (key === "attendance") return [["Senior First Team", "Training · 4:00 PM", "Present"], ["U21 Squad", "Training · 5:30 PM", "Absent"], ["Academy", "Training · Friday", "Scheduled"]];
  if (key === "invitations") return [["Amina Garba", "Assistant coach appointment", "Pending"], ["Sani Bello", "Athlete invitation", "Accepted"], ["Dutse United FC", "Friendly fixture request", "Pending"]];
  if (key === "leagues" || key === "sports") return [["Jigawa State Premier League", "Football · Jigawa", "Registered"], ["North-West Unity Cup", "Football · Regional", "Upcoming"], ["National Youth Games", "Multi-sport · National", "Open"]];
  if (key === "clubs" || key === "followed-clubs") return [["Birnin Kudu FC", "Birnin Kudu · Football", "Verified"], ["Dutse United FC", "Dutse · Football", "Verified"], ["Kaduna Spikers", "Kaduna · Volleyball", "Verified"]];
  if (key === "registrations" || key === "verification") return [["Athlete registration · KA-2481", "Birnin Kudu LGA", "Needs review"], ["Club renewal · KGC-0008", "Dutse LGA", "Pending"], ["Coach licence · CCH-0412", "State jurisdiction", "Approved"]];
  if (key === "reports") return [["Squad registration", "Birnin Kudu FC · 125 athletes", "Ready"], ["Match log", "2025 / 2026 season", "Updated"], ["Attendance summary", "Senior First Team", "Ready"]];
  if (key === "announcements") return [["Transfer window open", "Official notice · Jigawa FA", "Published"], ["League registration closes", "Official notice · 18 Dec", "Draft"]];
  if (role === "fan" || key === "athlete-tracker") return [["Yarouba Ibrahim", "Midfielder · 12 goals", "Following"], ["Musa Abdullahi", "Licensed coach", "Following"], ["North-West Unity Cup", "Tournament alerts", "On"]];
  return [];
}

function ClubProfilePreview() {
  const [tab, setTab] = useState<"Overview" | "About">("Overview");
  const [flipped, setFlipped] = useState(false);
  const [crestTurned, setCrestTurned] = useState(false);
  return <div className="core-profile-grid">
    <Section className="core-module-card core-dashboard-card--wide" eyebrow="Verified club identity" title="Birnin Kudu FC" action={<span className="core-status core-status--good"><IconShieldCheck size={15} /> Verified</span>}>
      <button type="button" className={`core-club-crest-turn${crestTurned ? " is-turned" : ""}`} aria-pressed={crestTurned} onClick={() => setCrestTurned((value) => !value)}><span>BK</span><small>Tap to turn club crest</small></button>
      <div className="core-module-switch" role="tablist" aria-label="Club profile sections">
        {(["Overview", "About"] as const).map((item) => <button type="button" role="tab" aria-selected={tab === item} className={tab === item ? "is-selected" : ""} key={item} onClick={() => setTab(item)}>{item}</button>)}
      </div>
      {tab === "Overview" ? <div className="core-detail-list"><span>Location<strong>Birnin Kudu, Jigawa State</strong></span><span>Competition<strong>Jigawa State Premier League</strong></span><span>Club identity<strong>KGC-2026-0001</strong></span></div> : <div className="core-detail-list"><span>Founded<strong>2014</strong></span><span>Club motto<strong>Together We Win</strong></span><span>Contact<strong>Available to signed-in club staff</strong></span></div>}
      <div className="core-squad-strip" aria-label="Club squad preview">{["YI", "AY", "SB", "MS", "AG"].map((name) => <span className="core-mini-avatar" key={name}>{name}</span>)}</div>
      <Link href="/clubs" className="core-button core-button--dark">Open my clubs <IconArrowRight size={17} /></Link>
    </Section>
    <Section className="core-module-card" eyebrow="Club QR identity" title="Scan to view club profile">
      <button type="button" className={`core-club-qr${flipped ? " is-flipped" : ""}`} aria-pressed={flipped} onClick={() => setFlipped((value) => !value)}>
        <span className="core-club-qr__front"><span className="core-crest core-crest--large">BK</span><QrPattern /><small>Tap to see club ID</small></span>
        <span className="core-club-qr__back"><span className="core-crest core-crest--large">BK</span><strong>Birnin Kudu FC</strong><small>KGC-2026-0001</small><small>Scan to view club profile</small></span>
      </button>
      <p className="core-section-copy">QR artwork is a visual preview. Use the signed-in club pages for official records.</p>
    </Section>
  </div>;
}

function SquadFormation() {
  const [formation, setFormation] = useState("4-3-3");
  const [selected, setSelected] = useState<string | null>(null);
  const players: Record<string, { number: number; position: string; name: string }[][]> = {
    "4-3-3": [[{ number: 11, position: "LW", name: "Amina Yusuf" }, { number: 9, position: "CF", name: "Yarouba Ibrahim" }, { number: 7, position: "RW", name: "Sani Bello" }], [{ number: 8, position: "CM", name: "Musa Salisu" }, { number: 6, position: "CDM", name: "Hassan Lawan" }, { number: 14, position: "CM", name: "Bello Umar" }], [{ number: 3, position: "LB", name: "Abdul Musa" }, { number: 5, position: "CB", name: "Ibrahim Yusuf" }, { number: 4, position: "CB", name: "Musa Adamu" }, { number: 2, position: "RB", name: "Sani Ali" }], [{ number: 1, position: "GK", name: "Auwal Garba" }]],
    "4-4-2": [[{ number: 9, position: "ST", name: "Yarouba Ibrahim" }, { number: 11, position: "ST", name: "Amina Yusuf" }], [{ number: 7, position: "LM", name: "Sani Bello" }, { number: 8, position: "CM", name: "Musa Salisu" }, { number: 6, position: "CM", name: "Hassan Lawan" }, { number: 14, position: "RM", name: "Bello Umar" }], [{ number: 3, position: "LB", name: "Abdul Musa" }, { number: 5, position: "CB", name: "Ibrahim Yusuf" }, { number: 4, position: "CB", name: "Musa Adamu" }, { number: 2, position: "RB", name: "Sani Ali" }], [{ number: 1, position: "GK", name: "Auwal Garba" }]],
    "3-5-2": [[{ number: 9, position: "ST", name: "Yarouba Ibrahim" }, { number: 11, position: "ST", name: "Amina Yusuf" }], [{ number: 7, position: "LM", name: "Sani Bello" }, { number: 8, position: "CM", name: "Musa Salisu" }, { number: 6, position: "CDM", name: "Hassan Lawan" }, { number: 14, position: "CM", name: "Bello Umar" }, { number: 2, position: "RM", name: "Sani Ali" }], [{ number: 3, position: "CB", name: "Abdul Musa" }, { number: 5, position: "CB", name: "Ibrahim Yusuf" }, { number: 4, position: "CB", name: "Musa Adamu" }], [{ number: 1, position: "GK", name: "Auwal Garba" }]],
  };
  const player = Object.values(players).flat(2).find((item) => item.name === selected);
  return <Section className="core-module-card" eyebrow="Players · formation" title="My squad">
    <label className="core-formation-select">Choose formation <select value={formation} onChange={(event) => { setFormation(event.target.value); setSelected(null); }}><option>4-3-3</option><option>4-4-2</option><option>3-5-2</option></select></label>
    <div className="core-pitch-3d" aria-label={`${formation} football formation preview`}>
      {players[formation].map((line, index) => <div className="core-pitch-line" key={`${formation}-${index}`}>{line.map((person) => <button key={person.number} type="button" className={`core-player-disc${selected === person.name ? " is-selected" : ""}`} aria-label={`${person.position}, number ${person.number}, ${person.name}`} aria-pressed={selected === person.name} onClick={() => setSelected(person.name)}><b>#{person.number}</b><small>{person.position}</small></button>)}</div>)}
    </div>
    {player ? <div className="core-player-detail" role="status"><strong>{player.name}</strong><span>{player.position} · Shirt #{player.number}</span><small>Sample squad profile · season form is not connected to a live record.</small></div> : null}
    <p className="core-section-copy">Select a player to open the sample detail card. Formation edits are local to this preview.</p>
  </Section>;
}

function ClubSettingsPreview() {
  const [alerts, setAlerts] = useState(true);
  const [twoFactor, setTwoFactor] = useState(false);
  const [adminsOpen, setAdminsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [admins, setAdmins] = useState(["Musa Abdullahi · Club secretary", "Amina Garba · Squad administrator"]);
  const [message, setMessage] = useState("");

  return <Section className="core-module-card" eyebrow="Club account preferences" title="Settings and support">
    <div className="core-settings-actions">
      <button type="button" className="core-setting-link" onClick={() => setAdminsOpen(true)}><span><strong>Club administrators</strong><small>Review the people who manage this club</small></span><IconChevronRight size={18} /></button>
      <Link className="core-setting-link" href="/me"><span><strong>Account and security</strong><small>Open your current account and security settings</small></span><IconChevronRight size={18} /></Link>
      <Link className="core-setting-link" href="/forgot"><span><strong>Change password</strong><small>Continue through the existing password reset flow</small></span><IconChevronRight size={18} /></Link>
      <Link className="core-setting-link" href="/privacy"><span><strong>Help and contact</strong><small>Privacy information and support options</small></span><IconChevronRight size={18} /></Link>
    </div>
    <div className="core-settings-list">
      <label><span><strong>Club and league alerts</strong><small>Fixture and official notice reminders</small></span><input type="checkbox" checked={alerts} onChange={() => setAlerts((value) => !value)} /><small>{alerts ? "On" : "Off"}</small></label>
      <label><span><strong>Two-step verification</strong><small>Official security is managed by your KAFRIADA account</small></span><input type="checkbox" checked={twoFactor} onChange={() => setTwoFactor((value) => !value)} /><small>{twoFactor ? "Preview on" : "Preview off"}</small></label>
    </div>
    <div className="core-settings-footer"><p className="core-section-copy">Alert and administrator changes are demonstrations until the backend provides club preference and administrator APIs. Account security continues through the existing KAFRIADA account flow.</p><button type="button" className="core-button core-button--danger" onClick={() => setLogoutOpen(true)}>Sign out</button></div>
    {message ? <p className="core-share-status" role="status">{message}</p> : null}
    {adminsOpen ? <div className="core-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAdminsOpen(false); }}><section className="core-checkout-dialog core-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="core-admins-title"><button type="button" className="core-dialog-close" aria-label="Close administrators" onClick={() => setAdminsOpen(false)}>×</button><p className="core-eyebrow">Club access</p><h2 id="core-admins-title">Club administrators</h2><ul>{admins.map((admin) => <li key={admin}><span>{admin}</span><span className="core-status">Sample</span></li>)}</ul><form className="core-demo-form" onSubmit={(event) => { event.preventDefault(); if (adminEmail.trim()) { setAdmins((items) => [`${adminEmail.trim()} · Invitation prepared`, ...items]); setAdminEmail(""); setMessage("Administrator invitation prepared in this preview."); } }}><label htmlFor="core-admin-email">Prepare an administrator invitation</label><input id="core-admin-email" type="email" value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} placeholder="name@example.com" required /><button type="submit" className="core-button core-button--dark">Prepare invitation</button></form><p>No invitation or access change is sent to the backend.</p></section></div> : null}
    {logoutOpen ? <div className="core-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setLogoutOpen(false); }}><section className="core-checkout-dialog" role="dialog" aria-modal="true" aria-labelledby="core-logout-title"><button type="button" className="core-dialog-close" aria-label="Cancel sign out" onClick={() => setLogoutOpen(false)}>×</button><p className="core-eyebrow">Account security</p><h2 id="core-logout-title">Sign out of KAFRIADA?</h2><p>Signing out ends your current account session using the existing KAFRIADA sign-out flow.</p><div className="core-action-row"><button type="button" className="core-button core-button--light" onClick={() => setLogoutOpen(false)}>Stay signed in</button><form action={signOutAction}><button type="submit" className="core-button core-button--danger">Sign out</button></form></div></section></div> : null}
  </Section>;
}

function TrainingPlanner() {
  const [sessions, setSessions] = useState(["Tactical pressing & transition · Tomorrow, 4:00 PM", "Recovery and mobility · Thursday, 9:00 AM"]);
  const [draft, setDraft] = useState("");
  return <Section className="core-module-card" eyebrow="Training calendar" title="Plan a session"><form className="core-demo-form" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) { setSessions((items) => [`${draft.trim()} · Scheduled`, ...items]); setDraft(""); } }}><label htmlFor="core-session">Session or drill</label><input id="core-session" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="e.g. Defensive shape" required /><label htmlFor="core-session-time">Date and time</label><input id="core-session-time" type="datetime-local" /><button className="core-button core-button--dark" type="submit"><IconPlus size={17} /> Add to preview schedule</button></form><ul className="core-activity-list">{sessions.map((session) => <li key={session}><span>{session}</span><span className="core-status core-status--good">Planned</span></li>)}</ul><p className="core-section-copy">Session changes stay in this browser preview.</p></Section>;
}

function InvitationDemo() {
  const [recipient, setRecipient] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  return <Section className="core-module-card" eyebrow="Digital invitation" title="Invite a team member"><form className="core-demo-form" onSubmit={(event) => { event.preventDefault(); if (recipient.trim()) { setSent((items) => [recipient.trim(), ...items]); setRecipient(""); } }}><label htmlFor="core-invite-recipient">Phone number or email</label><input id="core-invite-recipient" value={recipient} onChange={(event) => setRecipient(event.target.value)} placeholder="name@example.com" required /><label htmlFor="core-invite-type">Invite as</label><select id="core-invite-type" defaultValue="Athlete"><option>Athlete</option><option>Coach</option><option>Club administrator</option></select><button className="core-button core-button--dark" type="submit"><IconPlus size={17} /> Prepare invitation</button></form><ul className="core-activity-list">{sent.map((item) => <li key={item}><span>{item}</span><span className="core-status">Preview only</span></li>)}</ul><p className="core-section-copy">No invitation is sent to the live service.</p></Section>;
}

function VerificationUpload() {
  const [fileName, setFileName] = useState("");
  return <Section className="core-module-card" eyebrow="Document checklist" title="Verification documents"><div className="core-upload-list"><div><span><IconShieldCheck size={18} /> Club registration certificate</span><span className="core-status core-status--good">On file</span></div><div><span><IconShieldCheck size={18} /> Governing body accreditation</span><span className="core-status">Renewal due</span></div></div><label className="core-upload-button">{fileName ? `Selected: ${fileName}` : "Choose a document"}<input type="file" accept="application/pdf,image/*" onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")} /></label><p className="core-section-copy">File selection is local to this preview; it does not upload or submit a document.</p></Section>;
}

function ReportDownload() {
  return <Section className="core-module-card" eyebrow="Exportable reports" title="Download a sample report"><p className="core-section-copy">Create a small CSV from the example records. Live roster and match data are not accessed.</p><button className="core-button core-button--dark" type="button" onClick={() => {
    const contents = "Report,Value\nRegistered athletes,125\nActive teams,4\nMatches this season,12\n";
    const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "kafriada-preview-report.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }}>Download sample CSV</button></Section>;
}

function PermissionDemo() {
  const [selected, setSelected] = useState(["Registration review", "Transfer administration"]);
  const permissions = ["Registration review", "Transfer administration", "League operations", "LGA management", "Staff administration"];
  return <Section className="core-module-card" eyebrow="Role-based access control" title="Staff permissions"><p className="core-section-copy">Select the work areas assigned to a sample staff role. No access rules are saved.</p><div className="core-permission-list">{permissions.map((permission) => <label key={permission}><input type="checkbox" checked={selected.includes(permission)} onChange={() => setSelected((items) => items.includes(permission) ? items.filter((item) => item !== permission) : [...items, permission])} /><span>{permission}</span><small>{selected.includes(permission) ? "Assigned" : "Not assigned"}</small></label>)}</div></Section>;
}

function TransferManagementDemo() {
  const [tab, setTab] = useState<"Incoming" | "Outgoing" | "History">("Incoming");
  const [approved, setApproved] = useState<string[]>([]);
  const [selected, setSelected] = useState<[string, string, string] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const requests: Record<typeof tab, [string, string, string][]> = {
    Incoming: [["Sani Bello", "Hadejia Stars · Loan", "Awaiting club review"]],
    Outgoing: [["Yarouba Ibrahim", "Dutse United · Permanent", "Athlete consent"]],
    History: [["Amina Yusuf", "Kano Falcons · Permanent", "Completed"]],
  };
  return <Section className="core-module-card" eyebrow="Club transfer operations" title="Requests & history">
    <div className="core-window-status"><i /> Transfer window open <span>Ends 31 Dec 2026</span></div>
    <div className="core-module-switch" role="tablist" aria-label="Transfer request status">{Object.keys(requests).map((name) => <button key={name} type="button" role="tab" aria-selected={tab === name} className={tab === name ? "is-selected" : ""} onClick={() => setTab(name as typeof tab)}>{name}</button>)}</div>
    <div className="core-table-wrap"><table className="core-table"><thead><tr><th>Athlete</th><th>Transfer</th><th>Status</th><th>Actions</th></tr></thead><tbody>{requests[tab].map((row) => {
      const isApproved = approved.includes(row[0]);
      return <tr key={row[0]}><th scope="row">{row[0]}</th><td>{row[1]}</td><td><span className={`core-status${isApproved ? " core-status--good" : " core-status--open"}`}>{isApproved ? "Club approved · next stage" : row[2]}</span></td><td><div className="core-transfer-actions"><button type="button" className="core-button core-button--light" onClick={() => { setSelected(row); setConfirming(false); }}>View details</button>{tab === "Incoming" ? <button type="button" className="core-button core-button--dark" disabled={isApproved} onClick={() => { setSelected(row); setConfirming(true); }}>{isApproved ? "Approved" : "Approve"}</button> : null}</div></td></tr>;
    })}</tbody></table></div>
    {approved.length ? <p className="core-section-copy" role="status">Preview decision recorded locally. No backend transfer action was sent.</p> : null}
    <p className="core-legal-note">A club decision is one stage only. Athlete consent, governing organization approval and the audit trail remain required.</p>
    {selected ? <div className="core-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section className="core-checkout-dialog" role="dialog" aria-modal="true" aria-labelledby="core-transfer-detail-title"><button type="button" className="core-dialog-close" aria-label="Close transfer details" onClick={() => setSelected(null)}>×</button><p className="core-eyebrow">{confirming ? "Decision confirmation" : "Regulated transfer"}</p><h2 id="core-transfer-detail-title">{confirming ? "Approve this club stage?" : selected[0]}</h2><ul><li><span>Requested transfer</span><strong>{selected[1]}</strong></li><li><span>Current status</span><strong>{selected[2]}</strong></li><li><span>Next safeguards</span><strong>Athlete consent and organization review</strong></li></ul><p>{confirming ? "This records only a sample club decision in this browser. It will not submit or finalize an official transfer." : "Review the request details before recording a club decision. The governing organization controls final approval."}</p><div className="core-action-row">{confirming ? <><button type="button" className="core-button core-button--light" onClick={() => setConfirming(false)}>Review details</button><button type="button" className="core-button core-button--dark" onClick={() => { setApproved((items) => items.includes(selected[0]) ? items : [...items, selected[0]]); setSelected(null); setConfirming(false); }}>Confirm preview approval</button></> : <><button type="button" className="core-button core-button--light" onClick={() => setSelected(null)}>Close</button>{tab === "Incoming" && !approved.includes(selected[0]) ? <button type="button" className="core-button core-button--dark" onClick={() => setConfirming(true)}>Review approval</button> : null}</>}</div></section></div> : null}
  </Section>;
}

function InvitationReviewDemo({ role }: { role: CoreRole }) {
  const [decision, setDecision] = useState("");
  return <Section className="core-module-card" eyebrow="Appointment request" title="Pending invitation"><div className="core-invitation-card"><span className="core-mini-avatar">BK</span><div><strong>{role === "coach" ? "Birnin Kudu FC" : "Yarouba Ibrahim"}</strong><small>{role === "coach" ? "Head coach · Senior First Team" : "Senior First Team · Athlete invitation"}</small></div><span className="core-status">Pending</span></div><div className="core-action-row"><button className="core-button core-button--dark" type="button" onClick={() => setDecision("Accepted in this preview")}>Accept appointment</button><button className="core-button core-button--light" type="button" onClick={() => setDecision("Declined in this preview")}>Decline</button></div>{decision ? <p className="core-section-copy" role="status">{decision}. No live invitation was changed.</p> : null}</Section>;
}

function DueProcessDemo() {
  const steps = ["Notice of concern", "Written response", "Evidence review", "Decision with reasons", "Appeal window"];
  return <Section className="core-module-card" eyebrow="Disciplinary due process" title="Case review safeguards"><ol className="core-due-process">{steps.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, "0")}</span><strong>{step}</strong></li>)}</ol><div className="core-privacy-note"><IconShieldCheck size={19} /> LGA actions must follow the stated process and preserve an appeal path.</div></Section>;
}

function LicenseReviewDemo() {
  const [status, setStatus] = useState("Approved");
  const [decision, setDecision] = useState("");
  return <Section className="core-module-card" eyebrow="Authorized licence actions" title="Review this sample record"><div className="core-license-record"><span><strong>KA-NG-JG-BKD-2026-000115</strong><small>Current licence · Expires 31 Dec 2026</small></span><label><span className="sr-only">Record status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option>Pending</option><option>Approved</option><option>Suspended</option><option>Revoked</option><option>Expired</option></select></label></div><div className="core-action-row"><button type="button" className="core-button core-button--dark" onClick={() => setDecision(`Preview status set to ${status}`)}>Apply preview status</button><span className="core-section-copy">No licence record changes are sent to the live service.</span></div>{decision ? <p className="core-section-copy" role="status">{decision}.</p> : null}</Section>;
}

function AlertSettingsDemo() {
  const [enabled, setEnabled] = useState(["Match reminders", "Official announcements"]);
  const options = ["Match reminders", "Official announcements", "Athlete milestones", "Club updates"];
  return <Section className="core-module-card" eyebrow="Fan preferences" title="Choose your alerts"><div className="core-permission-list">{options.map((item) => <label key={item}><input type="checkbox" checked={enabled.includes(item)} onChange={() => setEnabled((current) => current.includes(item) ? current.filter((value) => value !== item) : [...current, item])} /><span>{item}</span><small>{enabled.includes(item) ? "On" : "Off"}</small></label>)}</div><p className="core-section-copy">Alert preferences are temporary in this preview.</p></Section>;
}

function ModuleGrid({ role, modules }: { role: CoreRole; modules: CoreModule[] }) {
  return <div className="core-module-grid">{modules.map((item, index) => <Link key={item.key} className="core-module-tile" href={`/core/club/${item.key}?role=${role}`}><span className="core-module-tile__index">{String(index + 1).padStart(2, "0")}</span><span><strong>{item.label}</strong><small>{item.detail}</small></span><span className="core-module-tile__metric">{item.metric}</span><IconChevronRight size={19} aria-hidden="true" /></Link>)}</div>;
}

function Section({ eyebrow, title, action, className = "", children }: { eyebrow?: string; title: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return <GlassCard eyebrow={eyebrow} title={title} action={action} className={className}>{children}</GlassCard>;
}

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <header className="core-section-heading"><p className="core-eyebrow">{eyebrow}</p><h1>{title}</h1><p>{text}</p></header>;
}

function Metric({ label, value, note, count: counts = true }: { label: string; value: string; note: string; count?: boolean }) {
  const numeric = counts && /^\d[\d,]*$/.test(value);
  const target = numeric ? Number(value.replaceAll(",", "")) : 0;
  // The server renders the final figure, so it reads correctly with JavaScript off.
  const [count, setCount] = useState(numeric ? target.toLocaleString() : value);

  useEffect(() => {
    if (!numeric) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(target.toLocaleString());
      return;
    }
    const start = window.performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1000, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(target * eased).toLocaleString());
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [numeric, target]);

  return <article className="core-metric"><span>{label}</span><strong>{count}</strong><small>{note}</small></article>;
}

function TransferStages({ current }: { current: number }) {
  const stages = ["Window opens", "Official notice", "Application", "Club actions", "Athlete consent", "Document review", "Decision", "Affiliation update", "Audit trail"];
  return <ol className="core-transfer-stages">{stages.map((label, index) => <li key={label} className={index < current ? "is-done" : index === current ? "is-current" : ""}><span>{index < current ? <IconCheck size={14} /> : index + 1}</span><small>{label}</small></li>)}</ol>;
}

function ScoreBar({ label, value, percent }: { label: string; value: string; percent: number }) {
  return <div className="core-score-bar"><div><span>{label}</span><b>{value}</b></div><span className="core-score-bar__track"><i style={{ width: `${percent}%` }} /></span></div>;
}

function AttendanceDemo() {
  const [status, setStatus] = useState<Record<string, string>>({ "Yarouba Ibrahim": "Present", "Amina Yusuf": "Present", "Sani Bello": "Absent", "Musa Salisu": "Excused" });
  return <ul className="core-attendance-list">{Object.entries(status).map(([name, value]) => <li key={name}><span>{name}</span><label><span className="sr-only">Attendance for {name}</span><select value={value} onChange={(event) => setStatus((state) => ({ ...state, [name]: event.target.value }))}><option>Present</option><option>Absent</option><option>Excused</option></select></label></li>)}</ul>;
}

function QrPattern() {
  const pattern = ["1111010111", "1001010101", "1011011101", "1000010001", "1111010111", "0010111010", "1111100111", "1000101001", "1011101110", "1110010111"];
  return <svg viewBox="0 0 10 10" aria-hidden="true">{pattern.flatMap((row, y) => [...row].map((bit, x) => bit === "1" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null))}</svg>;
}

