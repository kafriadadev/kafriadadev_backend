import { getTranslations } from "next-intl/server";

import { cn } from "@/lib/cn";

/** Two queues, one tab: stage two (photo and history) and stage three (document and assessment). */
export async function StageSwitch({ lga, current }: { lga: string; current: 2 | 3 }) {
  const t = await getTranslations("review3");
  const q = `?lga=${encodeURIComponent(lga)}`;
  const items = [
    { n: 2, href: `/review${q}`, label: t("stageTwo") },
    { n: 3, href: `/review/stage-three${q}`, label: t("stageThree") },
  ] as const;
  return (
    <nav aria-label={t("switch")} className="mb-6 flex gap-2">
      {items.map((i) => (
        <a key={i.n} href={i.href} aria-current={i.n === current ? "page" : undefined}
          className={cn(
            "min-h-12 rounded-pill border-2 px-4 py-2 font-bold no-underline",
            i.n === current ? "border-pitch bg-pitch text-on-pitch" : "border-line-strong text-text",
          )}>
          {i.label}
        </a>
      ))}
    </nav>
  );
}
