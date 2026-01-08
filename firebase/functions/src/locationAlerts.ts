import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { distanceBetween } from "geofire-common";

const db = admin.firestore();

interface CleanerProfile {
  serviceRadiusMiles: number;
  currentLocation?: {
    latitude: number;
    longitude: number;
  };
  isOnline: boolean;
  rating: number;
  totalJobs: number;
  fcmToken?: string; // For push notifications
}

interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
  cleanerProfile?: CleanerProfile;
}

/**
 * Send push notification to cleaner's device
 * @param {string} fcmToken - FCM token for push notification
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {object} data - Additional data payload
 * @return {Promise<void>}
 */
async function sendPushNotification(
  fcmToken: string,
  title: string,
  body: string,
  data: {[key: string]: string}
): Promise<void> {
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
    functions.logger.info(
      `Push notification sent successfully to token: ${tokenPrefix}...`
    );
  } catch (error) {
    functions.logger.error("Error sending push notification:", error);
  }
}

/**
 * Triggered when a job is created or location is updated
 * Sends real-time notifications to nearby cleaners
 */
export const notifyNearbyCleaners = functions.firestore
  .document("jobs/{jobId}")
  .onCreate(async (snap, context) => {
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

      const notifications: Promise<void>[] = [];
      const notifiedCleaners: string[] = [];

      for (const doc of cleanersSnapshot.docs) {
        const cleaner = { id: doc.id, ...doc.data() } as User;

        // Skip if cleaner is offline
        if (!cleaner.cleanerProfile?.isOnline) {
          continue;
        }

        // Skip if no location data
        const cleanerLocation = cleaner.cleanerProfile?.currentLocation;
        if (!cleanerLocation) {
          continue;
        }

        // Calculate distance
        const distance = distanceBetween(
          [job.location.latitude, job.location.longitude],
          [cleanerLocation.latitude, cleanerLocation.longitude]
        );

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
            notifications.push(
              sendPushNotification(
                cleaner.cleanerProfile.fcmToken,
                "New Job Nearby!",
                pushBody,
                {
                  jobId,
                  type: "new_job",
                  distance: distanceInMiles.toFixed(1),
                }
              )
            );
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

      functions.logger.info(
        `Notified ${notifiedCleaners.length} cleaners about job ${jobId}`
      );

      return null;
    } catch (error) {
      functions.logger.error("Error notifying nearby cleaners:", error);
      return null;
    }
  });

/**
 * HTTP function to update cleaner's location
 * Called from the app when location changes
 */
export const updateCleanerLocation = functions.https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "User must be authenticated"
      );
    }

    const { latitude, longitude } = data;

    if (!latitude || !longitude) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "Missing location data"
      );
    }

    try {
      const userRef = db.collection("users").doc(context.auth.uid);
      await userRef.update({
        "cleanerProfile.currentLocation": {
          latitude,
          longitude,
        },
        "cleanerProfile.lastLocationUpdate":
          admin.firestore.FieldValue.serverTimestamp(),
      });

      // Find and notify about nearby pending jobs
      const jobsSnapshot = await db
        .collection("jobs")
        .where("status", "==", "pending")
        .get();

      interface NearbyJob {
        id: string;
        distance: number;
        [key: string]: unknown;
      }

      const nearbyJobs: NearbyJob[] = [];

      jobsSnapshot.forEach((doc) => {
        const job = doc.data();
        const distance = distanceBetween(
          [latitude, longitude],
          [job.location.latitude, job.location.longitude]
        );

        const distanceInMiles = distance * 0.621371;

        if (distanceInMiles <= 10) {
          // Within 10 miles
          nearbyJobs.push({
            id: doc.id,
            distance: Number(distanceInMiles.toFixed(1)),
            ...job,
          });
        }
      });

      return {
        success: true,
        nearbyJobsCount: nearbyJobs.length,
        message: `Location updated. ${nearbyJobs.length} jobs nearby`,
      };
    } catch (error) {
      functions.logger.error("Error updating location:", error);
      throw new functions.https.HttpsError(
        "internal",
        "Failed to update location"
      );
    }
  }
);

/**
 * HTTP function to get nearby jobs based on current location
 */
export const getNearbyJobs = functions.https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "User must be authenticated"
      );
    }

    const { latitude, longitude, radiusMiles = 10 } = data;

    if (!latitude || !longitude) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "Missing location data"
      );
    }

    try {
      const jobsSnapshot = await db
        .collection("jobs")
        .where("status", "==", "pending")
        .get();

      interface NearbyJobResult {
        id: string;
        distance: number;
        [key: string]: unknown;
      }

      const nearbyJobs: NearbyJobResult[] = [];

      jobsSnapshot.forEach((doc) => {
        const job = doc.data();
        const distance = distanceBetween(
          [latitude, longitude],
          [job.location.latitude, job.location.longitude]
        );

        const distanceInMiles = distance * 0.621371;

        if (distanceInMiles <= radiusMiles) {
          nearbyJobs.push({
            id: doc.id,
            distance: Number(distanceInMiles.toFixed(1)),
            ...job,
          });
        }
      });

      // Sort by distance
      nearbyJobs.sort((a, b) => a.distance - b.distance);

      return {
        jobs: nearbyJobs,
        count: nearbyJobs.length,
      };
    } catch (error) {
      functions.logger.error("Error getting nearby jobs:", error);
      throw new functions.https.HttpsError(
        "internal",
        "Failed to get nearby jobs"
      );
    }
  }
);
