import Stripe from "stripe";

/**
 * Plans sold on the site. Each key is the `data-plan` value used in the page
 * and maps to a Stripe Price *lookup key*. Prices and amounts live only in
 * Stripe: to change a price, create a new Price in the Dashboard and move the
 * lookup key to it ("Transfer lookup key"). No deploy needed.
 */
export const PLAN_LOOKUP_KEYS = {
  basic: "coaching_basic",
  avanzato: "coaching_avanzato",
  premium: "coaching_premium",
  individuale: "coaching_individuale",
} as const;

export type PlanKey = keyof typeof PLAN_LOOKUP_KEYS;

export function isPlanKey(value: unknown): value is PlanKey {
  return typeof value === "string" && Object.hasOwn(PLAN_LOOKUP_KEYS, value);
}

let client: Stripe | undefined;

export function stripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    // The SDK pins the API version it was built for; upgrade it with the package.
    client = new Stripe(key, { maxNetworkRetries: 2, timeout: 8000 });
  }
  return client;
}

/** Active prices for every configured plan that exists in Stripe. */
export async function getPlanPrices(): Promise<Map<PlanKey, Stripe.Price>> {
  const lookupKeys = Object.values(PLAN_LOOKUP_KEYS);
  const { data } = await stripe().prices.list({
    lookup_keys: lookupKeys,
    active: true,
    limit: lookupKeys.length,
  });

  const result = new Map<PlanKey, Stripe.Price>();
  for (const [plan, lookupKey] of Object.entries(PLAN_LOOKUP_KEYS) as [PlanKey, string][]) {
    const price = data.find((p) => p.lookup_key === lookupKey);
    if (price) result.set(plan, price);
  }
  return result;
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

/** Compact, secret-free error summary for function logs. */
export function describeError(error: unknown): string {
  if (error instanceof Error) {
    const type = (error as { type?: string }).type;
    return type ? `${type}: ${error.message}` : error.message;
  }
  return String(error);
}
