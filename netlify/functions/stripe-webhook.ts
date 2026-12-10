import type { Config } from "@netlify/functions";
import type Stripe from "stripe";
import { describeError, stripe } from "../lib/stripe.ts";

/**
 * POST /api/stripe-webhook — receives events from Stripe.
 *
 * Every request is verified with the endpoint's signing secret, so only
 * Stripe can trigger it. This is the reliable place to react to a completed
 * purchase (the success page can be skipped if the buyer closes the tab).
 */
export default async (req: Request) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) {
    return new Response("Missing signature", { status: 400 });
  }

  let event: Stripe.Event;
  try {
    // The raw body is required for signature verification: don't parse it first.
    event = await stripe().webhooks.constructEventAsync(await req.text(), signature, secret);
  } catch (error) {
    console.warn("webhook: signature verification failed", describeError(error));
    return new Response("Invalid signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.payment_status === "paid" || session.payment_status === "no_payment_required") {
        await fulfillOrder(session);
      }
      break;
    }
    case "checkout.session.async_payment_failed":
      console.warn("webhook: async payment failed", event.data.object.id);
      break;
    case "invoice.payment_failed":
    case "customer.subscription.deleted":
      console.warn(`webhook: ${event.type}`, event.data.object.id);
      break;
    default:
      break;
  }

  return new Response(null, { status: 200 });
};

/**
 * Hook for post-purchase actions (e.g. send a welcome email, add the client
 * to a CRM or sheet). Must be idempotent: Stripe can deliver an event twice.
 * Stripe already emails the receipt to the buyer and notifies the account owner.
 */
async function fulfillOrder(session: Stripe.Checkout.Session): Promise<void> {
  console.info("webhook: order paid", {
    session: session.id,
    plan: session.metadata?.plan,
    amount: session.amount_total,
    currency: session.currency,
  });
}

export const config: Config = {
  path: "/api/stripe-webhook",
  method: "POST",
};
