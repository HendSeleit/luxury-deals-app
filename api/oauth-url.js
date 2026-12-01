import crypto from "crypto";

globalThis.__PI_OAUTH_STATES__ = globalThis.__PI_OAUTH_STATES__ || new Map();

export default function handler(req, res) {
    const clientId = process.env.PI_CLIENT_ID;
    if (!clientId) {
        return res.status(500).json({ error: "Missing PI_CLIENT_ID environment variable" });
    }

    const protocol = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers.host;
    const redirectUri = `${protocol}://${host}/api/oauth-callback`;
    const state = crypto.randomUUID();

    globalThis.__PI_OAUTH_STATES__.set(state, {
        authenticated: false,
        user: null,
        createdAt: Date.now()
    });

    const params = new URLSearchParams({
        response_type: "token",
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: "username payments",
        state
    });

    const authorizeUrl = `https://accounts.pinet.com/oauth/authorize?${params.toString()}`;
    return res.status(200).json({ authorizeUrl, state });
}
