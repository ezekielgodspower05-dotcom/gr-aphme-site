import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { AddToCartForm } from './AddToCartForm'

export const dynamic = 'force-dynamic'

type Params = Promise<{ slug: string }>

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params
  const payload = await getPayload({ config })

  const result = await payload.find({
    collection: 'products',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
  })

  const product = result.docs[0]
  if (!product) notFound()

  const isDigital = product.type === 'digital'

  // Get all images for the gallery
  const galleryImages = product.images?.map((img: any) => img.image).filter(Boolean) || []
  
  // If it's a digital product and has a preview image, use that instead
  const previewImage = isDigital && product.previewImage && typeof product.previewImage === 'object' ? product.previewImage : null
  
  const mainImage = previewImage || galleryImages[0] || null
  const otherImages = galleryImages.slice(1)

  return (
    <main style={{ background: '#000', color: '#fff', minHeight: '100vh', paddingBottom: '6rem' }}>
      
      {/* Breadcrumb */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '2rem 1.5rem 0 1.5rem' }}>
        <Link href="/shop" style={{ opacity: 0.5, textDecoration: 'none', fontSize: '0.85rem', display: 'inline-block', letterSpacing: '0.05em' }}>
          ← BACK TO COLLECTION
        </Link>
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '2rem 1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '4rem' }}>
        
        {/* LEFT: Image Gallery */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Main Image */}
          <div style={{ position: 'relative', width: '100%', aspectRatio: '4 / 5', borderRadius: 12, overflow: 'hidden', background: '#111' }}>
            {mainImage?.url ? (
              <Image 
                src={mainImage.url} 
                alt={mainImage.alt || product.title} 
                fill 
                style={{ objectFit: 'cover' }} 
                priority 
              />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.3 }}>
                No Image
              </div>
            )}
            
            {/* Type Badge */}
            <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', padding: '0.4rem 1rem', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {isDigital ? 'Digital Asset' : 'Physical Apparel'}
            </div>
          </div>

          {/* Thumbnail Gallery (If multiple images exist) */}
          {otherImages.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '1rem' }}>
              {otherImages.map((img: any, idx: number) => (
                <div key={idx} style={{ position: 'relative', aspectRatio: '1 / 1', borderRadius: 8, overflow: 'hidden', background: '#111', border: '1px solid #222' }}>
                  <Image src={img.url} alt={`${product.title} view ${idx + 2}`} fill style={{ objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: Product Details (Sticky) */}
        <div style={{ position: 'sticky', top: '4rem', alignSelf: 'start' }}>
          <h1 style={{ fontSize: 'clamp(2.5rem, 4vw, 4rem)', fontWeight: 800, lineHeight: 1.1, margin: '0 0 1rem 0', letterSpacing: '-0.02em' }}>
            {product.title}
          </h1>
          
          <p style={{ fontSize: '1.5rem', fontWeight: 500, opacity: 0.8, margin: '0 0 2rem 0' }}>
            ${product.price.toFixed(2)}
          </p>

          <div style={{ marginBottom: '3rem', lineHeight: 1.8, opacity: 0.6, fontSize: '1.05rem' }}>
            <RichText data={product.description} />
          </div>

          <AddToCartForm product={product} />
          
          {/* Digital Delivery Notice */}
          {isDigital && (
            <div style={{ marginTop: '2rem', padding: '1.5rem', background: '#111', borderRadius: 12, border: '1px solid #222', fontSize: '0.9rem' }}>
              <p style={{ margin: 0, fontWeight: 600, marginBottom: '0.5rem', color: '#fff' }}>Instant Delivery</p>
              <p style={{ margin: 0, opacity: 0.6, lineHeight: 1.6 }}>
                You will receive a secure, expiring download link for the editable files immediately after purchase.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}