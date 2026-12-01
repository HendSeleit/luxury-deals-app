export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.PI_TESTNET_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "PI_TESTNET_API_KEY is missing in Vercel" });
  }

  const { uid, recipient, amount = "0.01", memo = "Luxury Deals A2U Test" } = req.body || {};

  if (!uid || !String(uid).trim()) {
    return res.status(400).json({
      error: "Pi user uid is required (do not put a G... wallet address as uid)",
    });
  }

  const cleanUid = String(uid).trim();
  const numericAmount = Number(amount);

  if (Number.isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: "Valid positive amount is required" });
  }

  const paymentBody = {
    payment: {
      amount: numericAmount,
      memo: String(memo).trim() || "Luxury Deals A2U Test",
      metadata: {
        app: "luxury-deals-app",
        env: "testnet-a2u",
      },
      uid: cleanUid,
    },
  };

  if (recipient && String(recipient).trim().startsWith("G")) {
    paymentBody.payment.metadata.recipientWallet = String(recipient).trim();
  }

  const headers = {
    Authorization: `Key ${apiKey}`,
    "Content-Type": "application/json",
  };

  try {
    const createRes = await fetch("https://api.minepi.com/v2/payments", {
      method: "POST",
      headers,
      body: JSON.stringify(paymentBody),
    });

    const createData = await createRes.json().catch(() => ({}));
    if (!createRes.ok) {
      return res.status(createRes.status).json({
        step: "create",
        sentUid: cleanUid,
        details: createData,
      });
    }

    const paymentId = createData?.identifier;
    if (!paymentId) {
      return res.status(500).json({
        step: "create",
        error: "Missing payment identifier from Pi API",
        details: createData,
      });
    }

    const completeRes = await fetch(
      `https://api.minepi.com/v2/payments/${paymentId}/complete`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ txid: createData?.transaction?.txid || "" }),
      }
    );

    const completeData = await completeRes.json().catch(() => ({}));
    if (!completeRes.ok) {
      return res.status(completeRes.status).json({
        step: "complete",
        paymentId,
        details: completeData,
      });
    }

    return res.status(200).json({
      success: true,
      uid: cleanUid,
      paymentId,
      result: completeData,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
