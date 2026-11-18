import { LIBRARY } from "./vault-data";

// Isolated sender for THIS offer only: tagged so it never mixes with other Brevo projects.
const SITE = "https://arktrix-media-revival.lovable.app";
const TAG = "realifestation-delivery";
const SENDER = { name: "Realifestation", email: "jairhussain4@gmail.com" };

export type Plan = "starter" | "manifester" | "library";
const TIER: Record<Plan, number> = { starter: 1, manifester: 2, library: 3 };

/** Decide the plan from the Hotmart product/price; null = not this offer, send nothing. */
export function planFor(productName: string, price: number): Plan | null {
  const n = productName.toLowerCase();
  if (n.includes("ancestral library") || n.includes("3 books")) return "library";
  if (n.includes("manifester") || n.includes("2 books")) return "manifester";
  if (n.includes("realifestation") || n.includes("create your reality")) return "starter";
  if (Math.round(price) === 99) return "library";
  if (Math.round(price) === 79) return "manifester";
  if (Math.round(price) === 39) return "starter";
  return null;
}

export function filesFor(plan: Plan) {
  return LIBRARY.filter((b) => b.tier <= TIER[plan]);
}

// Same transaction -> same UUID, so Brevo drops any repeated send of the same order.
async function txUuid(tx: string) {
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("rfx:" + tx)))].slice(0, 16);
  h[6] = (h[6]! & 0x0f) | 0x50; h[8] = (h[8]! & 0x3f) | 0x80;
  const x = h.map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

export async function sendDeliveryEmail(opts: { email: string; name: string; plan: Plan; tx: string }) {
  const lov = process.env["LOVABLE_API_KEY"], key = process.env["BREVO_API_KEY"];
  if (!lov || !key) throw new Error("Brevo not configured");
  const books = filesFor(opts.plan);
  const vault = `${SITE}/vault?plan=${opts.plan}`;
  const first = (opts.name.split(" ")[0] || "there").replace(/[<>&"]/g, "");
  const list = books.map((b) => `<li style="margin:6px 0"><a href="${SITE}/downloads/${b.file}" style="color:#c9a24a">${b.title}</a></li>`).join("");
  const html = `<div style="background:#0b0a14;padding:32px;font-family:Georgia,serif;color:#eee">
<div style="max-width:560px;margin:auto;background:#15121f;border:1px solid #3a2f52;border-radius:12px;padding:28px">
<h1 style="color:#c9a24a;font-size:24px;margin:0 0 12px">Welcome to Realifestation, ${first} ✨</h1>
<p>Your order is confirmed. Your books are attached to this email as PDFs, and you can also download them anytime below.</p>
<p style="text-align:center;margin:26px 0"><a href="${vault}" style="background:#c9a24a;color:#15121f;padding:14px 26px;border-radius:8px;text-decoration:none;font-weight:bold">Open The Coven Vault (Web App)</a></p>
<p><b>Your library:</b></p><ul>${list}</ul>
<p style="font-size:13px;color:#aaa">Save this email — the Vault link is your access. Order: ${opts.tx}</p>
</div></div>`;
  const res = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${lov}`, "X-Connection-Api-Key": key },
    body: JSON.stringify({
      sender: SENDER,
      to: [{ email: opts.email, name: opts.name || undefined }],
      subject: "Your Realifestation books + Coven Vault access",
      htmlContent: html,
      attachment: books.map((b) => ({ url: `${SITE}/downloads/${b.file}`, name: b.file })),
      tags: [TAG, `plan-${opts.plan}`],
      headers: { "X-Mailin-custom": `tx:${opts.tx}`, "idempotencyKey": await txUuid(opts.tx) },
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
  return res.status;
}
