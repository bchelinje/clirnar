# Email Notification Setup Guide

The email notification system is now implemented and ready to use. Emails are queued in Firestore and can be sent using Firebase Extensions or a custom email service.

## Email Templates Implemented

1. **Welcome Email** - Sent when a user registers
2. **Job Posted** - Notify nearby cleaners of new jobs
3. **Job Accepted** - Notify client when cleaner accepts job
4. **Job Completed** - Notify client to rate the service
5. **Payment Confirmed** - Notify client that payment is in escrow
6. **Payment Received** - Notify cleaner when payment is transferred

## Setup Options

### Option 1: Firebase Extension (Recommended - Easiest)

1. Install the "Trigger Email from Firestore" extension:
```bash
firebase ext:install firestore-send-email
```

2. During setup, configure:
   - **SMTP Connection URI**: Your email provider's SMTP URL
     - Gmail: `smtps://username:password@smtp.gmail.com:465`
     - SendGrid: `smtps://apikey:YOUR_API_KEY@smtp.sendgrid.net:465`
     - Mailgun: `smtps://postmaster@YOUR_DOMAIN:YOUR_API_KEY@smtp.mailgun.org:465`

   - **Email documents collection**: `mail`
   - **Default FROM**: `noreply@clirnar.com`

3. Deploy:
```bash
firebase deploy --only extensions
```

### Option 2: SendGrid API (Professional)

1. Sign up at https://sendgrid.com (Free tier: 100 emails/day)

2. Get your API key from SendGrid dashboard

3. Install SendGrid extension:
```bash
firebase ext:install sendgrid-email-send
```

4. Configure with your SendGrid API key

### Option 3: Custom Email Service

If you prefer a custom solution, create a Cloud Function that watches the `mail` collection:

```typescript
export const processMailQueue = functions.firestore
  .document('mail/{mailId}')
  .onCreate(async (snap, context) => {
    const mailData = snap.data();

    // Send email using your preferred service
    // (NodeMailer, SendGrid SDK, etc.)

    // Update status
    await snap.ref.update({ status: 'sent' });
  });
```

## Environment Variables

Add these to your Firebase Functions config:

```bash
firebase functions:config:set email.from="noreply@clirnar.com"
firebase functions:config:set email.smtp="your-smtp-url"
```

## Testing Emails

To test the email system:

1. Create a test user account
2. Post a job
3. Accept a job
4. Check the `mail` collection in Firestore
5. Verify emails are being sent

## Email Collection Schema

Emails are stored in the `mail` collection with this structure:

```json
{
  "to": "user@example.com",
  "message": {
    "subject": "Welcome to Clirnar!",
    "html": "<html>...</html>"
  },
  "status": "pending",
  "createdAt": "2025-01-01T00:00:00Z"
}
```

## Customizing Email Templates

Email templates are defined in `/firebase/functions/src/emailService.ts`. To customize:

1. Edit the `EMAIL_TEMPLATES` object
2. Modify HTML/CSS as needed
3. Redeploy functions:
```bash
cd firebase/functions
npm run build
firebase deploy --only functions
```

## Production Recommendations

1. **Use a professional email service** (SendGrid, Mailgun, Amazon SES)
2. **Set up SPF and DKIM records** for your domain
3. **Monitor bounce rates** and unsubscribes
4. **Implement email preferences** (let users opt-out of marketing emails)
5. **Add unsubscribe links** to marketing emails (required by law)

## Troubleshooting

### Emails not sending

1. Check the `mail` collection in Firestore - are emails being created?
2. Check Firebase Functions logs: `firebase functions:log`
3. Verify your SMTP credentials are correct
4. Check spam folder

### Emails going to spam

1. Set up SPF, DKIM, and DMARC records
2. Use a professional email service
3. Don't send too many emails too quickly
4. Include an unsubscribe link

## Cost Estimates

- **SendGrid Free**: 100 emails/day (enough for testing)
- **SendGrid Essentials**: $19.95/month for 50,000 emails
- **Mailgun**: $35/month for 50,000 emails
- **Amazon SES**: $0.10 per 1,000 emails (cheapest)

## Next Steps

1. Choose an email provider
2. Install the Firebase extension or set up custom solution
3. Configure SMTP/API credentials
4. Test with a few emails
5. Set up custom domain email (optional)
6. Monitor deliverability
