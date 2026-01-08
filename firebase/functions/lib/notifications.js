"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.onJobCompleted = exports.onJobAccepted = exports.sendJobNotification = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
/**
 * HTTP function to send job notification
 */
exports.sendJobNotification = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be authenticated");
    }
    const { userId, title, body, jobId } = data;
    await createNotification(userId, title, body, { jobId });
    return { success: true };
});
/**
 * Triggered when a job is accepted
 * Notifies the client
 */
exports.onJobAccepted = functions.firestore
    .document("jobs/{jobId}")
    .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    // Check if job was just accepted
    if (before.status !== "accepted" && after.status === "accepted") {
        const jobId = context.params.jobId;
        await createNotification(after.clientId, "Job Accepted!", `${after.cleanerName} has accepted your cleaning job.`, { jobId, screen: "job_details" });
        functions.logger.info(`Job ${jobId} accepted, client notified`);
    }
    return null;
});
/**
 * Triggered when a job is completed
 * Notifies the client and cleaner
 */
exports.onJobCompleted = functions.firestore
    .document("jobs/{jobId}")
    .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    // Check if job was just completed
    if (before.status !== "completed" && after.status === "completed") {
        const jobId = context.params.jobId;
        // Notify client
        await createNotification(after.clientId, "Job Completed!", "Please rate your experience with the cleaner.", { jobId, screen: "rating" });
        // Notify cleaner
        if (after.cleanerId) {
            await createNotification(after.cleanerId, "Job Completed!", "Payment will be processed shortly.", { jobId, screen: "job_details" });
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
async function createNotification(userId, title, body, data) {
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
    }
    catch (error) {
        functions.logger.error("Error creating notification:", error);
        throw error;
    }
}
//# sourceMappingURL=notifications.js.map