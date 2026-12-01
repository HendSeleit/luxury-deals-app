globalThis.__PI_OAUTH_STATES__ = globalThis.__PI_OAUTH_STATES__ || new Map();

async function verifyAndSave(accessToken, state) {
    if (!accessToken) return null;

    const piRes = await fetch("https://api.minepi.com/v2/me", {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!piRes.ok) return null;

    const userData = await piRes.json();
    const userPayload = {
        uid: userData.uid,
        username: userData.username
    };

    if (state) {
        globalThis.__PI_OAUTH_STATES__.set(state, {
            authenticated: true,
            user: userPayload,
            updatedAt: Date.now()
        });
    }

    return userPayload;
}

export default async function handler(req, res) {
    if (req.method === "POST") {
        const { accessToken, state } = req.body || {};
        const user = await verifyAndSave(accessToken, state);
        if (!user) {
            return res.status(401).json({ error: "Verification failed" });
        }
        return res.status(200).json({ authenticated: true, user });
    }

    const queryToken = req.query?.access_token || req.query?.token || "";
    const queryState = req.query?.state || "";

    let verifiedUser = null;
    if (queryToken) {
        verifiedUser = await verifyAndSave(queryToken, queryState);
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pi Sign-in Callback</title>
    <style>
        body {
            background: #10051d;
            color: #ffffff;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            padding: 20px;
            text-align: center;
        }
        .box {
            background: #1a092e;
            border: 1px solid rgba(212, 166, 74, 0.35);
            border-radius: 14px;
            padding: 28px;
            max-width: 400px;
            width: 100%;
        }
        h2 { color: #d4a64a; margin-bottom: 10px; }
        p { color: #c8bdd6; line-height: 1.5; }
    </style>
</head>
<body>
    <div class="box">
        <h2 id="title">${verifiedUser ? `Signed in as @${verifiedUser.username}` : "Completing Pi Sign-in..."}</h2>
        <p id="desc">${verifiedUser ? "You can return to your browser window now." : "Processing your authorization token..."}</p>
    </div>
    <script>
        (async () => {
            const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
            const searchParams = new URLSearchParams(window.location.search);
            const accessToken = hashParams.get("access_token") || searchParams.get("access_token") || "";
            const state = searchParams.get("state") || hashParams.get("state") || "";

            if (accessToken) {
                try {
                    const resp = await fetch("/api/oauth-callback", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ accessToken, state })
                    });
                    if (resp.ok) {
                        const data = await resp.json();
                        if (data.user && data.user.username) {
                            document.getElementById("title").textContent = "Signed in as @" + data.user.username;
                            document.getElementById("desc").textContent = "Authorization complete. Your browser session is now active.";
                        }
                    }
                } catch (e) {
                    console.error(e);
                }
            }
        })();
    </script>
</body>
</html>`);
}
