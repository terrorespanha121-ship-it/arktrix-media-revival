import { createFileRoute } from "@tanstack/react-router";

const PIXEL_ID = "2245443059724772";

async function sha256(v?: string | null) {
  if (!v) return undefined;
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v.trim().toLowerCase()));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function fmt(ms?: number) {
  if (!ms) return null;
  return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
}
function safeEq(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const STATUS: Record<string, string> = {
  PURCHASE_APPROVED: "paid",
  PURCHASE_COMPLETE: "paid",
  PURCHASE_BILLET_PRINTED: "waiting_payment",
  PURCHASE_REFUNDED: "refunded",
  PURCHASE_CHARGEBACK: "chargedback",
  PURCHASE_CANCELED: "refused",
  PURCHASE_PROTEST: "refunded",
};

export const Route = createFileRoute("/api/public/hotmart-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const hottok = process.env["HOTMART_HOTTOK"];
        const got = request.headers.get("x-hotmart-hottok") || "";
        if (!hottok || !safeEq(got, hottok)) return new Response("unauthorized", { status: 401 });

        let body: any;
        try { body = await request.json(); } catch { return new Response("bad json", { status: 400 }); }
        const event: string = body?.event || "";
        const status = STATUS[event];
        if (!status) return Response.json({ ignored: event });

        const d = body.data || {};
        const p = d.purchase || {};
        const buyer = d.buyer || {};
        const product = d.product || {};
        const origin = p.origin || {};
        const tx: string = p.transaction || String(body.id);
        const price = Number(p.price?.value ?? p.full_price?.value ?? 0);
        const currency = p.price?.currency_value || "USD";
        const cents = Math.round(price * 100);

        // xcod carries "fbp|fbc|utm_source|utm_medium|utm_campaign|utm_content|utm_term" from the landing page
        const x = String(origin.xcod || "").split("|");
        const [fbp, fbc, us, um, uc, uco, ut] = x.map((s) => (s ? decodeURIComponent(s) : ""));
        const isTest = false;

        const results: Record<string, unknown> = {};

        // Utmify
        const utmToken = process.env["UTMIFY_API_TOKEN"];
        if (utmToken) {
          const r = await fetch("https://api.utmify.com.br/api-credentials/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-api-token": utmToken },
            body: JSON.stringify({
              orderId: tx,
              platform: "Hotmart",
              paymentMethod: /BILLET/i.test(p.payment?.type || "") ? "boleto" : /PIX/i.test(p.payment?.type || "") ? "pix" : "credit_card",
              status,
              createdAt: fmt(p.order_date || body.creation_date) || fmt(Date.now()),
              approvedDate: status === "paid" ? fmt(p.approved_date || Date.now()) : null,
              refundedAt: status === "refunded" || status === "chargedback" ? fmt(Date.now()) : null,
              customer: {
                name: buyer.name || "", email: buyer.email || "", phone: buyer.checkout_phone || null,
                document: buyer.document || null, country: buyer.address?.country_iso || undefined,
              },
              products: [{ id: String(product.id || ""), name: product.name || "", planId: null, planName: null, quantity: 1, priceInCents: cents }],
              trackingParameters: {
                src: origin.src || null, sck: origin.sck || null,
                utm_source: us || null, utm_medium: um || null, utm_campaign: uc || null,
                utm_content: uco || null, utm_term: ut || null,
              },
              commission: { totalPriceInCents: cents, gatewayFeeInCents: 0, userCommissionInCents: Math.round(Number(d.commissions?.find?.((c: any) => c.source === "PRODUCER")?.value ?? price) * 100), currency },
              isTest,
            }),
          });
          results['utmify'] = r.status;
          if (!r.ok) console.error("utmify", r.status, await r.text());
        }

        // Meta CAPI — Purchase only once per transaction (event_id dedup)
        const capi = process.env["META_CAPI_TOKEN"];
        if (capi && status === "paid") {
          const [first, ...rest] = String(buyer.name || "").split(" ");
          const ud: Record<string, unknown> = {
            em: [await sha256(buyer.email)].filter(Boolean),
            ph: [await sha256(String(buyer.checkout_phone || "").replace(/\D/g, ""))].filter(Boolean),
            fn: [await sha256(first)].filter(Boolean),
            ln: [await sha256(rest.join(" "))].filter(Boolean),
            ct: [await sha256(buyer.address?.city)].filter(Boolean),
            zp: [await sha256(buyer.address?.zipcode)].filter(Boolean),
            country: [await sha256(buyer.address?.country_iso)].filter(Boolean),
            external_id: [await sha256(buyer.email)].filter(Boolean),
          };
          if (fbp) ud['fbp'] = fbp;
          if (fbc) ud['fbc'] = fbc;
          const r = await fetch(`https://graph.facebook.com/v21.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(capi)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              data: [{
                event_name: "Purchase",
                event_time: Math.floor((p.approved_date || Date.now()) / 1000),
                event_id: "purchase_" + tx,
                action_source: "website",
                event_source_url: "https://arktrix-media-revival.lovable.app/",
                user_data: ud,
                custom_data: { currency, value: price, content_name: product.name, content_ids: [String(product.id || "")], content_type: "product", order_id: tx },
              }],
            }),
          });
          results['meta'] = r.status;
          if (!r.ok) console.error("meta capi", r.status, await r.text());
        }

        // Delivery email (Brevo) — only on the approval event so each buyer gets exactly one email
        if (event === "PURCHASE_APPROVED" && buyer.email) {
          const { planFor, sendDeliveryEmail } = await import("@/lib/purchase-email.server");
          const plan = planFor(String(product.name || ""), price);
          if (plan) {
            try { results['email'] = await sendDeliveryEmail({ email: buyer.email, name: buyer.name || "", plan, tx }); }
            catch (e) { console.error("brevo", e); results['email'] = "failed"; }
          } else results['email'] = "skipped_unknown_product";
        }

        return Response.json({ ok: true, event, results });
      },
    },
  },
});
