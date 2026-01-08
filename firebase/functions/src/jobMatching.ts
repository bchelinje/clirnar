import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { distanceBetween } from "geofire-common";

const db = admin.firestore();

interface Job {
  id: string;
  clientId: string;
  location: {
    latitude: number;
    longitude: number;
    geopoint: admin.firestore.GeoPoint;
  };
  status: string;
  requestedDate: admin.firestore.Timestamp;
  suggestedPrice: number;
  jobType: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

interface Cleaner {
  id: string;
  fullName: string;
  cleanerProfile: {
    serviceRadiusMiles: number;
    currentLocation?: {
      latitude: number;
      longitude: number;
    };
    rating: number;
    totalJobs: number;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/**
 * Triggered when a new job is created
 * Automatically finds and notifies nearby cleaners
 */
export const onJobCreated = functions.firestore
  .document("jobs/{jobId}")
  .onCreate(async (snap, context) => {
    const job = snap.data() as Job;
    const jobId = context.params.jobId;

    // Only process pending jobs
    if (job.status !== "pending") {
      return null;
    }

    functions.logger.info(`New job created: ${jobId}`, { job });

    // Find nearby cleaners
    const nearbyCleaners = await findCleanersInRadius(
      job.location.latitude,
      job.location.longitude,
      20 // Default search radius in miles
    );

    functions.logger.info(`Found ${nearbyCleaners.length} nearby cleaners`);

    // Update job with notified cleaners
    const cleanerIds = nearbyCleaners.map((c) => c.id);
    await snap.ref.update({
      notifiedCleaners: cleanerIds,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Send notifications to each cleaner
    const notificationPromises = nearbyCleaners.map((cleaner) =>
      sendCleanerNotification(cleaner.id, jobId, job)
    );

    await Promise.all(notificationPromises);

    return null;
  });

/**
 * HTTP function to manually trigger cleaner search
 */
export const findNearbyCleaners = functions.https.onCall(
  async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "User must be authenticated"
      );
    }

    const { latitude, longitude, radiusMiles } = data;

    if (!latitude || !longitude) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "Missing location data"
      );
    }

    const cleaners = await findCleanersInRadius(
      latitude,
      longitude,
      radiusMiles || 10
    );

    return {
      count: cleaners.length,
      cleaners: cleaners.map((c) => ({
        id: c.id,
        name: c.fullName,
        rating: c.cleanerProfile.rating,
        totalJobs: c.cleanerProfile.totalJobs,
      })),
    };
  }
);

/**
 * Find cleaners within a specific radius
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @param {number} radiusMiles - Search radius in miles
 * @return {Promise<Cleaner[]>} Array of cleaners within radius
 */
async function findCleanersInRadius(
  latitude: number,
  longitude: number,
  radiusMiles: number
): Promise<Cleaner[]> {
  // Query users with cleaner role
  const cleanersSnapshot = await db
    .collection("users")
    .where("role", "==", "cleaner")
    .where("isActive", "==", true)
    .get();

  const nearbyCleaners: Cleaner[] = [];

  cleanersSnapshot.forEach((doc) => {
    const cleaner = { id: doc.id, ...doc.data() } as Cleaner;

    // Check if cleaner has location data
    const cleanerLocation = cleaner.cleanerProfile?.currentLocation;
    if (!cleanerLocation) {
      return;
    }

    // Calculate distance
    const distance = distanceBetween(
      [latitude, longitude],
      [cleanerLocation.latitude, cleanerLocation.longitude]
    );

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
    if (ratingDiff !== 0) return ratingDiff;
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
async function sendCleanerNotification(
  cleanerId: string,
  jobId: string,
  job: Job
): Promise<void> {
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
  } catch (error) {
    functions.logger.error(
      `Error sending notification to cleaner ${cleanerId}:`,
      error
    );
  }
}
