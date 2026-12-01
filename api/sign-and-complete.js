import * as StellarSdk from "stellar-sdk";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.PI_TESTNET_API_KEY;
  const walletSecret = process.env.PI_WALLET_SECRET;
  const horizonUrl = process.env.PI_TESTNET_HORIZON_URL || "https://api.testnet.minepi.com";
  const txFee = process.env.PI_TESTNET_BASE_FEE || "100000";

  if (!apiKey || !walletSecret) {
    return res.status(500).json({
      error: "تأكدي من وجود PI_TESTNET_API_KEY و PI_WALLET_SECRET في إعدادات Vercel",
    });
  }

  const { paymentId, destination, amount = "0.01", memo = "Luxury Deals Testnet" } = req.body || {};

  if (!destination) {
    return res.status(400).json({ error: "عنوان المحفظة المستلمة (destination) مطلوب" });
  }

  try {
    const server = new StellarSdk.Horizon.Server(horizonUrl);
    const sourceKeypair = StellarSdk.Keypair.fromSecret(walletSecret);
    const sourceAccount = await server.loadAccount(sourceKeypair.publicKey());

    const tx = new StellarSdk.TransactionBuilder(sourceAccount, {
      fee: txFee,
      networkPassphrase: "Pi Testnet",
    })
      .addOperation(
        StellarSdk.Operation.payment({
          destination,
          asset: StellarSdk.Asset.native(),
          amount: String(amount),
        })
      )
      .addMemo(StellarSdk.Memo.text(String(memo).slice(0, 28)))
      .setTimeout(30)
      .build();

    tx.sign(sourceKeypair);
    const submitResult = await server.submitTransaction(tx);
    const txid = submitResult.hash;

    if (paymentId) {
      const completeRes = await fetch(
        `https://api.minepi.com/v2/payments/${paymentId}/complete`,
        {
          method: "POST",
          headers: {
            Authorization: `Key ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ txid }),
        }
      );
      const completeData = await completeRes.json().catch(() => ({}));
      return res.status(completeRes.status).json({
        success: completeRes.ok,
        txid,
        complete: completeData,
      });
    }

    return res.status(200).json({
      success: true,
      from: sourceKeypair.publicKey(),
      txid,
    });
  } catch (error) {
    return res.status(500).json({
      error: error?.response?.data || error?.message || String(error),
    });
  }
}
