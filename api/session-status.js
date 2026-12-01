globalThis.__PI_LOGIN_SESSIONS__ = globalThis.__PI_LOGIN_SESSIONS__ || new Map();

export default function handler(req, res) {
    const sessionId = req.query?.sessionId;
    if (!sessionId) {
        return res.status(400).json({ error: "Missing sessionId" });
    }

    const session = globalThis.__PI_LOGIN_SESSIONS__.get(sessionId);
    if (!session) {
        return res.status(200).json({ authenticated: false, user: null });
    }

    return res.status(200).json({
        authenticated: Boolean(session.authenticated),
        user: session.user || null
    });
}
