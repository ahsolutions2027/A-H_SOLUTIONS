# Application architecture

The Cloudflare Worker serves the public pages, scoped CSS, local fonts and the staff sign-in interface. The public catalog function returns published jobs and content. Firebase Admin runs in Functions. Browser clients use Firebase Auth and App Check to call protected functions. Direct Firestore and Storage access is denied.

| Collection | Purpose |
|---|---|
| roles, content | Staff-authored records with draft and publication controls |
| inquiries | Contact and quote records distinguished by kind |
| applications | Job revision, candidate details, consent, quarantine path and scan status |
| notifications, notificationFailures | Delivery intents and expired attempts |
| rateWindows | Expiring request counters |
| audit | Staff identity, operation, record and time |

Submission references and payload digests distinguish retries from conflicting requests. Firestore transactions commit each submission with its notification. Storage keeps candidate PDFs private. Staff download links require a clean scan and expire after one minute. Public image uploads use signed Cloudinary requests.
