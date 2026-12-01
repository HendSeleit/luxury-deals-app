globalThis.__PI_OAUTH_STATES__ = globalThis.__PI_OAUTH_STATES__ || new Map();

export default function handler(req, res) {
    const state = req.query?.state || req.query?.sessionId || "";
    if (!state) {
        return res.status(400).json({ error: "Missing state" });
    }

    const record = globalThis.__PI_OAUTH_STATES__.get(state);
    if (!record) {
        return res.status(200).json({ authenticated: false, user: null });
    }

    return res.status(200).json({
        authenticated: Boolean(record.authenticated),
        user: record.user || null
    });
}
