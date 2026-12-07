import { NextResponse, type NextRequest } from "next/server";

import {
  getAvoidanceBoard,
  getCategories,
  getEvidence,
  getHabits,
  getMacroStages,
  getPrograms,
  getPyramid,
  getToday,
  getUniversalGoals,
} from "@/lib/queries";
import { getScoreboard } from "@/lib/scoreboard";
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
    const [
      pyramid,
      universal,
      today,
      habits,
      evidence,
      avoidance,
      categories,
      stages,
      programs,
      board,
    ] = await Promise.all([
      getPyramid(timeZone),
      getUniversalGoals(),
      getToday(timeZone),
      getHabits(timeZone),
      getEvidence(timeZone),
      getAvoidanceBoard(),
      getCategories(),
      getMacroStages(),
      getPrograms(timeZone),
      getScoreboard(timeZone),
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
      ms: Date.now() - startedAt,
      counts: {
        goalsInFocus: pyramid.length,
        steps: pyramid.reduce((sum, macro) => sum + macro.children.length, 0),
        directions: universal.length,
        floor: today.atomic.length,
        habits: habits.length,
        chosenToday: today.committed.length + today.closed.length,
        recentWins: evidence.length,
        winsAllTime: board.wins,
        run: board.momentum.run,
        parked: avoidance.items.length,
        lifeAreas: categories.length,
        dreams: stages.dreams.length,
        shelved: stages.shelved.length,
        programs: programs.programs.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, ms: Date.now() - startedAt, error: (error as Error).message },
      { status: 500 },
    );
  }
}
