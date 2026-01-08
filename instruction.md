# clirnar – Two-Sided Cleaning Marketplace (MVP)

## Overview
clirnar is a mobile-first, two-sided marketplace that connects people looking for cleaners with nearby available cleaners. Clients post cleaning jobs, cleaners accept jobs based on proximity and availability, and the platform takes a percentage commission from completed and paid jobs.

The application must be beautiful, welcoming, fast, and easy to deploy using mostly free services initially.

---

## Goals
- Mobile-friendly (responsive web + future mobile apps)
- Simple and intuitive UX
- Fast MVP launch
- Secure payments with automatic commission
- Location-based job matching
- Scalable architecture

---

## User Roles
### 1. Client
- Posts cleaning jobs
- Pays for jobs
- Rates cleaners

### 2. Cleaner
- Accepts nearby jobs
- Manages availability
- Gets paid after job completion
- Builds reputation via ratings

### 3. Admin (Platform Owner)
- Views all jobs
- Sets commission percentage
- Manages users
- Views earnings dashboard

---

## Tech Stack (Preferred)
### Frontend
- Flutter (Web-first, mobile-ready)
- Material 3 UI
- Responsive layout (mobile, tablet, desktop)

### Backend
- Firebase
    - Firebase Authentication (email + phone)
    - Firestore (NoSQL database)
    - Cloud Functions (matching logic, payments)
    - Firebase Cloud Messaging (push notifications)
    - Firebase Hosting

### Payments
- Stripe Connect
    - Client pays
    - Platform takes commission (10–20%)
    - Cleaner receives payout

### Maps & Location
- Google Maps API or Mapbox
- Distance-based cleaner matching

---

## Core Features

### Authentication
- Email or phone login
- Role selection on signup (Client or Cleaner)
- Friendly onboarding flow

---

### Client Features
- Create and manage profile
- Post a cleaning job:
    - Location
    - Date & time
    - Job type (home, office, deep clean, etc.)
    - Estimated duration
    - Suggested price range
- View matched cleaners
- Pay securely via Stripe
- View job status
- Rate and review cleaner

---

### Cleaner Features
- Create cleaner profile:
    - Name
    - Photo
    - Bio
    - Service radius
- Set availability (days & times)
- Receive nearby job notifications
- Accept or decline jobs
- View upcoming & past jobs
- Get paid after job completion
- Ratings & reputation score

---

### Job Matching Logic
1. Client posts a job
2. System finds cleaners:
    - Within X miles
    - Available at requested time
3. Notify closest matching cleaners
4. First cleaner to accept gets the job
5. Job is locked and confirmed

Matching should be simple initially and expandable later.

---

### Payments & Commission
- Client pays upfront
- Funds held until job completion
- Platform automatically deducts commission
- Cleaner paid via Stripe Connect
- Admin can configure commission percentage

---

## UX / Design Requirements
- Clean, modern, friendly UI
- Warm welcoming onboarding screens
- Clear trust signals:
    - Cleaner ratings
    - Verified badge (future)
- Simple flows (no clutter)
- Accessibility considered

---

## Additional Smart Features (MVP+ Ready)
- Instant clean vs scheduled clean
- Cleaner levels (Bronze, Silver, Gold)
- Referral system (credits)
- Price suggestions based on job type & location
- Push notifications for job updates
- In-app messaging (optional future)

---

## Admin Features
- View all jobs and users
- Manage commission percentage
- Suspend or block users
- Basic analytics:
    - Total jobs
    - Total earnings
    - Active cleaners

---

## Deployment Requirements
- Must run on free tiers initially
- Firebase Hosting for web
- Environment-based config
- Easy CI/CD setup

---

## Non-Functional Requirements
- Secure authentication & payments
- GDPR-friendly data handling
- Scalable database structure
- Modular and clean codebase
- Well-documented code

---

## MVP Scope (Must-Have)
- Auth
- Job posting
- Job matching
- Payments
- Ratings
- Admin dashboard (basic)

---

## Future Enhancements
- ID verification for cleaners
- Subscription plans for cleaners
- In-app chat
- AI-based price estimation
- Job insurance integration
- Native mobile app store releases

---

## Success Metrics
- Job completion rate
- Cleaner retention
- Client repeat usage
- Payment success rate

---

## Notes
This project should prioritize clarity, speed, and trust. Build for rapid iteration and real-world usage. Avoid overengineering. Use sensible defaults and keep the UX welcoming and human.