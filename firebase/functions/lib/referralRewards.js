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
exports.getReferralStats = exports.processFirstJobBonus = exports.processReferralSignup = exports.generateReferralLink = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
// Referral reward amounts (in GBP)
const REFERRAL_REWARDS = {
    INVITE_CLEANER: 5, // £5 credit for inviting a cleaner
    INVITE_CLIENT: 5, // £5 credit for inviting a client
    REFEREE_BONUS: 5, // £5 bonus for the referred person
    FIRST_JOB_BONUS: 10, // £10 bonus when referred cleaner completes first job
};
/**
 * Generate a unique referral code
 * @return {string} Generated referral code
 */
function generateReferralCode() {
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `${randomStr}${timestamp}`.toUpperCase();
}
/**
 * HTTP function to generate a referral code
 */
exports.generateReferralLink = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be authenticated");
    }
    const { refereeEmail, refereeRole } = data;
    if (!refereeEmail || !refereeRole) {
        throw new functions.https.HttpsError("invalid-argument", "Missing refereeEmail or refereeRole");
    }
    if (!["cleaner", "client"].includes(refereeRole)) {
        throw new functions.https.HttpsError("invalid-argument", "Invalid refereeRole. Must be 'cleaner' or 'client'");
    }
    try {
        // Get referrer details
        const referrerDoc = await db
            .collection("users")
            .doc(context.auth.uid)
            .get();
        if (!referrerDoc.exists) {
            throw new functions.https.HttpsError("not-found", "User not found");
        }
        const referrer = referrerDoc.data();
        // Check if referral already exists for this email
        const existingReferral = await db
            .collection("referrals")
            .where("referrerId", "==", context.auth.uid)
            .where("refereeEmail", "==", refereeEmail)
            .where("status", "==", "pending")
            .get();
        if (!existingReferral.empty) {
            const existing = existingReferral.docs[0];
            const appUrl = process.env.APP_URL || "http://localhost:3000";
            const refCode = existing.data().code;
            return {
                success: true,
                code: refCode,
                link: `${appUrl}/auth/register?ref=${refCode}`,
                message: "Referral link already exists",
            };
        }
        // Generate unique referral code
        const code = generateReferralCode();
        // Create referral document
        const expiresAt = admin.firestore.Timestamp.fromDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
        );
        const referralData = {
            referrerId: context.auth.uid,
            referrerName: (referrer === null || referrer === void 0 ? void 0 : referrer.fullName) || "",
            referrerEmail: (referrer === null || referrer === void 0 ? void 0 : referrer.email) || "",
            refereeEmail,
            refereeRole,
            status: "pending",
            code,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            expiresAt,
        };
        await db.collection("referrals").add(referralData);
        // Create notification for referrer
        await db.collection("notifications").add({
            userId: context.auth.uid,
            type: "referral_sent",
            title: "Referral Sent!",
            body: `Invite sent to ${refereeEmail}. Earn £${refereeRole === "cleaner" ?
                REFERRAL_REWARDS.INVITE_CLEANER :
                REFERRAL_REWARDS.INVITE_CLIENT} when they join!`,
            data: {
                referralCode: code,
            },
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        functions.logger.info(`Referral code ${code} generated for ${refereeEmail}`);
        const appUrl = process.env.APP_URL || "http://localhost:3000";
        return {
            success: true,
            code,
            link: `${appUrl}/auth/register?ref=${code}`,
            reward: refereeRole === "cleaner" ?
                REFERRAL_REWARDS.INVITE_CLEANER :
                REFERRAL_REWARDS.INVITE_CLIENT,
        };
    }
    catch (error) {
        functions.logger.error("Error generating referral link:", error);
        throw new functions.https.HttpsError("internal", "Failed to generate referral link");
    }
});
/**
 * Triggered when a new user signs up with a referral code
 */
