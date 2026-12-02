import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tils" ADD COLUMN "cover_image_id" integer;
  ALTER TABLE "tils" ADD CONSTRAINT "tils_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "tils_cover_image_idx" ON "tils" USING btree ("cover_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tils" DROP CONSTRAINT "tils_cover_image_id_media_id_fk";
  
  DROP INDEX "tils_cover_image_idx";
  ALTER TABLE "tils" DROP COLUMN "cover_image_id";`)
}
