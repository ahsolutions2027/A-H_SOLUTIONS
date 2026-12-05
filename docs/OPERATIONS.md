# Operations

Use separate Firebase projects and Worker settings for staging and production. Choose the Functions region before deployment. This source defaults to us-central1. Set the catalog URL to that region’s catalog HTTPS endpoint. Supply the web app’s public Firebase settings and Enterprise reCAPTCHA App Check site key before building. Configure email/password sign-in and provision staff identities with a trusted Admin SDK process. The editor custom claim permits editorial work. The admin claim also permits review of inquiries and applications.

Copy functions/.env.example to an environment-specific Firebase settings file. Configure TURNSTILE_SECRET, RESEND_API_KEY and CLOUDINARY_API_SECRET through Firebase Secret Manager. Configure an image-only signed Cloudinary upload preset with an 8 MB ceiling, and set the cloud name for both Functions and the Worker. Configure a private ClamAV endpoint, the private bucket lifecycle, retention period and approved notice version before enabling intake. Use a bucket lifecycle consistent with the approved retention period to expire abandoned uploads. Configure a verified Resend sender and staff mailbox.

To run the integration suite, use Java 21 or newer, Node 22 and the Firebase CLI. In functions/.env.local set INTAKE_ENABLED=1, APPLICATIONS_ENABLED=1, RETENTION_DAYS=1, NOTICE_VERSION=emulator-test and LOCAL_TEST_CHALLENGE=1. In functions/.secret.local set each of the three secret names above to emulator-only. Run the following from the repository root on a fresh emulator instance.

```sh
firebase emulators:exec --project demo-ah-solutions --only auth,functions,firestore,storage 'node tests/firebase-emulators.mjs'
```

The test uses synthetic records. The scanner requires a separate service. Configure the frontend emulator flag and local catalog endpoint when testing browser sign-in. Turnstile test keys support local form submissions.

For a release, build with the intended public configuration, deploy the Firebase rules and functions to the selected project, then publish the Worker from apps/web using its deploy script. Configure PUBLIC_ORIGIN, FIREBASE_CATALOG_URL and the intake flags on the Worker. Keep the previous Worker version and Functions source revision for rollback. Verify DNS, privacy text, email delivery, scanner, actual staff access, signed media and private download before enabling live forms.
