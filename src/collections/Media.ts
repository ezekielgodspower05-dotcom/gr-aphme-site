import type { CollectionConfig } from 'payload'
import sharp from 'sharp'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    create: ({ req }) => Boolean(req.user),
    read: () => true,
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  upload: true,
  fields: [
    {
      name: 'alt',
      type: 'text',
    },
    {
      name: 'applyWatermark',
      type: 'checkbox',
      label: 'Apply Digital Preview Watermark (Blur + Monogram)',
      defaultValue: false,
      admin: {
        description: 'Check this if this is a preview image for a digital product.',
      },
    },
  ],
  hooks: {
    beforeChange: [
      async ({ req, operation, data }) => {
        // Only run on new uploads, if the checkbox is checked, and if it's an image
        if (
          operation !== 'create' ||
          !req.file ||
          !req.file.mimetype.startsWith('image/') ||
          !data?.applyWatermark
        ) {
          return data
        }

        try {
          const image = sharp(req.file.data)
          const metadata = await image.metadata()
          const width = metadata.width || 1000
          const height = metadata.height || 1000

          const stats = await image.stats()
          const isLightImage = stats.channels[0].mean > 150

          const monogramColor = isLightImage ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.2)'
          const centerLogoColor = isLightImage ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)'

          const centerFontSize = Math.floor(width / 6)
          const monogramFontSize = Math.floor(width / 15)

          const svgWatermark = Buffer.from(`
            <svg width="${width}" height="${height}">
              <defs>
                <pattern id="monogram" width="300" height="300" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
                  <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-size="${monogramFontSize}" font-family="sans-serif" fill="${monogramColor}" font-weight="900" letter-spacing="2">◆ GR ◆</text>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#monogram)" />
              <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-size="${centerFontSize}" font-family="sans-serif" fill="${centerLogoColor}" font-weight="900" letter-spacing="10">
                GR APHME
              </text>
            </svg>
          `)

          // Apply the blur and composite
          const processedBuffer = await sharp(req.file.data)
            .blur(8.0)
            .composite([{ input: svgWatermark, blend: 'over' }])
            .toBuffer()

          // Replace the original file data with the watermarked version
          req.file.data = processedBuffer
          req.file.size = processedBuffer.length

          return data
        } catch (error) {
          req.payload.logger.error({ err: error }, 'Watermarking failed:')
          return data
        }
      },
    ],
  },
}
