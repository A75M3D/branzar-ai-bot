/** Sends a text message through the official WhatsApp Cloud API. Returns the outgoing wamid. */
export async function sendText(to: string, body: string): Promise<string> {
  const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
  if (!WHATSAPP_PHONE_NUMBER_ID || !/^\d{5,30}$/.test(WHATSAPP_PHONE_NUMBER_ID)) {
    throw new Error('WHATSAPP_PHONE_NUMBER_ID is missing or invalid')
  }
  const WHATSAPP_TOKEN = Deno.env.get("WHATSAPP_TOKEN");
  if (!WHATSAPP_TOKEN) throw new Error("WHATSAPP_TOKEN is not set");
  const version = Deno.env.get('GRAPH_API_VERSION') ?? 'v27.0'
  if (!/^v\d+\.\d+$/.test(version)) throw new Error('GRAPH_API_VERSION must look like v27.0')
  const res = await fetch('https://graph.facebook.com/' + version + '/' + WHATSAPP_PHONE_NUMBER_ID + '/messages', {
    method: 'POST',
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error('WhatsApp send ' + res.status + ': ' + (await res.text()).slice(0, 300))
  const json = await res.json()
  const wamid = json?.messages?.[0]?.id
  if (typeof wamid !== 'string' || !wamid.startsWith('wamid.')) {
    throw new Error('WhatsApp response did not include a message id; delivery outcome is unknown')
  }
  return wamid
}
