import { useState, useRef, useCallback } from 'react'
import {
  Box,
  Container,
  Heading,
  Text,
  Button,
  VStack,
  HStack,
  Flex,
  Icon,
} from '@chakra-ui/react'
import axios from 'axios'
import './App.css'

function UploadIcon(props) {
  return (
    <Icon viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="M14,13V17H10V13H7L12,8L17,13M19.35,10.03C18.67,6.59 15.64,4 12,4C9.11,4 6.6,5.64 5.35,8.03C2.34,8.36 0,10.9 0,14A6,6 0 0,0 6,20H19A5,5 0 0,0 24,15C24,12.36 21.95,10.22 19.35,10.03Z" />
    </Icon>
  )
}

function App() {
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
    const eventSource = new EventSource(`/api/progress/${jobId}`)

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data)

      if (data.status === 'extracting') {
        setStatus('Extracting frames...')
      } else if (data.status === 'styling') {
        setStatus(`Styling frame ${data.progress} of ${data.total}`)
        setProgress(data.progress)
        setTotalFrames(data.total)
      } else if (data.status === 'assembling') {
        setStatus('Assembling final video...')
      } else if (data.status === 'done') {
        setOutputUrl(data.outputUrl)
        setStats(data.stats)
        setStatus('')
        setProcessing(false)
        eventSource.close()
      } else if (data.status === 'error') {
        setError(data.error)
        setStatus('')
        setProcessing(false)
        eventSource.close()
      }
    }

    eventSource.onerror = () => {
      eventSource.close()
    }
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

    const formData = new FormData()
    formData.append('video', selectedFile)
    formData.append('frameInterval', frameInterval)

    try {
      const response = await axios.post('/api/process-video', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000,
      })

      if (response.data.jobId) {
        listenToProgress(response.data.jobId)
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to process video')
      setStatus('')
      setProcessing(false)
    }
  }

  const handleDownload = () => {
    if (outputUrl) {
      const link = document.createElement('a')
      link.href = outputUrl
      link.download = 'processed-video.mp4'
      link.click()
    }
  }

  const progressPercent = totalFrames > 0 ? Math.round((progress / totalFrames) * 100) : 0

  return (
    <Box minH="100vh" bg="#000" py={10}>
      <Container maxW="720px">
        {/* Header */}
        <VStack gap={2} mb={10}>
          <Heading
            fontSize="3xl"
            fontWeight="800"
            letterSpacing="-1px"
            color="#fff"
          >
            EFFECTS STUDIO
          </Heading>
          <Text color="#666" fontSize="xs" letterSpacing="2px" textTransform="uppercase">
            AI-Powered Video Effects
          </Text>
        </VStack>

        {/* Upload Area */}
        <Box
          border="1px solid"
          borderColor={selectedFile ? '#fff' : '#333'}
          borderRadius="12px"
          p={8}
          mb={6}
          cursor="pointer"
          onClick={() => fileInputRef.current?.click()}
          _hover={{ borderColor: '#666' }}
          transition="all 0.2s"
          textAlign="center"
        >
          <input
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            ref={fileInputRef}
            style={{ display: 'none' }}
          />
          <VStack gap={3}>
            <UploadIcon boxSize={8} color={selectedFile ? '#fff' : '#555'} />
            <Text color={selectedFile ? '#fff' : '#555'} fontSize="sm">
              {selectedFile ? selectedFile.name : 'Drop video or click to upload'}
            </Text>
            {selectedFile && (
              <Box bg="#222" color="#999" px={3} py={1} borderRadius="full" fontSize="xs">
                {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
              </Box>
            )}
          </VStack>
        </Box>

        {/* Settings */}
        <HStack mb={6} gap={4}>
          <Text color="#666" fontSize="sm" whiteSpace="nowrap">Frame Interval</Text>
          <select
            value={frameInterval}
            onChange={(e) => setFrameInterval(e.target.value)}
            disabled={processing}
            className="custom-select"
          >
            <option value="0.25">0.25s — Ultra smooth</option>
            <option value="0.5">0.5s — Balanced</option>
            <option value="1">1s — Fast</option>
          </select>
        </HStack>

        {/* Process Button */}
        <Button
          w="100%"
          size="lg"
          bg="#fff"
          color="#000"
          fontWeight="700"
          onClick={handleProcess}
          disabled={!selectedFile || processing}
          _hover={{ bg: '#e0e0e0' }}
          _disabled={{ bg: '#333', color: '#666', cursor: 'not-allowed' }}
          mb={6}
          borderRadius="10px"
          h="56px"
          fontSize="md"
          letterSpacing="0.5px"
        >
          {processing ? 'PROCESSING...' : 'APPLY EFFECTS'}
        </Button>

        {/* Progress */}
        {processing && status && (
          <Box mb={6} p={5} bg="#0a0a0a" border="1px solid #222" borderRadius="12px">
            <Flex justify="space-between" mb={3}>
              <Text color="#999" fontSize="sm">{status}</Text>
              {totalFrames > 0 && (
                <Text color="#fff" fontSize="sm" fontWeight="700">
                  {progressPercent}%
                </Text>
              )}
            </Flex>
            {/* Progress bar */}
            <Box bg="#222" borderRadius="full" h="6px" overflow="hidden">
              <Box
                bg="#fff"
                h="100%"
                borderRadius="full"
                w={`${progressPercent}%`}
                transition="width 0.3s ease"
              />
            </Box>
            {totalFrames > 0 && (
              <Text color="#555" fontSize="xs" mt={2}>
                {progress} / {totalFrames} frames
              </Text>
            )}
          </Box>
        )}

        {/* Error */}
        {error && (
          <Box mb={6} p={4} bg="#1a0000" border="1px solid #330000" borderRadius="10px">
            <Text color="#ff4444" fontSize="sm">{error}</Text>
          </Box>
        )}

        {/* Original Preview */}
        {previewUrl && (
          <Box mb={6}>
            <Text color="#555" fontSize="xs" mb={2} letterSpacing="1px" textTransform="uppercase">
              Original
            </Text>
            <Box borderRadius="10px" overflow="hidden" border="1px solid #222">
              <video src={previewUrl} controls style={{ width: '100%', display: 'block' }} />
            </Box>
          </Box>
        )}

        {/* Output */}
        {outputUrl && (
          <Box mb={6}>
            <Box borderBottom="1px solid #222" mb={6} />
            <Text color="#555" fontSize="xs" mb={2} letterSpacing="1px" textTransform="uppercase">
              Processed
            </Text>
            <Box borderRadius="10px" overflow="hidden" border="1px solid #333" mb={4}>
              <video src={outputUrl} controls style={{ width: '100%', display: 'block' }} />
            </Box>

            {stats && (
              <HStack gap={4} mb={4} justify="center">
                <Box bg="#111" color="#666" px={3} py={1} borderRadius="full" fontSize="xs">
                  {stats.framesProcessed} frames
                </Box>
                <Box bg="#111" color="#666" px={3} py={1} borderRadius="full" fontSize="xs">
                  {stats.processingTime}s
                </Box>
              </HStack>
            )}

            <Button
              w="100%"
              size="lg"
              variant="outline"
              borderColor="#333"
              color="#fff"
              onClick={handleDownload}
              _hover={{ bg: '#111', borderColor: '#555' }}
              borderRadius="10px"
              h="50px"
              fontSize="sm"
              letterSpacing="0.5px"
            >
              DOWNLOAD
            </Button>
          </Box>
        )}

        {/* Footer */}
        <Text color="#333" fontSize="xs" textAlign="center" mt={10}>
          Powered by Google Nano Banana AI
        </Text>
      </Container>
    </Box>
  )
}

export default App
