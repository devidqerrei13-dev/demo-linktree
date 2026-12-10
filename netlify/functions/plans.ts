import type { Config } from "@netlify/functions";
import { describeError, getPlanPrices, json } from "../lib/stripe.ts";

/**
 * GET /api/plans → public price info for the plans that can be bought.
 * Only non-sensitive fields are returned; the page uses it to show prices
 * and to decide which plans get a "Buy" button.
 */
export default async () => {
  try {
    const prices = await getPlanPrices();
    const plans = Object.fromEntries(
      [...prices].map(([plan, price]) => [
        plan,
        {
          amount: price.unit_amount,
          currency: price.currency,
          interval: price.recurring?.interval ?? null,
          intervalCount: price.recurring?.interval_count ?? null,
        },
      ]),
    );
    // Cached on Netlify's CDN for 5 minutes so Stripe isn't hit on every visit.
    return json({ plans }, 200, {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Netlify-CDN-Cache-Control": "public, durable, max-age=300, stale-while-revalidate=600",
    });
  } catch (error) {
    console.error("plans: failed to load prices", describeError(error));
    return json({ plans: {} }, 503, { "Cache-Control": "no-store" });
  }
};

export const config: Config = {
  path: "/api/plans",
  method: "GET",
};
