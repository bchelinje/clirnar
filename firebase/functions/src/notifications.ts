import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

const db = admin.firestore();

/**
 * HTTP function to send job notification
 */
export const sendJobNotification = functions.https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "User must be authenticated"
      );
    }

    const { userId, title, body, jobId } = data;

    await createNotification(userId, title, body, { jobId });

    return { success: true };
  }
);

/**
 * Triggered when a job is accepted
 * Notifies the client
 */
export const onJobAccepted = functions.firestore
  .document("jobs/{jobId}")
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Check if job was just accepted
    if (before.status !== "accepted" && after.status === "accepted") {
      const jobId = context.params.jobId;

      await createNotification(
        after.clientId,
        "Job Accepted!",
        `${after.cleanerName} has accepted your cleaning job.`,
        { jobId, screen: "job_details" }
      );

      functions.logger.info(`Job ${jobId} accepted, client notified`);
    }

    return null;
  });

/**
 * Triggered when a job is completed
 * Notifies the client and cleaner
 */
export const onJobCompleted = functions.firestore
  .document("jobs/{jobId}")
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Check if job was just completed
    if (before.status !== "completed" && after.status === "completed") {
      const jobId = context.params.jobId;

      // Notify client
      await createNotification(
        after.clientId,
        "Job Completed!",
        "Please rate your experience with the cleaner.",
        { jobId, screen: "rating" }
      );

      // Notify cleaner
      if (after.cleanerId) {
        await createNotification(
          after.cleanerId,
          "Job Completed!",
          "Payment will be processed shortly.",
          { jobId, screen: "job_details" }
        );
      }

      functions.logger.info(`Job ${jobId} completed, notifications sent`);
    }

    return null;
  });

/**
 * Helper function to create notification
 * @param {string} userId - User ID to send notification to
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {object} data - Additional notification data
 * @return {Promise<void>}
 */
async function createNotification(
  userId: string,
  title: string,
  body: string,
  data: {[key: string]: unknown}
): Promise<void> {
  try {
    await db.collection("notifications").add({
      userId,
      title,
      body,
      data,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    functions.logger.info(`Notification created for user ${userId}`);
  } catch (error) {
    functions.logger.error("Error creating notification:", error);
    throw error;
  }
}
