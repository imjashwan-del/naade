# Production Launch Checklist

## 1. Production Database
- Disable embedded PGlite for cloud deployment: Set `LOCAL_PGLITE=0`.
- Provide the production Supabase / PostgreSQL `DATABASE_URL` (with pooling enabled).
- Apply database migrations: `npm run db:push` or apply migrations in `drizzle/`.
- Seed the initial production admin user: `npm run admin:create`.
- Ensure `ADMIN_SESSION_SECRET` is set to a 32+ character random string in production environment settings.

## 2. Product Image Storage (Supabase)
- In Supabase Dashboard, create a storage bucket named `product-images` (or as configured in `SUPABASE_STORAGE_BUCKET`).
- Mark the `product-images` bucket as **Public** so product images are accessible to website visitors.
- Add `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to production environment variables.

## 3. PhonePe Payment Gateway (V2 OAuth2)
- Register and complete KYB on the PhonePe Merchant Portal.
- Set `PHONEPE_CLIENT_ID`, `PHONEPE_CLIENT_SECRET`, and `PHONEPE_CLIENT_VERSION=1`.
- Set `PHONEPE_ENV=PRODUCTION`.
- Configure webhook URL in PhonePe developer dashboard: `https://your-domain.com/api/checkout/webhook`.

## 4. Email Notifications (Resend)
- Add and verify your custom sending domain in [Resend](https://resend.com).
- Configure `RESEND_API_KEY` and set `ORDER_EMAIL_FROM="NAADE <orders@your-domain.com>"`.
- Customers receive instant confirmation emails upon payment, and status updates when orders are shipped.

## 5. Domain, Legal & SEO
- Set `NEXT_PUBLIC_SITE_URL` to your production canonical HTTPS domain (e.g. `https://naade.in`).
- Verify that legal pages are populated:
  - `/privacy` (Privacy Policy)
  - `/terms` (Terms and Conditions)
  - `/returns` (Returns, Cancellations & Refund Timelines)
  - `/contact` (Registered business address, phone, and Grievance Officer details)
- Review metadata, OpenGraph tags, and sitemap at `/sitemap.xml`.

## 6. Pre-Launch Verification
- Run `npm run typecheck`, `npm run lint`, and `npm run build`.
- Test an end-to-end checkout transaction with PhonePe Sandbox.
- Verify that admin login, product editing, image uploads, and order status tracking work as expected.
