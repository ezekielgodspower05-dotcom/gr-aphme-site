import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import Stripe from 'stripe'
import crypto from 'crypto'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: (process.env.STRIPE_API_VERSION || '2025-02-24.acacia') as Stripe.LatestApiVersion,
})

export async function GET(req: NextRequest) {
  const payload = await getPayload({ config })
  const sessionId = req.nextUrl.searchParams.get('session_id')

  if (!sessionId) {
    return NextResponse.json({ error: 'Missing session ID' }, { status: 400 })
  }

  try {
    // 1. Verify the Stripe session is actually paid
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (session.payment_status !== 'paid') {
      return NextResponse.json({ error: 'Payment not verified' }, { status: 403 })
    }

    // 2. Find the digital products
    const products = await payload.find({
      collection: 'products',
      where: { type: { equals: 'digital' } },
      depth: 2,
    })

    const secret = process.env.PAYLOAD_SECRET || 'fallback-secret-key'
    const digitalFiles = []

    for (const product of products.docs) {
      if (product.digitalFile && typeof product.digitalFile === 'object' && product.digitalFile.url) {
        // 3. Create an expiring link (24 hours)
        const expiresAt = Date.now() + 1000 * 60 * 60 * 2
        const fileUrl = product.digitalFile.url
        
        // Create a signature to verify the link later
        const payloadString = `${fileUrl}:${expiresAt}`
        const signature = crypto.createHmac('sha256', secret).update(payloadString).digest('hex')

        // 4. Build the secure proxy URL
        const secureUrl = `/api/download/file?url=${encodeURIComponent(fileUrl)}&expires=${expiresAt}&signature=${signature}`

        digitalFiles.push({
          title: product.title,
          downloadUrl: secureUrl,
          expiresAt: expiresAt, // Send this to the frontend
        })
      }
    }

    return NextResponse.json({ files: digitalFiles })

  } catch (error: any) {
    console.error('Download verification error:', error)
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
  }
}