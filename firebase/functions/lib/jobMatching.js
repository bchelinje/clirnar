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
exports.findNearbyCleaners = exports.onJobCreated = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const geofire_common_1 = require("geofire-common");
const db = admin.firestore();
/**
 * Triggered when a new job is created
 * Automatically finds and notifies nearby cleaners
 */
exports.onJobCreated = functions.firestore
    .document("jobs/{jobId}")
    .onCreate(async (snap, context) => {
    const job = snap.data();
    const jobId = context.params.jobId;
    // Only process pending jobs
    if (job.status !== "pending") {
        return null;
    }
    functions.logger.info(`New job created: ${jobId}`, { job });
    // Find nearby cleaners
    const nearbyCleaners = await findCleanersInRadius(job.location.latitude, job.location.longitude, 20 // Default search radius in miles
    );
    functions.logger.info(`Found ${nearbyCleaners.length} nearby cleaners`);
    // Update job with notified cleaners
    const cleanerIds = nearbyCleaners.map((c) => c.id);
    await snap.ref.update({
        notifiedCleaners: cleanerIds,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    // Send notifications to each cleaner
    const notificationPromises = nearbyCleaners.map((cleaner) => sendCleanerNotification(cleaner.id, jobId, job));
    await Promise.all(notificationPromises);
    return null;
});
/**
 * HTTP function to manually trigger cleaner search
 */
exports.findNearbyCleaners = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be authenticated");
    }
    const { latitude, longitude, radiusMiles } = data;
    if (!latitude || !longitude) {
        throw new functions.https.HttpsError("invalid-argument", "Missing location data");
    }
    const cleaners = await findCleanersInRadius(latitude, longitude, radiusMiles || 10);
    return {
        count: cleaners.length,
        cleaners: cleaners.map((c) => ({
            id: c.id,
            name: c.fullName,
            rating: c.cleanerProfile.rating,
            totalJobs: c.cleanerProfile.totalJobs,
        })),
    };
});
/**
 * Find cleaners within a specific radius
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @param {number} radiusMiles - Search radius in miles
 * @return {Promise<Cleaner[]>} Array of cleaners within radius
 */
async function findCleanersInRadius(latitude, longitude, radiusMiles) {
    // Query users with cleaner role
    const cleanersSnapshot = await db
        .collection("users")
        .where("role", "==", "cleaner")
        .where("isActive", "==", true)
        .get();
    const nearbyCleaners = [];
    cleanersSnapshot.forEach((doc) => {
        var _a;
        const cleaner = Object.assign({ id: doc.id }, doc.data());
        // Check if cleaner has location data
        const cleanerLocation = (_a = cleaner.cleanerProfile) === null || _a === void 0 ? void 0 : _a.currentLocation;
        if (!cleanerLocation) {
            return;
        }
        // Calculate distance
        const distance = (0, geofire_common_1.distanceBetween)([latitude, longitude], [cleanerLocation.latitude, cleanerLocation.longitude]);
        const distanceInMiles = distance * 0.621371;
        // Check if within service radius
        const serviceRadius = cleaner.cleanerProfile.serviceRadiusMiles || 10;
        if (distanceInMiles <= serviceRadius && distanceInMiles <= radiusMiles) {
            nearbyCleaners.push(cleaner);
        }
    });
    // Sort by rating and total jobs
    nearbyCleaners.sort((a, b) => {
        const ratingDiff = b.cleanerProfile.rating - a.cleanerProfile.rating;
        if (ratingDiff !== 0)
            return ratingDiff;
        return b.cleanerProfile.totalJobs - a.cleanerProfile.totalJobs;
    });
    return nearbyCleaners;
}
/**
 * Send notification to cleaner about new job
 * @param {string} cleanerId - ID of the cleaner
 * @param {string} jobId - ID of the job
 * @param {Job} job - Job data
 * @return {Promise<void>}
 */
async function sendCleanerNotification(cleanerId, jobId, job) {
    try {
        // Create notification document
        await db.collection("notifications").add({
            userId: cleanerId,
            type: "new_job",
            title: "New Job Available",
            body: `New ${job.jobType} job for $${job.suggestedPrice}`,
            data: {
                jobId,
                screen: "available_jobs",
            },
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        functions.logger.info(`Notification created for cleaner ${cleanerId}`);
    }
    catch (error) {
        functions.logger.error(`Error sending notification to cleaner ${cleanerId}:`, error);
    }
}
//# sourceMappingURL=jobMatching.js.map