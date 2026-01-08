import * as admin from "firebase-admin";

admin.initializeApp();

// Import function modules
import * as jobMatching from "./jobMatching";
import * as notifications from "./notifications";
import * as payments from "./payments";
import * as cleanup from "./cleanup";
import * as locationAlerts from "./locationAlerts";
import * as referralRewards from "./referralRewards";
import * as emailService from "./emailService";

// Job Matching Functions
export const onJobCreated = jobMatching.onJobCreated;
export const findNearbyCleaners = jobMatching.findNearbyCleaners;

// Notification Functions
export const sendJobNotification = notifications.sendJobNotification;
export const onJobAccepted = notifications.onJobAccepted;
export const onJobCompleted = notifications.onJobCompleted;

// Location & Alerts Functions
export const notifyNearbyCleaners = locationAlerts.notifyNearbyCleaners;
export const updateCleanerLocation = locationAlerts.updateCleanerLocation;
export const getNearbyJobs = locationAlerts.getNearbyJobs;

// Referral & Rewards Functions
export const generateReferralLink = referralRewards.generateReferralLink;
export const processReferralSignup = referralRewards.processReferralSignup;
export const processFirstJobBonus = referralRewards.processFirstJobBonus;
export const getReferralStats = referralRewards.getReferralStats;

// Payment Functions
export const createPaymentIntent = payments.createPaymentIntent;
export const handleStripeWebhook = payments.handleStripeWebhook;
export const processPayment = payments.processPayment;

// Cleanup Functions
export const cleanupOldJobs = cleanup.cleanupOldJobs;

// Email Functions
export const sendJobEmail = emailService.sendJobEmail;
export const sendWelcomeEmail = emailService.sendWelcomeEmail;
