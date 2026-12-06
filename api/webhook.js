export default async function handler(req, res) {
  const VERIFY = process.env.VERIFY_TOKEN;
  const TOKEN = process.env.WA_TOKEN;
  const PHONE_ID = process.env.PHONE_NUMBER_ID;

  if (req.method === "GET") {
    const { "hub.mode": mode, "hub.verify_token": t, "hub.challenge": c } = req.query;
    if (mode === "subscribe" && t === VERIFY) return res.status(200).send(c);
    return res.status(403).end();
  }

  if (req.method === "POST") {
    const msg = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (msg) {
      await fetch(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: msg.from,
          text: { body: "أهلاً بك في Branzar 👋 كيف أساعدك؟" },
        }),
      });
    }
    return res.status(200).end();
  }
  res.status(405).end();
}
