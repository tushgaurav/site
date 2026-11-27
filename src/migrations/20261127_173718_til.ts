import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_tils_status" AS ENUM('draft', 'published');
  CREATE TABLE "tils" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"status" "enum_tils_status" DEFAULT 'draft' NOT NULL,
  	"published_at" timestamp(3) with time zone,
  	"content" jsonb NOT NULL,
  	"source_url" varchar,
  	"source_label" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tils_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tils_id" integer;
  ALTER TABLE "tils_texts" ADD CONSTRAINT "tils_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tils"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "tils_slug_idx" ON "tils" USING btree ("slug");
  CREATE INDEX "tils_published_at_idx" ON "tils" USING btree ("published_at");
  CREATE INDEX "tils_updated_at_idx" ON "tils" USING btree ("updated_at");
  CREATE INDEX "tils_created_at_idx" ON "tils" USING btree ("created_at");
  CREATE INDEX "tils_texts_order_parent_idx" ON "tils_texts" USING btree ("order","parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tils_fk" FOREIGN KEY ("tils_id") REFERENCES "public"."tils"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_tils_id_idx" ON "payload_locked_documents_rels" USING btree ("tils_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tils" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tils_texts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "tils" CASCADE;
  DROP TABLE "tils_texts" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_tils_fk";
  
  DROP INDEX "payload_locked_documents_rels_tils_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tils_id";
  DROP TYPE "public"."enum_tils_status";`)
}
