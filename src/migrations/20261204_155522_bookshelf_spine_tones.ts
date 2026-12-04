import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "books" ALTER COLUMN "spine_color" SET DATA TYPE text;
  ALTER TABLE "books" ALTER COLUMN "spine_color" SET DEFAULT 'auto'::text;
  DROP TYPE "public"."enum_books_spine_color";
  CREATE TYPE "public"."enum_books_spine_color" AS ENUM('auto', 'stone', 'ash', 'charcoal', 'slate', 'sage', 'sand');
  ALTER TABLE "books" ALTER COLUMN "spine_color" SET DEFAULT 'auto'::"public"."enum_books_spine_color";
  ALTER TABLE "books" ALTER COLUMN "spine_color" SET DATA TYPE "public"."enum_books_spine_color" USING "spine_color"::"public"."enum_books_spine_color";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "books" ALTER COLUMN "spine_color" SET DATA TYPE text;
  ALTER TABLE "books" ALTER COLUMN "spine_color" SET DEFAULT 'auto'::text;
  DROP TYPE "public"."enum_books_spine_color";
  CREATE TYPE "public"."enum_books_spine_color" AS ENUM('auto', 'lilac', 'tangerine', 'butter', 'moss', 'sky', 'bubblegum');
  ALTER TABLE "books" ALTER COLUMN "spine_color" SET DEFAULT 'auto'::"public"."enum_books_spine_color";
  ALTER TABLE "books" ALTER COLUMN "spine_color" SET DATA TYPE "public"."enum_books_spine_color" USING "spine_color"::"public"."enum_books_spine_color";`)
}
