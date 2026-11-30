'use client'

import { useEffect, useState, useRef, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useCart } from '../../_components/CartContext'

function SuccessContent() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const [loading, setLoading] = useState(true)
  const [digitalFiles, setDigitalFiles] = useState<any[]>([])
  const [timeLeft, setTimeLeft] = useState<string>('')
  const { clearCart } = useCart()
  const hasCleared = useRef(false)

  useEffect(() => {
    if (!sessionId) return

    if (!hasCleared.current) {
      hasCleared.current = true
      clearCart()
    }

    fetch(`/api/download?session_id=${sessionId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.files) setDigitalFiles(data.files)
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [sessionId, clearCart])

  // Countdown Timer Logic
  useEffect(() => {
    if (digitalFiles.length === 0) return
    
    // Get the expiration time from the first file (they all expire at the same time)
    const expiresAt = digitalFiles[0].expiresAt
    if (!expiresAt) return

    const interval = setInterval(() => {
      const now = Date.now()
      const difference = expiresAt - now

      if (difference <= 0) {
        setTimeLeft('Expired')
        clearInterval(interval)
      } else {
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24)
        const minutes = Math.floor((difference / 1000 / 60) % 60)
        const seconds = Math.floor((difference / 1000) % 60)
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [digitalFiles])

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '5rem', opacity: 0.6 }}>Verifying your purchase...</div>
  }

  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: '5rem 1.5rem', textAlign: 'center' }}>
      <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🎉</div>
      
      <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Payment Successful!</h1>
      
      <p style={{ opacity: 0.8, fontSize: '1.1rem', lineHeight: 1.6, marginBottom: '2rem' }}>
        Thank you for your order. We've received your payment.
      </p>

      {digitalFiles.length > 0 && (
        <div style={{ background: '#111', padding: '2rem', borderRadius: 12, border: '1px solid #333', marginBottom: '3rem', textAlign: 'left' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <h2 style={{ fontSize: '1.2rem', margin: 0, color: '#fff' }}>Your Digital Downloads</h2>
            
            {/* The Live Timer */}
            <div style={{ background: 'rgba(255, 255, 255, 0.1)', padding: '0.4rem 0.8rem', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600, color: timeLeft === 'Expired' ? '#ff6b6b' : '#4ade80' }}>
              {timeLeft === 'Expired' ? 'Link Expired' : `Expires in: ${timeLeft}`}
            </div>
          </div>

          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '1rem' }}>
            {digitalFiles.map((file, index) => (
              <li key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#000', padding: '1rem', borderRadius: 8, border: '1px solid #222' }}>
                <span style={{ fontWeight: 600 }}>{file.title}</span>
                <a 
                  href={timeLeft === 'Expired' ? '#' : file.downloadUrl} 
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ 
                    padding: '0.5rem 1rem', 
                    background: timeLeft === 'Expired' ? '#333' : '#fff', 
                    color: timeLeft === 'Expired' ? '#888' : '#000', 
                    textDecoration: 'none', 
                    borderRadius: 4, 
                    fontWeight: 700, 
                    fontSize: '0.85rem',
                    pointerEvents: timeLeft === 'Expired' ? 'none' : 'auto'
                  }}
                >
                  {timeLeft === 'Expired' ? 'Expired' : 'Download'}
                </a>
              </li>
            ))}
          </ul>
          <p style={{ opacity: 0.5, fontSize: '0.8rem', marginTop: '1.5rem' }}>
            Please download your files now. For security reasons, these links will expire in 4 hours and cannot be restored.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <Link href="/shop" style={{ padding: '0.85rem 1.5rem', background: '#fff', color: '#000', textDecoration: 'none', fontWeight: 600, borderRadius: 6 }}>
          Continue Shopping
        </Link>
        <Link href="/" style={{ padding: '0.85rem 1.5rem', border: '1px solid #444', color: 'inherit', textDecoration: 'none', fontWeight: 600, borderRadius: 6 }}>
          Back to Home
        </Link>
      </div>
    </main>
  )
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: '5rem', opacity: 0.6 }}>Loading...</div>}>
      <SuccessContent />
    </Suspense>
  )
}