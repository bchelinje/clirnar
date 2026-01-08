import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

const db = admin.firestore();

/**
 * Email notification templates
 */
const EMAIL_TEMPLATES = {
  jobPosted: (data: { clientName: string; jobType: string; jobId: string }) => ({
    subject: `New Cleaning Job Available: ${data.jobType}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">New Job Available!</h1>
        </div>
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
            A new cleaning job has been posted that matches your profile.
          </p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #111827; margin-top: 0;">Job Details</h2>
            <p style="color: #6B7280;"><strong>Job Type:</strong> ${data.jobType}</p>
            <p style="color: #6B7280;"><strong>Posted by:</strong> ${data.clientName}</p>
          </div>
          <div style="text-align: center;">
            <a href="https://clirnar.web.app/cleaner/available-jobs"
               style="display: inline-block; background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              View Job Details
            </a>
          </div>
        </div>
        <div style="padding: 20px; text-align: center; color: #9CA3AF; font-size: 14px;">
          <p>© 2025 Clirnar. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  jobAccepted: (data: { cleanerName: string; jobType: string; jobId: string; clientName: string }) => ({
    subject: `Your Cleaning Job Has Been Accepted!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Job Accepted!</h1>
        </div>
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
            Great news! Your cleaning job has been accepted.
          </p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #111827; margin-top: 0;">Cleaner Details</h2>
            <p style="color: #6B7280;"><strong>Cleaner:</strong> ${data.cleanerName}</p>
            <p style="color: #6B7280;"><strong>Job Type:</strong> ${data.jobType}</p>
          </div>
          <div style="text-align: center;">
            <a href="https://clirnar.web.app/dashboard/jobs/${data.jobId}"
               style="display: inline-block; background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              View Job Details
            </a>
          </div>
        </div>
        <div style="padding: 20px; text-align: center; color: #9CA3AF; font-size: 14px;">
          <p>© 2025 Clirnar. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  jobCompleted: (data: { cleanerName: string; jobType: string; jobId: string; amount: string }) => ({
    subject: `Job Completed - Please Rate Your Experience`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Job Completed!</h1>
        </div>
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
            Your cleaning job has been completed by ${data.cleanerName}.
          </p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #111827; margin-top: 0;">Job Summary</h2>
            <p style="color: #6B7280;"><strong>Cleaner:</strong> ${data.cleanerName}</p>
            <p style="color: #6B7280;"><strong>Job Type:</strong> ${data.jobType}</p>
            <p style="color: #6B7280;"><strong>Amount:</strong> £${data.amount}</p>
          </div>
          <div style="text-align: center;">
            <a href="https://clirnar.web.app/dashboard/jobs/${data.jobId}/rate"
               style="display: inline-block; background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              Rate Your Experience
            </a>
          </div>
        </div>
        <div style="padding: 20px; text-align: center; color: #9CA3AF; font-size: 14px;">
          <p>© 2025 Clirnar. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  paymentConfirmed: (data: { amount: string; jobType: string; jobId: string }) => ({
    subject: `Payment Confirmed - £${data.amount}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Payment Confirmed!</h1>
        </div>
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
            Your payment has been successfully processed and is being held in escrow.
          </p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #111827; margin-top: 0;">Payment Details</h2>
            <p style="color: #6B7280;"><strong>Amount:</strong> £${data.amount}</p>
            <p style="color: #6B7280;"><strong>Job Type:</strong> ${data.jobType}</p>
            <p style="color: #10B981; margin-top: 15px; font-size: 14px;">
              ✓ Funds will be released to the cleaner after job completion
            </p>
          </div>
          <div style="text-align: center;">
            <a href="https://clirnar.web.app/dashboard/jobs/${data.jobId}"
               style="display: inline-block; background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              View Job Details
            </a>
          </div>
        </div>
        <div style="padding: 20px; text-align: center; color: #9CA3AF; font-size: 14px;">
          <p>© 2025 Clirnar. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  paymentReceived: (data: { amount: string; jobType: string; earnings: string }) => ({
    subject: `Payment Received - £${data.earnings}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Payment Received!</h1>
        </div>
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
            Great work! Your payment has been transferred to your account.
          </p>
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #111827; margin-top: 0;">Payment Breakdown</h2>
            <p style="color: #6B7280;"><strong>Job Price:</strong> £${data.amount}</p>
            <p style="color: #6B7280;"><strong>Platform Fee (15%):</strong> -£${(parseFloat(data.amount) * 0.15).toFixed(2)}</p>
            <p style="color: #10B981; font-size: 18px; margin-top: 15px;"><strong>Your Earnings:</strong> £${data.earnings}</p>
          </div>
          <div style="text-align: center;">
            <a href="https://clirnar.web.app/cleaner/dashboard"
               style="display: inline-block; background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              View Dashboard
            </a>
          </div>
        </div>
        <div style="padding: 20px; text-align: center; color: #9CA3AF; font-size: 14px;">
          <p>© 2025 Clirnar. All rights reserved.</p>
        </div>
      </div>
    `,
  }),

  welcome: (data: { fullName: string; role: string }) => ({
    subject: `Welcome to Clirnar!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to Clirnar!</h1>
        </div>
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
            Hi ${data.fullName},
          </p>
          <p style="font-size: 16px; color: #374151; margin-bottom: 20px;">
            Welcome to Clirnar - your trusted cleaning marketplace! We're excited to have you ${data.role === 'cleaner' ? 'as a cleaner' : 'on board'}.
          </p>
          ${data.role === 'cleaner' ? `
            <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #111827; margin-top: 0;">Get Started</h2>
              <ul style="color: #6B7280; line-height: 1.8;">
                <li>Complete your profile</li>
                <li>Set up payment details</li>
                <li>Browse available jobs</li>
                <li>Start earning!</li>
              </ul>
            </div>
          ` : `
            <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h2 style="color: #111827; margin-top: 0;">Get Started</h2>
              <ul style="color: #6B7280; line-height: 1.8;">
                <li>Post your first cleaning job</li>
                <li>Get matched with verified cleaners</li>
                <li>Enjoy hassle-free cleaning services</li>
              </ul>
            </div>
          `}
          <div style="text-align: center;">
            <a href="https://clirnar.web.app/${data.role}/dashboard"
               style="display: inline-block; background: linear-gradient(135deg, #0D9488 0%, #06B6D4 100%); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
              Go to Dashboard
            </a>
          </div>
        </div>
        <div style="padding: 20px; text-align: center; color: #9CA3AF; font-size: 14px;">
          <p>© 2025 Clirnar. All rights reserved.</p>
        </div>
      </div>
    `,
  }),
};

/**
 * Queue email for sending
 * Stores in Firestore for processing by a background worker or email service
 */
export async function queueEmail(
  to: string,
  template: keyof typeof EMAIL_TEMPLATES,
  data: Record<string, string>
): Promise<void> {
  try {
    const emailContent = EMAIL_TEMPLATES[template](data as any);

    await db.collection("mail").add({
      to,
      message: {
        subject: emailContent.subject,
        html: emailContent.html,
      },
      status: "pending",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    functions.logger.info(`Email queued for ${to} with template ${template}`);
  } catch (error) {
    functions.logger.error("Error queuing email:", error);
    throw error;
  }
}

/**
 * Send email notification for job events
 */
export const sendJobEmail = functions.firestore
  .document("jobs/{jobId}")
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const jobId = context.params.jobId;

    try {
      // Job accepted - notify client
      if (before.status !== "accepted" && after.status === "accepted") {
        const clientDoc = await db.collection("users").doc(after.clientId).get();
        const clientData = clientDoc.data();

        if (clientData?.email) {
          await queueEmail(clientData.email, "jobAccepted", {
            cleanerName: after.cleanerName,
            jobType: after.jobType,
            jobId,
            clientName: clientData.fullName,
          });
        }
      }

      // Job completed - notify client
      if (before.status !== "completed" && after.status === "completed") {
        const clientDoc = await db.collection("users").doc(after.clientId).get();
        const clientData = clientDoc.data();

        if (clientData?.email) {
          await queueEmail(clientData.email, "jobCompleted", {
            cleanerName: after.cleanerName,
            jobType: after.jobType,
            jobId,
            amount: after.suggestedPrice.toString(),
          });
        }
      }

      // Payment confirmed - notify client
      if (!before.isPaid && after.isPaid) {
        const clientDoc = await db.collection("users").doc(after.clientId).get();
        const clientData = clientDoc.data();

        if (clientData?.email) {
          await queueEmail(clientData.email, "paymentConfirmed", {
            amount: after.suggestedPrice.toString(),
            jobType: after.jobType,
            jobId,
          });
        }
      }

      // Payment transferred - notify cleaner
      if (!before.transferredAt && after.transferredAt) {
        const cleanerDoc = await db.collection("users").doc(after.cleanerId).get();
        const cleanerData = cleanerDoc.data();

        if (cleanerData?.email) {
          await queueEmail(cleanerData.email, "paymentReceived", {
            amount: after.suggestedPrice.toString(),
            jobType: after.jobType,
            earnings: after.cleanerEarnings?.toString() || "0",
          });
        }
      }
    } catch (error) {
      functions.logger.error(`Error sending job email for ${jobId}:`, error);
    }

    return null;
  });

/**
 * Send welcome email on user registration
 */
export const sendWelcomeEmail = functions.firestore
  .document("users/{userId}")
  .onCreate(async (snap, context) => {
    const userData = snap.data();

    try {
      if (userData.email) {
        await queueEmail(userData.email, "welcome", {
          fullName: userData.fullName,
          role: userData.role,
        });

        functions.logger.info(`Welcome email queued for ${userData.email}`);
      }
    } catch (error) {
      functions.logger.error("Error sending welcome email:", error);
    }

    return null;
  });
