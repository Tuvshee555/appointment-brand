ALTER TABLE "salon"."customers" ADD COLUMN "demo_visitor_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "salon"."payments" ADD COLUMN "qr_image" text;--> statement-breakpoint
ALTER TABLE "salon"."payments" ADD COLUMN "links" jsonb;--> statement-breakpoint
ALTER TABLE "salon"."service_addons" ADD COLUMN "normal_price" integer;--> statement-breakpoint
ALTER TABLE "salon"."services" ADD COLUMN "normal_price" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "customers_phone" ON "salon"."customers" USING btree ("salon_id","phone") WHERE "salon"."customers"."demo_visitor_hash" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "customers_visitor_phone" ON "salon"."customers" USING btree ("salon_id","phone","demo_visitor_hash") WHERE "salon"."customers"."demo_visitor_hash" is not null;