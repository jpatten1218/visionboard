import { ConfirmButton } from "@/components/confirm-button";
import Link from "next/link";

import { HeroFigure, TileRow } from "@/components/capacity";
import { EmptyState, Screen } from "@/components/screen";
import { deleteProgram, logProgramEngagement } from "@/lib/actions";
import { daysBetween, formatDay, getTimezone, todayIn } from "@/lib/dates";
import { getMacroTitles, getPrograms, type ProgramGroup, type ProgramView } from "@/lib/queries";
import {
  CADENCE_LABEL,
  IDLE_AFTER_DAYS,
  STATUS_BLURB,
  STATUS_LABEL,
  costTierLabel,
  formatMoney,
  formatMoneyShort,
} from "@/lib/programs";
import { ProgramForm } from "@/components/program-form";
import { Sheet } from "@/components/sheet";
import { ProgramGoalSelect } from "@/components/program-goal-select";

export default async function ProgramsPage() {
  const timeZone = await getTimezone();
  const today = todayIn(timeZone);
  const [board, goals] = await Promise.all([getPrograms(timeZone), getMacroTitles()]);

  const {
    programs,
    groups,
    totalInvested,
    activeInvested,
    parkedInvested,
    idleInvested,
    activeCount,
    idleCount,
    monthlyCommitments,
  } = board;

  const unlinked = programs.filter(
    (program) => program.status === "active" && !program.goal_id,
  ).length;

  const byStatus = new Map(groups.map((group) => [group.status, group]));
  const neverStarted = byStatus.get("not_started");
  const lapsed = byStatus.get("lapsed");

  return (
    <Screen
      title="Programs"
      back={{ href: "/more", label: "More" }}
      quote="Buying it was the easy part. This tracks whether you showed up."
    >
      {programs.length > 0 ? (
        <section>
          <HeroFigure
            value={Math.round(totalInvested)}
            display={formatMoney(totalInvested)}
            label="invested"
            note={
              parkedInvested > 0
                ? `${formatMoney(activeInvested)} of it in programs you are running. ${formatMoney(parkedInvested)} is parked.`
                : "All of it is in programs you are running."
            }
          />

          {/* The top row is money by status — running, never opened, stopped.
              The second is how the active ones are actually going. Keeping
              them apart stops "$3.5k never started" reading as the same kind
              of fact as "4 commitments a month". */}
          <div className="mt-4">
            <TileRow
              tiles={[
                {
                  label: `Running · ${activeCount}`,
                  value: activeInvested,
                  display: formatMoneyShort(activeInvested),
                },
                {
                  label: `Never opened · ${neverStarted?.programs.length ?? 0}`,
                  value: neverStarted?.invested ?? 0,
                  display: formatMoneyShort(neverStarted?.invested ?? 0),
                  alert: true,
                },
                {
                  label: `Lapsed · ${lapsed?.programs.length ?? 0}`,
                  value: lapsed?.invested ?? 0,
                  display: formatMoneyShort(lapsed?.invested ?? 0),
                },
              ]}
            />
          </div>
          <div className="mt-2">
            <TileRow
              tiles={[
                { label: `Idle ${IDLE_AFTER_DAYS}+ days`, value: idleCount, alert: true },
                { label: "Not tied to a goal", value: unlinked },
                { label: "Commitments a month", value: Math.round(monthlyCommitments) },
              ]}
            />
          </div>
          {idleInvested > 0 ? (
            <p className="mt-3 card-sunk px-4 py-3 text-sm text-pretty">
              {formatMoney(idleInvested)} of what you are running has not been touched in{" "}
              {IDLE_AFTER_DAYS}+ days.
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="mt-7">
        <Sheet
          title="Add a program"
          triggerClassName="pressable flex min-h-13 w-full items-center justify-center rounded-3xl border border-dashed border-border text-[15px] font-medium text-muted"
          trigger="+ Add a program"
        >
          <div className="pb-2">
            <ProgramForm goals={goals} />
          </div>
        </Sheet>
      </section>

      {programs.length === 0 ? (
        <section className="mt-7">
          <EmptyState
            title="No programs yet"
            body="Add the courses, memberships and coaching you've paid for. The tab exists to show which ones you're actually using."
          />
        </section>
      ) : (
        <div className="mt-7 space-y-8">
          {groups
            .filter((group) => group.programs.length > 0)
            .map((group) => (
              <StatusSection key={group.status} group={group} today={today} goals={goals} />
            ))}
        </div>
      )}

      {programs.length > 0 ? (
        <p className="mt-8 px-1 text-sm text-muted text-pretty">
          Log a session every time you actually show up. A program with no sessions and no goal
          attached isn&apos;t an investment — it&apos;s a receipt.
        </p>
      ) : null}
    </Screen>
  );
}

function StatusSection({
  group,
  today,
  goals,
}: {
  group: ProgramGroup;
  today: string;
  goals: { id: string; title: string }[];
}) {
  return (
    <section>
      <h2 className="flex items-baseline justify-between gap-3 px-1">
        <span
          className={`text-[11px] uppercase tracking-[0.16em] ${
            group.status === "active" ? "text-foreground" : "text-muted"
          }`}
        >
          {STATUS_LABEL[group.status]} · {group.programs.length}
        </span>
        {group.invested > 0 ? (
          <span className="shrink-0 text-xs tabular-nums text-muted">
            {formatMoney(group.invested)}
          </span>
        ) : null}
      </h2>
      <p className="mb-2 px-1 text-xs text-muted text-pretty">{STATUS_BLURB[group.status]}</p>
      <div className="space-y-3">
        {group.programs.map((program) => (
          <ProgramCard key={program.id} program={program} today={today} goals={goals} />
        ))}
      </div>
    </section>
  );
}

/**
 * The one line worth reading with the card shut. For something you are
 * running that is how long since you showed up; for everything else the
 * session count says more, since idle days against a finished program are a
 * number about nothing.
 */
function summarise(program: ProgramView, overrun: number | null): string {
  if (overrun !== null && overrun > 0) {
    return `Ended ${overrun}d ago — still marked active`;
  }
  if (program.status === "active") {
    return program.lastEngagedOn === null
      ? "Never logged a session"
      : `${program.idleDays}d since last session`;
  }
  if (program.status === "not_started") return "Never opened";
  return program.engagements === 0
    ? "No sessions logged"
    : `${program.engagements} ${program.engagements === 1 ? "session" : "sessions"} logged`;
}

/** "Jan 3 – Jun 3", "Evergreen", or whichever half is known. */
function describePeriod(program: ProgramView): string {
  if (program.evergreen) return "Evergreen";
  if (program.started_on && program.ends_on) {
    return `${formatDay(program.started_on)} – ${formatDay(program.ends_on)}`;
  }
  if (program.ends_on) return `Ends ${formatDay(program.ends_on)}`;
  if (program.started_on) return `Since ${formatDay(program.started_on)}`;
  return "No dates set";
}

function ProgramCard({
  program,
  today,
  goals,
}: {
  program: ProgramView;
  today: string;
  goals: { id: string; title: string }[];
}) {
  const idle =
    program.status === "active" &&
    (program.idleDays === null || program.idleDays >= IDLE_AFTER_DAYS);

  // Still marked active with its end date behind it. The status is stale
  // rather than wrong, and saying so is more useful than counting idle days
  // against a program that finished.
  const overrun =
    program.status === "active" && program.ends_on !== null && !program.evergreen
      ? Math.max(0, daysBetween(program.ends_on, today))
      : null;

  return (
    <details className="card group">
      {/* Collapsed, the summary still carries the two things worth scanning:
          what it cost and how long since you showed up. */}
      <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3.5 marker:hidden">
        <svg
          viewBox="0 0 24 24"
          className="mt-1 h-3.5 w-3.5 shrink-0 text-muted transition-transform group-open:rotate-90"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M9 5l7 7-7 7" />
        </svg>

        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-medium leading-snug text-pretty">
            {program.name}
          </span>
          <span
            className={`mt-0.5 block text-[13px] ${idle || overrun !== null ? "font-medium text-foreground" : "text-muted"}`}
          >
            {program.provider ? `${program.provider} · ` : ""}
            {summarise(program, overrun)}
          </span>
        </span>

        <span className="shrink-0 text-sm tabular-nums text-muted">
          {program.cost !== null ? formatMoney(program.cost) : costTierLabel(program.cost_tier)}
        </span>
      </summary>

      <div className="border-t border-hairline px-4 py-3">
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <div className="flex gap-1.5">
            <dt className="sr-only">Commitment</dt>
            <dd>{CADENCE_LABEL[program.cadence]}</dd>
          </div>
          {program.commitment ? <dd>{program.commitment}</dd> : null}
          <dd>{describePeriod(program)}</dd>
        </dl>

        {program.lastEngagedOn !== null ? (
          <p className={`mt-2 text-xs ${idle ? "text-danger" : "text-muted"}`}>
            Last session {formatDay(program.lastEngagedOn)} · {program.engagements} total
          </p>
        ) : null}

        {!program.goalTitle ? (
          <p className="mt-1.5 text-xs text-danger text-pretty">
            Not attached to any goal — what is it for?
          </p>
        ) : null}

        <div className="mt-2.5">
          <ProgramGoalSelect programId={program.id} goalId={program.goal_id} goals={goals} />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <form action={logProgramEngagement.bind(null, program.id, today)} className="flex-1">
            <button
              type="submit"
              className="pressable min-h-12 w-full rounded-2xl bg-accent text-[15px] font-semibold text-accent-fg"
            >
              I showed up today
            </button>
          </form>
          {program.url ? (
            <Link
              href={program.url}
              target="_blank"
              rel="noreferrer noopener"
              className="pressable flex min-h-12 items-center rounded-2xl bg-surface-sunk px-5 text-[15px] font-medium"
            >
              Open
            </Link>
          ) : null}
        </div>

        <div className="mt-2">
          <Sheet
            title={program.name}
            triggerClassName="pressable min-h-11 text-[15px] font-medium text-accent"
            trigger="Edit"
          >
            <div className="space-y-3 pb-2">
              <ProgramForm goals={goals} program={program} />
              <form action={deleteProgram.bind(null, program.id)}>
                <ConfirmButton
                  data-sheet-close
                  className="pressable min-h-12 w-full rounded-2xl bg-surface-sunk text-[15px] font-medium text-danger"
                >
                  Remove program
                </ConfirmButton>
              </form>
            </div>
          </Sheet>
        </div>
      </div>
    </details>
  );
}
