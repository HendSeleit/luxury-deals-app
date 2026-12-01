globalThis.__PI_LOGIN_SESSIONS__ = globalThis.__PI_LOGIN_SESSIONS__ || new Map();

async function readSession(sessionId) {
    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

    if (url && token) {
        try {
            const resp = await fetch(`${url}/get/pi_session:${sessionId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (resp.ok) {
                const json = await resp.json();
                if (json && json.result) {
                    return typeof json.result === "string" ? JSON.parse(json.result) : json.result;
                }
            }
        } catch (_) {}
    }

    return globalThis.__PI_LOGIN_SESSIONS__.get(sessionId) || null;
}

export default async function handler(req, res) {
    const sessionId = req.query?.sessionId;
    if (!sessionId) {
        return res.status(400).json({ error: "Missing sessionId" });
    }

    const session = await readSession(sessionId);
    if (!session) {
        return res.status(200).json({ authenticated: false, user: null });
    }

    return res.status(200).json({
        authenticated: Boolean(session.authenticated),
        user: session.user || null
    });
}
