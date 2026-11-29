ALTER TABLE "orders" DROP COLUMN IF EXISTS "razorpay_order_id";--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN IF EXISTS "razorpay_payment_id";--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN IF EXISTS "razorpay_signature";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "phone_pe_transaction_id" text;
