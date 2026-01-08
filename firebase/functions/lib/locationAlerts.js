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
exports.getNearbyJobs = exports.updateCleanerLocation = exports.notifyNearbyCleaners = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const geofire_common_1 = require("geofire-common");
const db = admin.firestore();
/**
 * Send push notification to cleaner's device
 * @param {string} fcmToken - FCM token for push notification
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {object} data - Additional data payload
 * @return {Promise<void>}
 */
async function sendPushNotification(fcmToken, title, body, data) {
    try {
        await admin.messaging().send({
            token: fcmToken,
            notification: {
                title,
                body,
            },
            data,
            android: {
                priority: "high",
                notification: {
                    sound: "default",
                    priority: "high",
                },
            },
            apns: {
                payload: {
                    aps: {
                        sound: "default",
                        badge: 1,
                    },
                },
            },
        });
        const tokenPrefix = fcmToken.substring(0, 10);
        functions.logger.info(`Push notification sent successfully to token: ${tokenPrefix}...`);
    }
    catch (error) {
        functions.logger.error("Error sending push notification:", error);
    }
}
/**
 * Triggered when a job is created or location is updated
 * Sends real-time notifications to nearby cleaners
 */
exports.notifyNearbyCleaners = functions.firestore
    .document("jobs/{jobId}")
    .onCreate(async (snap, context) => {
    var _a, _b;
    const job = snap.data();
    const jobId = context.params.jobId;
    if (job.status !== "pending") {
        return null;
    }
    functions.logger.info(`Notifying cleaners about new job: ${jobId}`);
    try {
        // Get all online cleaners
        const cleanersSnapshot = await db
            .collection("users")
            .where("role", "==", "cleaner")
            .where("isActive", "==", true)
            .get();
        const notifications = [];
        const notifiedCleaners = [];
        for (const doc of cleanersSnapshot.docs) {
            const cleaner = Object.assign({ id: doc.id }, doc.data());
            // Skip if cleaner is offline
            if (!((_a = cleaner.cleanerProfile) === null || _a === void 0 ? void 0 : _a.isOnline)) {
                continue;
            }
            // Skip if no location data
            const cleanerLocation = (_b = cleaner.cleanerProfile) === null || _b === void 0 ? void 0 : _b.currentLocation;
            if (!cleanerLocation) {
                continue;
            }
            // Calculate distance
            const distance = (0, geofire_common_1.distanceBetween)([job.location.latitude, job.location.longitude], [cleanerLocation.latitude, cleanerLocation.longitude]);
            const distanceInMiles = distance * 0.621371;
            const serviceRadius = cleaner.cleanerProfile.serviceRadiusMiles || 10;
            // Check if job is within cleaner's service radius
            if (distanceInMiles <= serviceRadius) {
                // Create in-app notification
                const distance = distanceInMiles.toFixed(1);
                const notificationBody = `${job.jobType} job ${distance} ` +
                    `miles away - £${job.suggestedPrice}`;
                const notificationPromise = db.collection("notifications").add({
                    userId: cleaner.id,
                    type: "new_job_nearby",
                    title: "New Job Nearby!",
                    body: notificationBody,
                    data: {
                        jobId,
                        distance: distanceInMiles.toFixed(1),
                        screen: "jobs_map",
                    },
                    read: false,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                });
                notifications.push(notificationPromise.then(() => undefined));
                // Send push notification if FCM token exists
                if (cleaner.cleanerProfile.fcmToken) {
                    const pushBody = `${job.jobType} job ${distance} ` +
                        `miles away - £${job.suggestedPrice}`;
                    notifications.push(sendPushNotification(cleaner.cleanerProfile.fcmToken, "New Job Nearby!", pushBody, {
                        jobId,
                        type: "new_job",
                        distance: distanceInMiles.toFixed(1),
                    }));
                }
                notifiedCleaners.push(cleaner.id);
            }
        }
        // Update job with notified cleaners
        await snap.ref.update({
            notifiedCleaners,
            notificationsSentAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        // Execute all notifications
        await Promise.all(notifications);
        functions.logger.info(`Notified ${notifiedCleaners.length} cleaners about job ${jobId}`);
        return null;
    }
    catch (error) {
        functions.logger.error("Error notifying nearby cleaners:", error);
        return null;
    }
});
/**
 * HTTP function to update cleaner's location
 * Called from the app when location changes
 */
exports.updateCleanerLocation = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be authenticated");
    }
    const { latitude, longitude } = data;
    if (!latitude || !longitude) {
        throw new functions.https.HttpsError("invalid-argument", "Missing location data");
    }
    try {
        const userRef = db.collection("users").doc(context.auth.uid);
        await userRef.update({
            "cleanerProfile.currentLocation": {
                latitude,
                longitude,
            },
            "cleanerProfile.lastLocationUpdate": admin.firestore.FieldValue.serverTimestamp(),
        });
        // Find and notify about nearby pending jobs
        const jobsSnapshot = await db
            .collection("jobs")
            .where("status", "==", "pending")
            .get();
        const nearbyJobs = [];
        jobsSnapshot.forEach((doc) => {
            const job = doc.data();
            const distance = (0, geofire_common_1.distanceBetween)([latitude, longitude], [job.location.latitude, job.location.longitude]);
            const distanceInMiles = distance * 0.621371;
            if (distanceInMiles <= 10) {
                // Within 10 miles
                nearbyJobs.push(Object.assign({ id: doc.id, distance: Number(distanceInMiles.toFixed(1)) }, job));
            }
        });
        return {
            success: true,
            nearbyJobsCount: nearbyJobs.length,
            message: `Location updated. ${nearbyJobs.length} jobs nearby`,
        };
    }
    catch (error) {
        functions.logger.error("Error updating location:", error);
        throw new functions.https.HttpsError("internal", "Failed to update location");
    }
});
/**
 * HTTP function to get nearby jobs based on current location
 */
exports.getNearbyJobs = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be authenticated");
    }
    const { latitude, longitude, radiusMiles = 10 } = data;
    if (!latitude || !longitude) {
        throw new functions.https.HttpsError("invalid-argument", "Missing location data");
    }
    try {
        const jobsSnapshot = await db
            .collection("jobs")
            .where("status", "==", "pending")
            .get();
        const nearbyJobs = [];
        jobsSnapshot.forEach((doc) => {
            const job = doc.data();
            const distance = (0, geofire_common_1.distanceBetween)([latitude, longitude], [job.location.latitude, job.location.longitude]);
            const distanceInMiles = distance * 0.621371;
            if (distanceInMiles <= radiusMiles) {
                nearbyJobs.push(Object.assign({ id: doc.id, distance: Number(distanceInMiles.toFixed(1)) }, job));
            }
        });
        // Sort by distance
        nearbyJobs.sort((a, b) => a.distance - b.distance);
        return {
            jobs: nearbyJobs,
            count: nearbyJobs.length,
        };
    }
    catch (error) {
        functions.logger.error("Error getting nearby jobs:", error);
        throw new functions.https.HttpsError("internal", "Failed to get nearby jobs");
    }
});
//# sourceMappingURL=locationAlerts.js.map