import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2023-10-16",
});

const db = admin.firestore();
const PLATFORM_COMMISSION = 0.15; // 15% commission

/**
 * Create a payment intent for a job
 */
export const createPaymentIntent = functions.https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "User must be authenticated"
      );
    }

    const { jobId, amount } = data;

    if (!jobId || !amount) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "Missing required fields"
      );
    }

    try {
      // Get job details
      const jobDoc = await db.collection("jobs").doc(jobId).get();
      if (!jobDoc.exists) {
        throw new functions.https.HttpsError("not-found", "Job not found");
      }

      const job = jobDoc.data();

      // Verify the caller is the client
      if (job?.clientId !== context.auth.uid) {
        throw new functions.https.HttpsError(
          "permission-denied",
          "Not authorized"
        );
      }

      // Create payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          jobId,
          clientId: context.auth.uid,
        },
      });

      // Update job with payment intent ID
      await jobDoc.ref.update({
        stripePaymentIntentId: paymentIntent.id,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ?
        error.message : "Unknown error";
      functions.logger.error("Error creating payment intent:", error);
      throw new functions.https.HttpsError("internal", errorMessage);
    }
  }
);

/**
 * Process payment and distribute funds
 */
export const processPayment = functions.https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "User must be authenticated"
      );
    }

    const { jobId } = data;

    try {
      const jobDoc = await db.collection("jobs").doc(jobId).get();
      if (!jobDoc.exists) {
        throw new functions.https.HttpsError("not-found", "Job not found");
      }

      const job = jobDoc.data();

      if (!job?.isPaid) {
        throw new functions.https.HttpsError(
          "failed-precondition",
          "Payment not completed"
        );
      }

      if (!job.cleanerId) {
        throw new functions.https.HttpsError(
          "failed-precondition",
          "No cleaner assigned"
        );
      }

      // Calculate platform fee and cleaner earnings
      const totalAmount = job.agreedPrice || job.suggestedPrice;
      const platformFee = totalAmount * PLATFORM_COMMISSION;
      const cleanerEarnings = totalAmount - platformFee;

      // Update job with payment breakdown
      await jobDoc.ref.update({
        platformFee,
        cleanerEarnings,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // TODO: Transfer funds to cleaner's Stripe Connect account
      // This requires setting up Stripe Connect

      functions.logger.info(`Payment processed for job ${jobId}`);

      return {
        success: true,
        platformFee,
        cleanerEarnings,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ?
        error.message : "Unknown error";
      functions.logger.error("Error processing payment:", error);
      throw new functions.https.HttpsError("internal", errorMessage);
    }
  }
);

/**
 * Handle Stripe webhook events
 */
export const handleStripeWebhook = functions.https.onRequest(
  async (req, res) => {
    const sig = req.headers["stripe-signature"];

    if (!sig) {
      res.status(400).send("Missing stripe signature");
      return;
    }

    try {
      const event = stripe.webhooks.constructEvent(
        req.rawBody,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET || ""
      );

      switch (event.type) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const jobId = paymentIntent.metadata.jobId;

        if (jobId) {
          await db.collection("jobs").doc(jobId).update({
            isPaid: true,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          functions.logger.info(`Payment succeeded for job ${jobId}`);
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const jobId = paymentIntent.metadata.jobId;

        if (jobId) {
          functions.logger.error(`Payment failed for job ${jobId}`);
        }
        break;
      }

      default:
        functions.logger.info(`Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (error) {
      const errorMessage = error instanceof Error ?
        error.message : "Unknown error";
      functions.logger.error("Webhook error:", error);
      res.status(400).send(`Webhook Error: ${errorMessage}`);
    }
  }
);
