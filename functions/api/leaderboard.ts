interface Env {
  DB: D1Database;
}

const ALLOWED_MODES = new Set(['gauntlet', 'endless', 'three-lives', 'speed-run', 'daily']);

interface LeaderboardRow {
  id: number;
  mode: string;
  player_name: string;
  score: number;
  rounds: number;
  created_at: string;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const db = context.env.DB;
    const url = new URL(context.request.url);
    const mode = url.searchParams.get('mode') ?? 'endless';
    const limit = Math.min(50, Math.max(3, Number(url.searchParams.get('limit') ?? 15)));

    if (!ALLOWED_MODES.has(mode)) {
      return new Response(JSON.stringify({ error: 'invalid mode' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const [entriesRes, countRow] = await Promise.all([
      db
        .prepare(
          `SELECT id, mode, player_name, score, rounds, created_at
           FROM leaderboard
           WHERE mode = ?1
           ORDER BY score DESC, rounds DESC, created_at ASC
           LIMIT ?2`
        )
        .bind(mode, limit)
        .all<LeaderboardRow>(),
      db
        .prepare(`SELECT COUNT(DISTINCT visitor_id) AS totalPlayers, COUNT(*) AS totalEntries FROM leaderboard WHERE mode = ?1`)
        .bind(mode)
        .first<{ totalPlayers: number; totalEntries: number }>(),
    ]);

    return new Response(
      JSON.stringify({
        mode,
        totalPlayers: countRow?.totalPlayers ?? 0,
        totalEntries: countRow?.totalEntries ?? 0,
        entries: (entriesRes.results ?? []).map((r, i) => ({
          rank: i + 1,
          id: r.id,
          name: r.player_name,
          score: r.score,
          rounds: r.rounds,
          createdAt: r.created_at,
        })),
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: 'failed to fetch leaderboard', detail: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const body = (await context.request.json()) as {
      mode?: string;
      name?: string;
      score?: number;
      rounds?: number;
      visitorId?: string;
    };

    const mode = typeof body.mode === 'string' && ALLOWED_MODES.has(body.mode) ? body.mode : '';
    if (!mode) {
      return new Response(JSON.stringify({ ok: false, error: 'invalid mode' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const cleanName = rawName.replace(/[^a-zA-Z0-9 _.-]/g, '').slice(0, 18).trim();
    if (cleanName.length < 2) {
      return new Response(JSON.stringify({ ok: false, error: 'Name must be 2–18 characters' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const score =
      typeof body.score === 'number' && Number.isFinite(body.score) && body.score >= 0 && body.score <= 10000
        ? Math.round(body.score * 10) / 10
        : -1;
    if (score < 0) {
      return new Response(JSON.stringify({ ok: false, error: 'invalid score' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const rounds =
      typeof body.rounds === 'number' && Number.isFinite(body.rounds)
        ? Math.max(0, Math.min(1000, Math.floor(body.rounds)))
        : 0;

    const visitorId =
      typeof body.visitorId === 'string' && body.visitorId.length >= 4 && body.visitorId.length <= 64
        ? body.visitorId
        : 'anon';

    await context.env.DB.prepare(
      `INSERT INTO leaderboard (mode, player_name, score, rounds, visitor_id)
       VALUES (?1, ?2, ?3, ?4, ?5)`
    )
      .bind(mode, cleanName, score, rounds, visitorId)
      .run();

    const rankRow = await context.env.DB.prepare(
      `SELECT COUNT(*) + 1 AS rank FROM leaderboard WHERE mode = ?1 AND score > ?2`
    )
      .bind(mode, score)
      .first<{ rank: number }>();

    return new Response(
      JSON.stringify({ ok: true, rank: rankRow?.rank ?? 1, name: cleanName, score }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'bad request' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
