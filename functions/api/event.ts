interface Env {
  DB: D1Database;
}

interface EventPayload {
  type?: string;
  visitorId?: string;
  mode?: string;
  gameId?: string;
  accuracy?: number;
  streak?: number;
}

const ALLOWED_TYPES = new Set(['visit', 'round', 'daily_complete', 'endless_end', 'share']);
const ALLOWED_MODES = new Set(['gauntlet', 'daily', 'endless', 'three-lives', 'speed-run', 'arcade']);

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const body = (await context.request.json()) as EventPayload;
    const type = typeof body.type === 'string' ? body.type : '';
    const visitorId =
      typeof body.visitorId === 'string' && body.visitorId.length >= 4 && body.visitorId.length <= 64
        ? body.visitorId
        : 'anon';

    if (!ALLOWED_TYPES.has(type)) {
      return new Response(JSON.stringify({ ok: false, error: 'invalid type' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const mode = typeof body.mode === 'string' && ALLOWED_MODES.has(body.mode) ? body.mode : null;
    const gameId =
      typeof body.gameId === 'string' && /^[a-z0-9-]{2,32}$/.test(body.gameId) ? body.gameId : null;
    const accuracy =
      typeof body.accuracy === 'number' && Number.isFinite(body.accuracy)
        ? Math.max(0, Math.min(100, Math.round(body.accuracy * 10) / 10))
        : null;
    const streak =
      typeof body.streak === 'number' && Number.isFinite(body.streak)
        ? Math.max(0, Math.min(10000, Math.floor(body.streak)))
        : null;

    await context.env.DB.prepare(
      `INSERT INTO events (type, visitor_id, mode, game_id, accuracy, streak)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
    )
      .bind(type, visitorId, mode, gameId, accuracy, streak)
      .run();

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
