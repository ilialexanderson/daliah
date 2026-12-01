// Cloudflare Worker: serves the static site (assets) and handles the contact form at POST /api/contact.
// The form email goes out through Resend. Secrets (set per Cloudflare project, never in git):
//   RESEND_API_KEY  required
//   MAIL_TO         optional, default hello@daliah.ba
//   MAIL_FROM       optional, default "daliah site <form@daliah.ba>" (the domain must be verified in Resend)
const ORIGINS = ["https://www.daliah.ba", "https://daliah.ba", "https://staging.daliah.ba"];
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const clean = (s, max) => String(s ?? "").replace(/\r/g, "").trim().slice(0, max);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/contact") return env.ASSETS.fetch(req);
    if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
    const origin = req.headers.get("origin");
    if (origin && !ORIGINS.includes(origin) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return json({ ok: false, error: "origin" }, 403);

    let body;
    try { body = await req.json(); } catch { return json({ ok: false, error: "bad" }, 400); }
    if (clean(body.website, 200)) return json({ ok: true }); // honeypot: bots fill it, people never see it
    const name = clean(body.name, 100).replace(/\n/g, " "), email = clean(body.email, 200), message = clean(body.message, 5000);
    if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ ok: false, error: "invalid" }, 400);
    if (!env.RESEND_API_KEY) return json({ ok: false, error: "not-configured" }, 503);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM || "daliah site <form@daliah.ba>",
        to: [env.MAIL_TO || "hello@daliah.ba"],
        reply_to: email,
        subject: `Nova poruka s sajta: ${name}`,
        text: `Ime: ${name}\nEmail: ${email}\n\n${message}\n`,
      }),
    });
    if (!res.ok) { console.log("resend", res.status, await res.text()); return json({ ok: false, error: "send" }, 502); }
    return json({ ok: true });
  },
};
