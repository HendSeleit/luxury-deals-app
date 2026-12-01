export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.PI_TESTNET_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "PI_TESTNET_API_KEY is missing in Vercel" });
  }

  const { recipient, amount = "0.01", memo = "Testnet A2U" } = req.body || {};
  if (!recipient || !recipient.startsWith("G")) {
    return res.status(400).json({ error: "Valid recipient wallet address (G...) is required" });
  }

  const headers = {
    "Authorization": `Key ${apiKey}`,
    "Content-Type": "application/json",
  };

  try {
    const createRes = await fetch("https://api.minepi.com/v2/payments", {
      method: "POST",
      headers,
      body: JSON.stringify({
        payment: {
          amount: String(amount),
          memo,
          metadata: { env: "staging-a2u" },
          uid: recipient,
          recipient,
        },
      }),
    });

    const createData = await createRes.json();
    if (!createRes.ok) {
      return res.status(createRes.status).json({ step: "create", details: createData });
    }

    const paymentId = createData?.identifier;
    const completeRes = await fetch(`https://api.minepi.com/v2/payments/${paymentId}/complete`, {
      method: "POST",
      headers,
      body: JSON.stringify({ txid: createData?.transaction?.txid || "" }),
    });

    const completeData = await completeRes.json();
    if (!completeRes.ok) {
      return res.status(completeRes.status).json({ step: "complete", paymentId, details: completeData });
    }

    return res.status(200).json({ success: true, recipient, paymentId, result: completeData });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
