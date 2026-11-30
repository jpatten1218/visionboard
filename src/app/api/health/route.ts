import { NextResponse, type NextRequest } from "next/server";

import { todayIn } from "@/lib/dates";
import {
  getAvoidanceBoard,
  getCategories,
  getEvidence,
  getMacroStages,
  getPrograms,
  getPyramid,
  getToday,
  getUniversalGoals,
  getWeek,
} from "@/lib/queries";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * Exercises every read path and reports counts only — never row contents.
 * Useful for confirming a deploy can actually reach Supabase.
 *
 * It writes and deletes a probe row, so it is not left open: it answers only
 * when HEALTH_CHECK_KEY is set and presented as `?key=`. Without the key
 * configured the route does not exist.
 */
export async function GET(request: NextRequest) {
  const key = process.env.HEALTH_CHECK_KEY;
  const presented = request.nextUrl.searchParams.get("key");

  // 404 rather than 401: a caller without the key learns nothing, not even
  // that this route exists.
  if (!key || presented !== key) {
    return new NextResponse("Not found", { status: 404 });
  }

  const startedAt = Date.now();
  const timeZone = "America/Chicago";

  try {
    const [pyramid, universal, today, evidence, avoidance, week, categories, stages, programs] =
      await Promise.all([
        getPyramid(timeZone),
        getUniversalGoals(),
        getToday(timeZone),
        getEvidence(timeZone),
        getAvoidanceBoard(),
        getWeek(timeZone),
        getCategories(),
        getMacroStages(),
        getPrograms(timeZone),
      ]);

    // A trivial write-then-delete, so the report covers more than reads.
    const db = supabaseAdmin();
    const { data: probe, error: writeError } = await db
      .from("goals")
      .insert({ tier: "mini", title: "health check probe" })
      .select("id")
      .single();
    if (writeError) throw new Error(`write failed: ${writeError.message}`);
    const { error: deleteError } = await db.from("goals").delete().eq("id", probe!.id);
    if (deleteError) throw new Error(`cleanup failed: ${deleteError.message}`);

    return NextResponse.json({
      ok: true,
      elapsedMs: Date.now() - startedAt,
      today: todayIn(timeZone),
      reads: {
        macroGoalsInFocus: pyramid.length,
        dreams: stages.dreams.length,
        shelved: stages.shelved.length,
        blocked: pyramid.filter((macro) => macro.blocked_by).length,
        microGoals: pyramid.reduce((n, macro) => n + macro.children.length, 0),
        miniGoals: pyramid.reduce(
          (n, macro) => n + macro.children.reduce((m, micro) => m + micro.children.length, 0),
          0,
        ),
        universalGoals: universal.length,
        categories: categories.map((category) => category.name),
        atomicHabits: today.atomic.length,
        committedToday: today.committed.length,
        carriedOver: today.carried.length,
        movedToday: today.movedToday.length,
        pullCandidates: Object.fromEntries(
          today.candidates.map((group) => [group.key, group.goals.length]),
        ),
        evidenceEntries: evidence.length,
        programs: programs.programs.length,
        programsIdle: programs.idleCount,
        invested: programs.totalInvested,
        parkedIdeas: avoidance.items.length,
        promotionCredits: avoidance.creditsAvailable,
        weekStart: week.weekStart,
        consistencyPct: week.consistencyPct,
      },
      write: "insert and delete succeeded",
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, elapsedMs: Date.now() - startedAt, error: (error as Error).message },
      { status: 500 },
    );
  }
}
