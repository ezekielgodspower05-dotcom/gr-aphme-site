import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

export async function GET(req: NextRequest) {
  const fileUrl = req.nextUrl.searchParams.get('url')
  const expiresAt = req.nextUrl.searchParams.get('expires')
  const signature = req.nextUrl.searchParams.get('signature')

  if (!fileUrl || !expiresAt || !signature) {
    return NextResponse.json({ error: 'Invalid link' }, { status: 400 })
  }

  // 1. Check if the link has expired
  if (Date.now() > Number(expiresAt)) {
    return NextResponse.json({ error: 'This download link has expired. Please contact support.' }, { status: 403 })
  }

  // 2. Verify the signature to ensure it wasn't tampered with
  const secret = process.env.PAYLOAD_SECRET || 'fallback-secret-key'
  const payloadString = `${fileUrl}:${expiresAt}`
  const expectedSignature = crypto.createHmac('sha256', secret).update(payloadString).digest('hex')

  if (signature !== expectedSignature) {
    return NextResponse.json({ error: 'Invalid link signature' }, { status: 403 })
  }

  // 3. Fetch the actual file from your storage (Vercel Blob)
  try {
    const fileResponse = await fetch(fileUrl)
    
    if (!fileResponse.ok) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    // 4. Stream the file back to the customer
    return new Response(fileResponse.body, {
      headers: {
        'Content-Type': fileResponse.headers.get('content-type') || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${fileUrl.split('/').pop()}"`,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to download file' }, { status: 500 })
  }
}