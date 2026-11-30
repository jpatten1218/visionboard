import Link from "next/link";
import { notFound } from "next/navigation";

import { ItemHistory } from "@/components/item-history";
import { Screen } from "@/components/screen";
import { categoryColor } from "@/lib/category-color";
import { formatDay, getTimezone, todayIn } from "@/lib/dates";
import { getNonNegotiable } from "@/lib/queries";

export default async function NonNegotiablePage({ params }: PageProps<"/non-negotiable/[id]">) {
  const { id } = await params;
  const timeZone = await getTimezone();
  const item = await getNonNegotiable(id, timeZone);
  if (!item) notFound();

  const today = todayIn(timeZone);

  return (
    <Screen eyebrow="Floor" title={item.title} back={{ href: "/daily", label: "Daily setup" }}>
      <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        {item.categoryName ? (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className="h-2 w-2 rounded-full"
              style={{ background: categoryColor(item.categorySlot) }}
            />
            {item.categoryName}
          </span>
        ) : null}
        <span>{item.one_off_on ? "Just the one day" : "Every day"}</span>
        {item.cue ? <span>{item.cue}</span> : null}
        <span>Since {formatDay(item.started_on)}</span>
        <Link href="/daily" className="font-semibold text-accent">
          Change it
        </Link>
      </p>

      {item.detail || item.floor || item.ceiling ? (
        <dl className="card mb-2.5 space-y-1.5 px-4 py-3.5 text-sm">
          {item.detail ? <p className="text-muted text-pretty">{item.detail}</p> : null}
          {item.floor ? (
            <div className="flex gap-2 text-pretty">
              <dt className="shrink-0 text-muted">Bad day</dt>
              <dd>{item.floor}</dd>
            </div>
          ) : null}
          {item.ceiling ? (
            <div className="flex gap-2 text-pretty">
              <dt className="shrink-0 text-muted">Good day</dt>
              <dd>{item.ceiling}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      <ItemHistory
        record={item.record}
        loggedDates={item.loggedDates}
        today={today}
        extra={item.ceiling ? { label: "Good-day version", value: item.ceilingDays } : undefined}
      />
    </Screen>
  );
}
