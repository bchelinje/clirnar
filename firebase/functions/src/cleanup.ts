import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

const db = admin.firestore();

/**
 * Scheduled function to cleanup old jobs
 * Runs daily at midnight
 */
export const cleanupOldJobs = functions.pubsub
  .schedule("0 0 * * *")
  .timeZone("America/New_York")
  .onRun(async () => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 90); // 90 days ago

    const oldJobsQuery = db
      .collection("jobs")
      .where("status", "in", ["completed", "cancelled"])
      .where("updatedAt", "<", admin.firestore.Timestamp.fromDate(cutoffDate));

    const snapshot = await oldJobsQuery.get();

    if (snapshot.empty) {
      functions.logger.info("No old jobs to archive");
      return null;
    }

    const batch = db.batch();
    let count = 0;

    snapshot.forEach((doc) => {
      // Move to archived collection instead of deleting
      const archivedRef = db.collection("archived_jobs").doc(doc.id);
      batch.set(archivedRef, doc.data());
      batch.delete(doc.ref);
      count++;
    });

    await batch.commit();

    functions.logger.info(`Archived ${count} old jobs`);
    return null;
  });
