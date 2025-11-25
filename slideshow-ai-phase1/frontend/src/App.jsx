import { useState } from 'react'
import './App.css'

function App() {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [videoUrl, setVideoUrl] = useState(null)
  const [error, setError] = useState(null)

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files)
    if (files.length < 2) {
      setError('Please select at least 2 images')
      return
    }
    if (files.length > 10) {
      setError('Maximum 10 images allowed')
      return
    }
    setImages(files)
    setError(null)
    setVideoUrl(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (images.length < 2) {
      setError('Please select at least 2 images')
      return
    }

    setLoading(true)
    setError(null)
    setVideoUrl(null)

    const formData = new FormData()
    images.forEach(img => formData.append('images', img))

    try {
      const response = await fetch('http://localhost:3001/api/generate-slideshow', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        throw new Error('Failed to generate slideshow')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      setVideoUrl(url)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header>
        <h1>🏨 Hotel Slideshow Generator</h1>
        <p>Transform hotel images into cinematic slideshows</p>
      </header>

      <main>
        <form onSubmit={handleSubmit} className="upload-form">
          <div className="file-input-wrapper">
            <label htmlFor="images" className="file-label">
              📸 Select Images (2-10)
            </label>
            <input
              id="images"
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              disabled={loading}
            />
          </div>

          {images.length > 0 && (
            <div className="image-preview">
              <p>{images.length} image{images.length > 1 ? 's' : ''} selected</p>
              <div className="preview-grid">
                {images.map((img, idx) => (
                  <div key={idx} className="preview-item">
                    <img src={URL.createObjectURL(img)} alt={`Preview ${idx + 1}`} />
                  </div>
                ))}
              </div>
            </div>
          )}

          <button type="submit" disabled={loading || images.length < 2} className="generate-btn">
            {loading ? '🎬 Generating...' : '✨ Generate Slideshow'}
          </button>
        </form>

        {error && <div className="error">❌ {error}</div>}

        {videoUrl && (
          <div className="result">
            <h2>🎉 Your Slideshow is Ready!</h2>
            <video controls autoPlay className="video-player">
              <source src={videoUrl} type="video/mp4" />
            </video>
            <a href={videoUrl} download="hotel-slideshow.mp4" className="download-btn">
              ⬇️ Download Video
            </a>
          </div>
        )}
      </main>

      <footer>
        <p>Phase 1 - RIFE Frame Interpolation | Apollo Hackathon 2024</p>
      </footer>
    </div>
  )
}

export default App
