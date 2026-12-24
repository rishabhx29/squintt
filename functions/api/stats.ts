interface Env {
  DB: D1Database;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const db = context.env.DB;
    const todayPrefix = new Date().toISOString().slice(0, 10);

    const [
      visitsRow,
      roundsRow,
      dailyRow,
      endlessRow,
      sharesRow,
      modesResult,
      gamesResult,
    ] = await Promise.all([
      db
        .prepare(
          `SELECT
             COUNT(*) AS totalVisits,
             COUNT(DISTINCT visitor_id) AS uniqueVisitors,
             SUM(CASE WHEN created_at >= ?1 THEN 1 ELSE 0 END) AS todayVisits
           FROM events WHERE type = 'visit'`
        )
        .bind(todayPrefix)
        .first<{ totalVisits: number; uniqueVisitors: number; todayVisits: number | null }>(),
      db
        .prepare(
          `SELECT
             COUNT(*) AS totalRounds,
             SUM(CASE WHEN created_at >= ?1 THEN 1 ELSE 0 END) AS todayRounds,
             ROUND(AVG(accuracy), 1) AS avgRoundAccuracy
           FROM events WHERE type = 'round'`
        )
        .bind(todayPrefix)
        .first<{ totalRounds: number; todayRounds: number | null; avgRoundAccuracy: number | null }>(),
      db
        .prepare(
          `SELECT
             COUNT(*) AS dailyCompletions,
             ROUND(AVG(accuracy), 1) AS avgDailyAccuracy
           FROM events WHERE type = 'daily_complete'`
        )
        .first<{ dailyCompletions: number; avgDailyAccuracy: number | null }>(),
      db
        .prepare(
          `SELECT
             COUNT(*) AS endlessRuns,
             MAX(streak) AS recordEndlessStreak
           FROM events WHERE type = 'endless_end'`
        )
        .first<{ endlessRuns: number; recordEndlessStreak: number | null }>(),
      db
        .prepare(`SELECT COUNT(*) AS totalShares FROM events WHERE type = 'share'`)
        .first<{ totalShares: number }>(),
      db
        .prepare(
          `SELECT mode, COUNT(*) AS rounds
           FROM events WHERE type = 'round' AND mode IS NOT NULL
           GROUP BY mode`
        )
        .all<{ mode: string; rounds: number }>(),
      db
        .prepare(
          `SELECT
             game_id AS gameId,
             COUNT(*) AS plays,
             ROUND(AVG(accuracy), 1) AS avgAccuracy
           FROM events
           WHERE type = 'round' AND game_id IS NOT NULL
           GROUP BY game_id
           ORDER BY plays DESC`
        )
        .all<{ gameId: string; plays: number; avgAccuracy: number }>(),
    ]);

    const payload = {
      updatedAt: new Date().toISOString(),
      totalVisits: visitsRow?.totalVisits ?? 0,
      uniqueVisitors: visitsRow?.uniqueVisitors ?? 0,
      todayVisits: visitsRow?.todayVisits ?? 0,
      totalRounds: roundsRow?.totalRounds ?? 0,
      todayRounds: roundsRow?.todayRounds ?? 0,
      avgRoundAccuracy: roundsRow?.avgRoundAccuracy ?? 0,
      dailyCompletions: dailyRow?.dailyCompletions ?? 0,
      avgDailyAccuracy: dailyRow?.avgDailyAccuracy ?? 0,
      endlessRuns: endlessRow?.endlessRuns ?? 0,
      recordEndlessStreak: endlessRow?.recordEndlessStreak ?? 0,
      totalShares: sharesRow?.totalShares ?? 0,
      modes: Object.fromEntries((modesResult.results ?? []).map((r) => [r.mode, r.rounds])),
      games: gamesResult.results ?? [],
    };

    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'failed to load stats', detail: String(err) }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
