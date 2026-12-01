export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const { accessToken } = req.body || {};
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
        return res.status(200).json({
            authenticated: true,
            uid: userData.uid,
            username: userData.username
        });
    } catch (error) {
        console.error("Pi Sign-in Verification Error:", error);
        return res.status(500).json({ error: "Server verification failed" });
    }
}
