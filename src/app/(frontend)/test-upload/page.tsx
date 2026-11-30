'use client'

import { useState } from 'react'

export default function TestUploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState('')
  const [result, setResult] = useState<any>(null)

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return

    setStatus('Uploading and processing...')
    setResult(null)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('alt', 'Watermark Test Image')

    try {
      const res = await fetch('/api/upload-watermarked', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        setStatus(`Error: ${data.error || 'Failed'}`)
        return
      }

      setStatus('Success! Here is the watermarked result:')
      setResult(data)
    } catch (err) {
      setStatus('Failed to connect to server')
    }
  }

  return (
    <main
      style={{
        maxWidth: 600,
        margin: '4rem auto',
        padding: '2rem',
        background: '#111',
        borderRadius: 12,
        color: '#fff',
      }}
    >
      <h1 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Watermark Test</h1>

      <form onSubmit={handleUpload} style={{ display: 'grid', gap: '1rem' }}>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          style={{ padding: '1rem', border: '1px solid #333', borderRadius: 6, background: '#000' }}
        />
        <button
          type="submit"
          disabled={!file || status.includes('Uploading')}
          style={{
            padding: '1rem',
            background: '#fff',
            color: '#000',
            fontWeight: 'bold',
            borderRadius: 6,
            cursor: 'pointer',
          }}
        >
          Upload & Watermark
        </button>
      </form>

      {status && <p style={{ marginTop: '1.5rem', opacity: 0.8 }}>{status}</p>}

      {result && result.url && (
        <div style={{ marginTop: '2rem' }}>
          <p style={{ marginBottom: '1rem' }}>Check the image below:</p>
          <img
            src={result.url}
            alt="Watermarked Result"
            style={{ width: '100%', borderRadius: 8, border: '1px solid #333' }}
          />
        </div>
      )}
    </main>
  )
}
