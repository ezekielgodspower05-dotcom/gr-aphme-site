import { postgresAdapter } from '@payloadcms/db-postgres'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { resendAdapter } from '@payloadcms/email-resend'
import { stripePlugin } from '@payloadcms/plugin-stripe'
import path from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { buildConfig } from 'payload'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Posts } from './collections/Posts'
import { Categories } from './collections/Categories'
import { Threads } from './collections/Threads'
import { Replies } from './collections/Replies'
import { Products } from './collections/Products'
import { Orders } from './collections/orders'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, Posts, Categories, Threads, Replies, Products, Orders],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  email: resendAdapter({
    defaultFromAddress: 'onboarding@resend.dev', // Test address
    defaultFromName: 'GR Aphme',
    apiKey: process.env.RESEND_API_KEY || '',
  }),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
  }),
  sharp,
  plugins: [
    vercelBlobStorage({
      enabled: true,
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
      collections: {
        media: true,
      },
    }),
        stripePlugin({
      stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
      stripeWebhooksEndpointSecret: process.env.STRIPE_WEBHOOKS_ENDPOINT_SECRET,
      webhooks: {
        'checkout.session.completed': async ({ event, req }) => {
          const session = event.data.object as any

          // 1. Create the order in Payload
          const order = await req.payload.create({
            collection: 'orders',
            data: {
              stripeSessionId: session.id,
              customerEmail: session.customer_details?.email || 'unknown',
              amountTotal: session.amount_total / 100,
              currency: session.currency,
              status: 'paid',
              items: session.line_items?.data?.map((item: any) => ({
                name: item.description,
                quantity: item.quantity,
                amount: item.amount_total / 100,
              })) || [],
              shippingDetails: session.shipping_details || {},
            },
          })

          // 2. Send Emails (Wrapped in Try/Catch)
          try {
            console.log('--- ATTEMPTING TO SEND ADMIN EMAIL ---')
            await req.payload.sendEmail({
              to: 'ezekielgodspower05@gmail.com',
              subject: `🎉 New Order! $${session.amount_total / 100}`,
              html: `<h1>New Order Received</h1><p>Customer: ${session.customer_details?.email}</p>`,
            })
            console.log('--- ADMIN EMAIL SENT SUCCESSFULLY ---')

            console.log('--- ATTEMPTING TO SEND CUSTOMER EMAIL ---')
            await req.payload.sendEmail({
              to: session.customer_details?.email,
              subject: 'Your GR Aphme Order Confirmation',
              html: `<h1>Thank you for your order!</h1>`,
            })
            console.log('--- CUSTOMER EMAIL SENT SUCCESSFULLY ---')

          } catch (emailError: any) {
            console.error('=== EMAIL SENDING FAILED ===')
            console.error(emailError.message || emailError)
            console.error('============================')
          }
        },
      },
    }),
  ],
})