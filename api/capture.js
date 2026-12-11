// Test rig: logs incoming webhook requests (headers + raw body, base64) so they can be read from runtime logs.
export const config = { api: { bodyParser: false } }

export default async function handler(req, res) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks)
  const line = { t: new Date().toISOString(), method: req.method, headers: req.headers, bytes: raw.length, b64: raw.toString("base64") }
  const text = JSON.stringify(line)
  // Runtime logs cut long lines, so split into parts.
  const id = Math.random().toString(36).slice(2, 8)
  const size = 3000
  const parts = Math.ceil(text.length / size)
  for (let i = 0; i < parts; i++) console.log(`CAP ${id} ${i + 1}/${parts} ${text.slice(i * size, (i + 1) * size)}`)
  res.status(200).json({ ok: true, id, bytes: raw.length })
}
