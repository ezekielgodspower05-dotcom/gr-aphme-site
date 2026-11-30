import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import sharp from 'sharp'

export async function POST(req: NextRequest) {
  const payload = await getPayload({ config })

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    if (file.type.startsWith('image/')) {
      const image = sharp(buffer)
      const metadata = await image.metadata()
      const width = metadata.width || 1000
      const height = metadata.height || 1000

      // Detect background brightness
      const stats = await image.stats()
      const isLightImage = stats.channels[0].mean > 150

      // Colors
      const monogramColor = isLightImage ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)' // 20% opacity
      const centerLogoColor = isLightImage ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)'

      // Sizing
      const centerFontSize = Math.floor(width / 6)
      // Big monogram text
      const monogramFontSize = Math.floor(width / 15)

      // The Watermark SVG
      const svgWatermark = Buffer.from(`
        <svg width="${width}" height="${height}">
          
          <!-- Layer 1: Massive, perfectly arranged Monogram Pattern -->
          <defs>
            <!-- Box size (300x300) matches the large font size so it doesn't overlap -->
            <pattern id="monogram" width="300" height="300" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
              <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-size="${monogramFontSize}" font-family="sans-serif" fill="${monogramColor}" font-weight="900" letter-spacing="2">◆ GR ◆</text>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#monogram)" />

          <!-- Layer 2: Center Logo -->
          <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-size="${centerFontSize}" font-family="sans-serif" fill="${centerLogoColor}" font-weight="900" letter-spacing="10">
            GR APHME
          </text>

        </svg>
      `)

      // Layer 3: HEAVY BLUR (8.0) - You liked this protection
      const processedBuffer = await sharp(buffer)
        .blur(8.0)
        .composite([{ input: svgWatermark, blend: 'over' }])
        .toBuffer()

      const mediaDoc = await payload.create({
        collection: 'media',
        data: {
          alt: (formData.get('alt') as string) || 'Uploaded image',
        },
        file: {
          data: processedBuffer,
          mimetype: file.type,
          name: file.name,
          size: processedBuffer.length,
        },
      })

      return NextResponse.json(mediaDoc)
    }

    // Non-image files (PSDs) upload normally
    const mediaDoc = await payload.create({
      collection: 'media',
      data: {
        alt: (formData.get('alt') as string) || 'Uploaded file',
      },
      file: {
        data: buffer,
        mimetype: file.type,
        name: file.name,
        size: buffer.length,
      },
    })

    return NextResponse.json(mediaDoc)
  } catch (error: any) {
    console.error('Upload error:', error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
