import type { Config } from "@netlify/functions";
import type Stripe from "stripe";
import { describeError, getPlanPrices, isPlanKey, json, stripe } from "../lib/stripe.ts";

const CHECKOUT_LOCALES = new Set(["it", "en", "es", "de", "fr"]);

/**
 * POST /api/checkout  { plan: "basic", locale: "it" }  →  { url }
 *
 * Creates a Stripe-hosted Checkout Session. The browser only sends the plan
 * name: the price and amount are looked up server-side, so they can't be
 * tampered with. Card data never touches this site.
 */
export default async (req: Request) => {
  // Reject cross-site form posts: the page always sends JSON from the same origin.
  const requestOrigin = new URL(req.url).origin;
  const origin = req.headers.get("origin");
  if (origin && origin !== requestOrigin) {
    return json({ error: "forbidden" }, 403);
  }
  if (!req.headers.get("content-type")?.includes("application/json")) {
    return json({ error: "unsupported_media_type" }, 415);
  }

  let body: { plan?: unknown; locale?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  if (!isPlanKey(body.plan)) {
    return json({ error: "unknown_plan" }, 400);
  }
  const plan = body.plan;
  const locale = (
    typeof body.locale === "string" && CHECKOUT_LOCALES.has(body.locale) ? body.locale : "auto"
  ) as Stripe.Checkout.SessionCreateParams.Locale;

  try {
    const price = (await getPlanPrices()).get(plan);
    if (!price) {
      return json({ error: "plan_unavailable" }, 404);
    }

    const isSubscription = price.type === "recurring";
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: isSubscription ? "subscription" : "payment",
      line_items: [{ price: price.id, quantity: 1 }],
      success_url: `${requestOrigin}/grazie.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${requestOrigin}/?checkout=annullato#servizi`,
      locale,
      allow_promotion_codes: true,
      billing_address_collection: "required",
      phone_number_collection: { enabled: true },
      tax_id_collection: { enabled: true },
      metadata: { plan },
      ...(isSubscription
        ? { subscription_data: { metadata: { plan } } }
        : { customer_creation: "always", invoice_creation: { enabled: true }, payment_intent_data: { metadata: { plan } } }),
    };

    const session = await stripe().checkout.sessions.create(params);
    return json({ url: session.url }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    console.error("checkout: failed to create session", describeError(error));
    return json({ error: "checkout_failed" }, 502);
  }
};

export const config: Config = {
  path: "/api/checkout",
  method: "POST",
  // Basic abuse protection: max 10 sessions per minute per IP.
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
