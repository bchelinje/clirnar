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
exports.cleanupOldJobs = exports.processPayment = exports.handleStripeWebhook = exports.createPaymentIntent = exports.getReferralStats = exports.processFirstJobBonus = exports.processReferralSignup = exports.generateReferralLink = exports.getNearbyJobs = exports.updateCleanerLocation = exports.notifyNearbyCleaners = exports.onJobCompleted = exports.onJobAccepted = exports.sendJobNotification = exports.findNearbyCleaners = exports.onJobCreated = void 0;
const admin = __importStar(require("firebase-admin"));
admin.initializeApp();
// Import function modules
const jobMatching = __importStar(require("./jobMatching"));
const notifications = __importStar(require("./notifications"));
const payments = __importStar(require("./payments"));
const cleanup = __importStar(require("./cleanup"));
const locationAlerts = __importStar(require("./locationAlerts"));
const referralRewards = __importStar(require("./referralRewards"));
// Job Matching Functions
exports.onJobCreated = jobMatching.onJobCreated;
exports.findNearbyCleaners = jobMatching.findNearbyCleaners;
// Notification Functions
exports.sendJobNotification = notifications.sendJobNotification;
exports.onJobAccepted = notifications.onJobAccepted;
exports.onJobCompleted = notifications.onJobCompleted;
// Location & Alerts Functions
exports.notifyNearbyCleaners = locationAlerts.notifyNearbyCleaners;
exports.updateCleanerLocation = locationAlerts.updateCleanerLocation;
exports.getNearbyJobs = locationAlerts.getNearbyJobs;
// Referral & Rewards Functions
exports.generateReferralLink = referralRewards.generateReferralLink;
exports.processReferralSignup = referralRewards.processReferralSignup;
exports.processFirstJobBonus = referralRewards.processFirstJobBonus;
exports.getReferralStats = referralRewards.getReferralStats;
// Payment Functions
exports.createPaymentIntent = payments.createPaymentIntent;
exports.handleStripeWebhook = payments.handleStripeWebhook;
exports.processPayment = payments.processPayment;
// Cleanup Functions
exports.cleanupOldJobs = cleanup.cleanupOldJobs;
//# sourceMappingURL=index.js.map