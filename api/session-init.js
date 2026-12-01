import crypto from "crypto";

globalThis.__PI_LOGIN_SESSIONS__ = globalThis.__PI_LOGIN_SESSIONS__ || new Map();

async function saveSession(sessionId, payload) {
    globalThis.__PI_LOGIN_SESSIONS__.set(sessionId, payload);

    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (url && token) {
        await fetch(`${url}/set/pi_session:${sessionId}/${encodeURIComponent(JSON.stringify(payload))}/ex/600`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }
        }).catch(() => {});
    }
}

export default async function handler(req, res) {
    if (req.method !== "POST" && req.method !== "GET") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const sessionId = crypto.randomBytes(16).toString("hex");
    await saveSession(sessionId, {
        authenticated: false,
        user: null,
        createdAt: Date.now()
    });

    return res.status(200).json({ sessionId });
}
