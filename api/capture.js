// Test rig: logs incoming webhook requests (headers + raw body, base64) so they can be read from runtime logs.
module.exports = async function handler(req, res) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks)
  // Query: keep names and values, but never log the one-time install code itself (length only).
  const url = new URL(req.url, "https://capture.invalid")
  const query = {}
  for (const [k, v] of url.searchParams) query[k] = k === "code" ? `<len ${v.length}>` : v
  const line = { t: new Date().toISOString(), method: req.method, path: url.pathname, query, headers: req.headers, bytes: raw.length, b64: raw.toString("base64") }
  const text = JSON.stringify(line)
  // Runtime logs cut long lines, so split into parts.
  const id = Math.random().toString(36).slice(2, 8)
  const size = 3000
  const parts = Math.ceil(text.length / size)
  for (let i = 0; i < parts; i++) console.log(`CAP ${id} ${i + 1}/${parts} ${text.slice(i * size, (i + 1) * size)}`)
  // Integration install: Vercel sends the browser here with `next`; going on to it finishes the install.
  const next = url.searchParams.get("next")
  if (req.method === "GET" && next && next.startsWith("https://vercel.com/")) {
    res.statusCode = 302
    res.setHeader("location", next)
    res.end()
    return
  }
  res.statusCode = 200
  res.setHeader("content-type", "application/json")
  res.end(JSON.stringify({ ok: true, id, bytes: raw.length }))
}
module.exports.config = { api: { bodyParser: false } }
// build 16: touched for the incident check
