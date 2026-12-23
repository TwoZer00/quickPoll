# Privacy Policy

**Last Updated:** December 2026

## 1. Overview

QuickPoll ("we", "our", or "us") provides a platform that allows users to create and participate in polls of multiple types (multiple choice, word cloud, rating, ranking, quiz, and quiz sessions). Polls have a configurable duration and close automatically when that time expires.

We value your privacy and are committed to protecting any information collected when you use our service.

## 2. Information We Collect

We minimize data collection and only use information necessary to provide our services.

When you use QuickPoll:

- We use **Supabase** for authentication and data storage.
- We use **anonymous sign-in**, so we do not collect personally identifiable information such as your name, email address, or contact details.
- We use **Cloudinary** to host images attached to poll options.
- We use **Umami Analytics** for privacy-friendly usage analytics — no cookies, no personal data, no cross-site tracking.
- If a poll creator configures a **webhook**, QuickPoll will POST poll results to the external URL they provide when the poll closes. We do not control those external endpoints.
- If you access QuickPoll through the **public API**, the consuming application may pass an `external_user_id` to identify voters on their end. QuickPoll stores this identifier solely to enforce voter uniqueness and does not link it to any personal identity.

## 3. How We Use Information

We use collected data to:

- Operate and maintain the poll platform.
- Prevent spam or abuse.
- Analyze app performance and usage patterns (in aggregated, anonymous form).

We do **not** sell, rent, or trade your information to any third parties.

## 4. Cookies and Local Storage

QuickPoll uses `localStorage` to remember polls you created or voted on (persistent poll history that survives browser restarts), your language preference, and display settings. No tracking cookies are used.

## 5. Data Storage and Security

- Your data is stored securely using Supabase infrastructure (PostgreSQL on AWS).
- We rely on Supabase's built-in security, RLS policies, and encryption to protect poll data.
- Poll responses are retained as long as necessary for the service to function.
- If a poll is created with **self-destruct** enabled, all associated data (questions, options, responses) is permanently and automatically deleted after the configured delay.

## 6. Public Data

Poll results are made **public** once a poll closes, unless:

- The poll has **self-destruct** enabled — in that case all data is permanently deleted and no results remain public.
- The poll is **blind** — results are hidden from participants while the poll is open, but become public once it closes (unless self-destruct is also enabled).

Do not include personal or sensitive information in your poll questions or responses if you do not wish it to be shared.

## 7. Children's Privacy

QuickPoll is not directed at children under 13. We do not knowingly collect information from children. If you believe a child has provided data through our service, please contact us so we can remove it.

## 8. Third-Party Services

Our app uses the following third-party services:

- **Supabase** (Supabase Inc.) — Authentication, database, and realtime. [Supabase Privacy Policy](https://supabase.com/privacy)
- **Cloudinary** (Cloudinary Ltd.) — Image hosting and optimization for poll images. [Cloudinary Privacy Policy](https://cloudinary.com/privacy)
- **Umami** — Privacy-friendly analytics, no cookies, no personal data. [Umami Privacy](https://umami.is/privacy)
- **Netlify** — Hosting. [Netlify Privacy Policy](https://www.netlify.com/privacy/)

## 9. Changes to This Policy

We may update this Privacy Policy from time to time. Continued use of the app after changes are posted means you accept the updated policy.

## 10. Contact

For questions or concerns about this Privacy Policy, contact us at: [twozer00.dev](https://twozer00.dev)
