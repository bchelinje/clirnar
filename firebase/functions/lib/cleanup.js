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
exports.cleanupOldJobs = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
/**
 * Scheduled function to cleanup old jobs
 * Runs daily at midnight
 */
exports.cleanupOldJobs = functions.pubsub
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
//# sourceMappingURL=cleanup.js.map