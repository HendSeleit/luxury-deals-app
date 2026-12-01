globalThis.__PI_LOGIN_SESSIONS__ = globalThis.__PI_LOGIN_SESSIONS__ || new Map();

async function writeAuthenticatedSession(sessionId, userPayload) {
    const record = {
        authenticated: true,
        user: userPayload,
        updatedAt: Date.now()
    };
    globalThis.__PI_LOGIN_SESSIONS__.set(sessionId, record);

    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (url && token) {
        await fetch(`${url}/set/pi_session:${sessionId}/${encodeURIComponent(JSON.stringify(record))}/ex/600`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }
        }).catch(() => {});
    }
}

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const { accessToken, sessionId } = req.body || {};
    if (!accessToken) {
        return res.status(400).json({ error: "Missing accessToken" });
    }

    try {
        const piResponse = await fetch("https://api.minepi.com/v2/me", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        if (!piResponse.ok) {
            return res.status(401).json({ error: "Invalid Pi access token" });
        }

        const userData = await piResponse.json();
        const userPayload = {
            uid: userData.uid,
            username: userData.username
        };

        if (sessionId) {
            await writeAuthenticatedSession(sessionId, userPayload);
        }

        return res.status(200).json({
            authenticated: true,
            ...userPayload
        });
    } catch (error) {
        console.error("Pi Sign-in Verification Error:", error);
        return res.status(500).json({ error: "Server verification failed" });
    }
}
