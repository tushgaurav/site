import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { payloadCloudPlugin } from '@payloadcms/payload-cloud'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Articles } from './collections/Articles'
import { Hobbies } from './collections/Hobbies'
import { SocialLinks } from './collections/Social'
import { homepage, about } from './globals/site'
import { ContactMessages } from './collections/Contact'
import { Projects } from './collections/Projects'
import { Quotes } from './collections/Quotes'
import { Tils } from './collections/Tils'
import { Books } from './collections/Books'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const rejectUnauthorized = process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false'
const useSSL =
  process.env.DATABASE_URI?.includes('sslmode=') ||
  process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== undefined

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      graphics: {
        Logo: 'src/components/Logo.tsx#Logo',
      },
    },
  },
  collections: [Users, Media, Articles, SocialLinks, Hobbies, ContactMessages, Projects, Quotes, Tils, Books],
  globals: [homepage, about],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET!,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    push: false,
    pool: {
      connectionString: process.env.DATABASE_URI!,
      ssl: useSSL
        ? {
            rejectUnauthorized,
          }
        : undefined,
    },
  }),
  sharp,
  plugins: [
    payloadCloudPlugin(),
    s3Storage({
      collections: {
        media: true,
      },
      bucket: process.env.S3_BUCKET!,
      config: {
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID!,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
        },
        region: process.env.S3_REGION,
        endpoint: process.env.S3_ENDPOINT,
      },
    }),
  ],
  email: resendAdapter({
    defaultFromAddress: 'hi@mail.tushgaurav.com',
    defaultFromName: 'Tushar Gaurav',
    apiKey: process.env.RESEND_API_KEY || '',
  }),
})