exports.processReferralSignup = functions.firestore
    .document("users/{userId}")
    .onCreate(async (snap, context) => {
    const newUser = snap.data();
    const userId = context.params.userId;
    // Check if user signed up with a referral code
    if (!newUser.referralCode) {
        return null;
    }
    functions.logger.info(`Processing referral signup for user ${userId} with code ${newUser.referralCode}`);
    try {
        // Find the referral
        const referralSnapshot = await db
            .collection("referrals")
            .where("code", "==", newUser.referralCode)
            .where("status", "==", "pending")
            .get();
        if (referralSnapshot.empty) {
            functions.logger.warn(`Referral code ${newUser.referralCode} not found or already used`);
            return null;
        }
        const referralDoc = referralSnapshot.docs[0];
        const referral = referralDoc.data();
        // Check if referral has expired
        if (referral.expiresAt.toDate() < new Date()) {
            functions.logger.warn(`Referral code ${newUser.referralCode} expired`);
            await referralDoc.ref.update({ status: "expired" });
            return null;
        }
        // Check if email matches (optional, for security)
        if (referral.refereeEmail &&
            referral.refereeEmail.toLowerCase() !== newUser.email.toLowerCase()) {
            functions.logger.warn(`Email mismatch for referral ${newUser.referralCode}`);
            return null;
        }
        // Update referral status
        await referralDoc.ref.update({
            status: "completed",
            completedAt: admin.firestore.FieldValue.serverTimestamp(),
            refereeId: userId,
            refereeName: newUser.fullName,
        });
        // Calculate rewards
        const referrerReward = newUser.role === "cleaner" ?
            REFERRAL_REWARDS.INVITE_CLEANER :
            REFERRAL_REWARDS.INVITE_CLIENT;
        const refereeReward = REFERRAL_REWARDS.REFEREE_BONUS;
        // Award credit to referrer
        await db.collection("credits").add({
            userId: referral.referrerId,
            amount: referrerReward,
            type: "referral_reward",
            description: `Referral bonus for inviting ${newUser.fullName}`,
            referralCode: referral.code,
            status: "active",
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
            ),
        });
        // Update referrer's total credits
        const referrerRef = db.collection("users").doc(referral.referrerId);
        await referrerRef.update({
            totalCredits: admin.firestore.FieldValue.increment(referrerReward),
            totalReferrals: admin.firestore.FieldValue.increment(1),
        });
        // Award welcome credit to new user (referee)
        await db.collection("credits").add({
            userId: userId,
            amount: refereeReward,
            type: "welcome_bonus",
            description: "Welcome bonus for joining via referral",
            referralCode: referral.code,
            status: "active",
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
            ),
        });
        // Update new user's total credits
        await snap.ref.update({
            totalCredits: refereeReward,
            referredBy: referral.referrerId,
        });
        // Notify referrer
        await db.collection("notifications").add({
            userId: referral.referrerId,
            type: "referral_completed",
            title: "Referral Successful!",
            body: `${newUser.fullName} joined clirnar! You earned £${referrerReward} credit.`,
            data: {
                referralCode: referral.code,
                amount: referrerReward,
            },
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        // Notify new user
        await db.collection("notifications").add({
            userId: userId,
            type: "welcome_bonus",
            title: "Welcome to clirnar!",
            body: `You received £${refereeReward} welcome bonus credit!`,
            data: {
                amount: refereeReward,
            },
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        functions.logger.info(`Referral rewards processed: £${referrerReward} to referrer, £${refereeReward} to referee`);
        return null;
    }
    catch (error) {
        functions.logger.error("Error processing referral signup:", error);
        return null;
    }
});
/**
 * Triggered when a referred cleaner completes their first job
 * Awards additional bonus to referrer
 */
exports.processFirstJobBonus = functions.firestore
    .document("jobs/{jobId}")
    .onUpdate(async (change) => {
    const before = change.before.data();
    const after = change.after.data();
    // Check if job was just completed
    if (before.status !== "completed" && after.status === "completed") {
        const cleanerId = after.cleanerId;
        if (!cleanerId) {
            return null;
        }
        try {
            // Get cleaner details
            const cleanerDoc = await db.collection("users").doc(cleanerId).get();
            if (!cleanerDoc.exists) {
                return null;
            }
            const cleaner = cleanerDoc.data();
            // Check if cleaner was referred and this is their first job
            if (!(cleaner === null || cleaner === void 0 ? void 0 : cleaner.referredBy) || cleaner.totalJobs !== 1) {
                return null;
            }
            functions.logger.info(`Processing first job bonus for cleaner ${cleanerId}`);
            // Award bonus to referrer
            const expiryDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
            const bonusDescription = `Bonus for ${cleaner.fullName} completing their first job`;
            await db.collection("credits").add({
                userId: cleaner.referredBy,
                amount: REFERRAL_REWARDS.FIRST_JOB_BONUS,
                type: "first_job_bonus",
                description: bonusDescription,
                cleanerId,
                status: "active",
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                expiresAt: admin.firestore.Timestamp.fromDate(expiryDate),
            });
            // Update referrer's total credits
            await db
                .collection("users")
                .doc(cleaner.referredBy)
                .update({
                totalCredits: admin.firestore.FieldValue.increment(REFERRAL_REWARDS.FIRST_JOB_BONUS),
            });
            // Notify referrer
            const bonusAmount = REFERRAL_REWARDS.FIRST_JOB_BONUS;
            const notificationBody = `${cleaner.fullName} completed their first job! ` +
                `You earned £${bonusAmount} bonus.`;
            await db.collection("notifications").add({
                userId: cleaner.referredBy,
                type: "first_job_bonus",
                title: "Referral Bonus!",
                body: notificationBody,
                data: {
                    amount: REFERRAL_REWARDS.FIRST_JOB_BONUS,
                    cleanerId,
                },
                read: false,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            const logMessage = `First job bonus of £${REFERRAL_REWARDS.FIRST_JOB_BONUS} ` +
                `awarded to referrer ${cleaner.referredBy}`;
            functions.logger.info(logMessage);
            return null;
        }
        catch (error) {
            functions.logger.error("Error processing first job bonus:", error);
            return null;
        }
    }
    return null;
});
/**
 * HTTP function to get user's referral stats
 */
exports.getReferralStats = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be authenticated");
    }
    try {
        // Get user's referrals
        const referralsSnapshot = await db
            .collection("referrals")
            .where("referrerId", "==", context.auth.uid)
            .get();
        const referrals = [];
        let totalEarned = 0;
        referralsSnapshot.forEach((doc) => {
            const referral = Object.assign({ id: doc.id }, doc.data());
            referrals.push(referral);
        });
        // Get user's referral credits
        const creditsSnapshot = await db
            .collection("credits")
            .where("userId", "==", context.auth.uid)
            .where("type", "in", ["referral_reward", "first_job_bonus"])
            .where("status", "==", "active")
            .get();
        creditsSnapshot.forEach((doc) => {
            totalEarned += doc.data().amount || 0;
        });
        // Get user data
        const userDoc = await db.collection("users").doc(context.auth.uid).get();
        const userData = userDoc.data();
        return {
            totalReferrals: referrals.length,
            completedReferrals: referrals.filter((r) => r.status === "completed").length,
            pendingReferrals: referrals.filter((r) => r.status === "pending").length,
            totalEarned,
            availableCredits: (userData === null || userData === void 0 ? void 0 : userData.totalCredits) || 0,
            referrals: referrals.map((r) => ({
                email: r.refereeEmail,
                role: r.refereeRole,
                status: r.status,
                createdAt: r.createdAt,
            })),
        };
    }
    catch (error) {
        functions.logger.error("Error getting referral stats:", error);
        throw new functions.https.HttpsError("internal", "Failed to get referral stats");
    }
});
//# sourceMappingURL=referralRewards.js.map