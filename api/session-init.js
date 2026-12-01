import crypto from "crypto";

globalThis.__PI_LOGIN_SESSIONS__ = globalThis.__PI_LOGIN_SESSIONS__ || new Map();

export default function handler(req, res) {
    if (req.method !== "POST" && req.method !== "GET") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const sessionId = crypto.randomBytes(16).toString("hex");
    globalThis.__PI_LOGIN_SESSIONS__.set(sessionId, {
        authenticated: false,
        user: null,
        createdAt: Date.now()
    });

    return res.status(200).json({ sessionId });
}
