// Netlify Function: valida o token do Cloudflare Turnstile
// Configure a env var TURNSTILE_SECRET no painel da Netlify
// Site settings → Environment variables → Add → TURNSTILE_SECRET = sua secret key (0x4AAAAA...)

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { token } = JSON.parse(event.body || "{}");
    if (!token) {
      return { statusCode: 400, body: JSON.stringify({ success: false, error: "missing-token" }) };
    }

    const secret = process.env.TURNSTILE_SECRET;
    if (!secret) {
      return { statusCode: 500, body: JSON.stringify({ success: false, error: "missing-secret" }) };
    }

    const ip =
      event.headers["x-nf-client-connection-ip"] ||
      (event.headers["x-forwarded-for"] || "").split(",")[0].trim();

    const form = new URLSearchParams();
    form.append("secret", secret);
    form.append("response", token);
    if (ip) form.append("remoteip", ip);

    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
    });
    const data = await r.json();

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ success: !!data.success, errors: data["error-codes"] || [] }),
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ success: false, error: "server-error" }) };
  }
};
