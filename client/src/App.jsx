import { useState, useRef, useCallback, useEffect } from 'react'
import axios from 'axios'

const intervalOptions = [
  { value: '0.25', label: '0.25s', desc: 'Ultra smooth' },
  { value: '0.5', label: '0.5s', desc: 'Balanced' },
  { value: '1', label: '1s', desc: 'Fast' },
]

function Dropdown({ value, onChange, disabled }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const selected = intervalOptions.find(o => o.value === value)

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative flex-1">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(!open)}
        className="w-full flex items-center justify-between bg-neutral-900 border border-neutral-800 text-white text-sm rounded-lg px-4 py-2.5 outline-none hover:border-neutral-600 disabled:opacity-40 transition-colors"
      >
        <span>{selected?.label} <span className="text-neutral-500">— {selected?.desc}</span></span>
        <svg className={`w-4 h-4 text-neutral-500 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden shadow-2xl">
          {intervalOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false) }}
              className={`w-full text-left px-4 py-3 text-sm hover:bg-neutral-800 transition-colors flex justify-between items-center ${opt.value === value ? 'text-white bg-neutral-800' : 'text-neutral-400'}`}
            >
              <span>{opt.label} <span className="text-neutral-600">— {opt.desc}</span></span>
              {opt.value === value && (
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [status, setStatus] = useState('')
  const [progress, setProgress] = useState(0)
  const [totalFrames, setTotalFrames] = useState(0)
  const [outputUrl, setOutputUrl] = useState(null)
  const [error, setError] = useState(null)
  const [frameInterval, setFrameInterval] = useState('0.5')
  const [stats, setStats] = useState(null)
  const fileInputRef = useRef(null)

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (file && file.type.startsWith('video/')) {
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
      setOutputUrl(null)
      setError(null)
      setStats(null)
    }
  }

  const listenToProgress = useCallback((jobId) => {
    const poll = setInterval(async () => {
      try {
        const res = await axios.get(`/api/progress/${jobId}`)
        const d = res.data

        if (d.status === 'extracting') setStatus('Extracting frames...')
        else if (d.status === 'styling') {
          setStatus(`Styling frame ${d.progress} of ${d.total}`)
          setProgress(d.progress)
          setTotalFrames(d.total)
        } else if (d.status === 'assembling') setStatus('Assembling final video...')
        else if (d.status === 'done') {
          setOutputUrl(d.outputUrl)
          setStats(d.stats)
          setStatus('')
          setProcessing(false)
          clearInterval(poll)
        } else if (d.status === 'error') {
          setError(d.error)
          setStatus('')
          setProcessing(false)
          clearInterval(poll)
        }
      } catch {
        // ignore polling errors
      }
    }, 1000)
  }, [])

  const handleProcess = async () => {
    if (!selectedFile) return
    setProcessing(true)
    setStatus('Uploading...')
    setError(null)
    setOutputUrl(null)
    setStats(null)
    setProgress(0)
    setTotalFrames(0)

    const fd = new FormData()
    fd.append('video', selectedFile)
    fd.append('frameInterval', frameInterval)

    try {
      const res = await axios.post('/api/process-video', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000,
      })
      if (res.data.jobId) listenToProgress(res.data.jobId)
    } catch (err) {
      setError(err.response?.data?.error || 'Processing failed')
      setStatus('')
      setProcessing(false)
    }
  }

  const handleDownload = () => {
    if (!outputUrl) return
    const a = document.createElement('a')
    a.href = outputUrl
    a.download = 'processed-video.mp4'
    a.click()
  }

  const pct = totalFrames > 0 ? Math.round((progress / totalFrames) * 100) : 0

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-[680px] mx-auto px-5 py-14">

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black tracking-tight mb-1">EFFECTS STUDIO</h1>
          <p className="text-[11px] tracking-[3px] uppercase text-neutral-600">
            AI-Powered Video Effects
          </p>
        </div>

        {/* Upload */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`
            border rounded-xl p-10 mb-5 cursor-pointer text-center transition-all duration-200
            ${selectedFile
              ? 'border-white/30 hover:border-white/60'
              : 'border-neutral-800 hover:border-neutral-600'}
          `}
        >
          <input
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            ref={fileInputRef}
            className="hidden"
          />
          <svg className="w-7 h-7 mx-auto mb-3 text-neutral-500" fill="currentColor" viewBox="0 0 24 24">
            <path d="M14,13V17H10V13H7L12,8L17,13M19.35,10.03C18.67,6.59 15.64,4 12,4C9.11,4 6.6,5.64 5.35,8.03C2.34,8.36 0,10.9 0,14A6,6 0 0,0 6,20H19A5,5 0 0,0 24,15C24,12.36 21.95,10.22 19.35,10.03Z" />
          </svg>
          <p className={`text-sm ${selectedFile ? 'text-white' : 'text-neutral-500'}`}>
            {selectedFile ? selectedFile.name : 'Click to upload video'}
          </p>
          {selectedFile && (
            <span className="inline-block mt-2 text-[11px] text-neutral-500 bg-neutral-900 px-3 py-1 rounded-full">
              {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
            </span>
          )}
        </div>

        {/* Settings */}
        <div className="flex items-center gap-4 mb-5">
          <span className="text-xs text-neutral-500 whitespace-nowrap">Frame Interval</span>
          <Dropdown
            value={frameInterval}
            onChange={setFrameInterval}
            disabled={processing}
          />
        </div>

        {/* Button */}
        <button
          onClick={handleProcess}
          disabled={!selectedFile || processing}
          className="w-full h-14 rounded-xl font-bold text-sm tracking-wide transition-all duration-200 mb-6 disabled:bg-neutral-900 disabled:text-neutral-600 disabled:cursor-not-allowed bg-white text-black hover:bg-neutral-200 active:scale-[0.99]"
        >
          {processing ? 'PROCESSING...' : 'APPLY EFFECTS'}
        </button>

        {/* Progress */}
        {processing && status && (
          <div className="mb-6 p-5 bg-neutral-950 border border-neutral-900 rounded-xl">
            <div className="flex justify-between mb-3">
              <span className="text-sm text-neutral-400">{status}</span>
              {totalFrames > 0 && (
                <span className="text-sm font-bold text-white">{pct}%</span>
              )}
            </div>
            <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-300 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
            {totalFrames > 0 && (
              <p className="text-[11px] text-neutral-600 mt-2">
                {progress} / {totalFrames} frames
              </p>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-950/30 border border-red-900/30 rounded-xl">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Original */}
        {previewUrl && (
          <div className="mb-6">
            <p className="text-[11px] tracking-[1px] uppercase text-neutral-600 mb-2">Original</p>
            <div className="rounded-xl overflow-hidden border border-neutral-900">
              <video src={previewUrl} controls className="w-full block" />
            </div>
          </div>
        )}

        {/* Output */}
        {outputUrl && (
          <div className="mb-6">
            <div className="border-t border-neutral-900 mb-6" />
            <p className="text-[11px] tracking-[1px] uppercase text-neutral-600 mb-2">Processed</p>
            <div className="rounded-xl overflow-hidden border border-neutral-800 mb-4">
              <video src={outputUrl} controls className="w-full block" />
            </div>

            {stats && (
              <div className="flex justify-center gap-3 mb-4">
                <span className="text-[11px] text-neutral-500 bg-neutral-900 px-3 py-1 rounded-full">
                  {stats.framesProcessed} frames
                </span>
                <span className="text-[11px] text-neutral-500 bg-neutral-900 px-3 py-1 rounded-full">
                  {stats.processingTime}s
                </span>
              </div>
            )}

            <button
              onClick={handleDownload}
              className="w-full h-12 rounded-xl border border-neutral-800 text-white text-sm tracking-wide font-medium hover:bg-neutral-900 hover:border-neutral-700 transition-all duration-200"
            >
              DOWNLOAD
            </button>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-[10px] text-neutral-800 mt-12">
          Powered by Google Nano Banana AI
        </p>
      </div>
    </div>
  )
}
