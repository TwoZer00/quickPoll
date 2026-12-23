import { useState } from 'react'
import { Dialog, IconButton, Box, Skeleton } from '@mui/material'
import { Close, ZoomIn } from '@mui/icons-material'
import PropTypes from 'prop-types'

export function ImageLightbox ({ src, alt = '', sx = {} }) {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  return (
    <>
      <Box sx={{ position: 'relative', ...sx }}>
        {!loaded && <Skeleton variant='rectangular' sx={{ position: 'absolute', inset: 0, borderRadius: 'inherit' }} />}
        <Box
          component='img'
          src={src}
          alt={alt}
          tabIndex={0}
          role='button'
          aria-label={alt ? `Expand image: ${alt}` : 'Expand image'}
          onLoad={() => setLoaded(true)}
          onClick={() => setOpen(true)}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setOpen(true)}
          sx={{ cursor: 'zoom-in', opacity: loaded ? 1 : 0, transition: 'opacity 0.3s ease', width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </Box>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth={false}
        PaperProps={{ sx: { bgcolor: 'transparent', boxShadow: 'none', m: 1 } }}
        slotProps={{ backdrop: { sx: { bgcolor: 'rgba(0,0,0,0.85)' } } }}
      >
        <Box sx={{ position: 'relative' }}>
          <IconButton
            onClick={() => setOpen(false)}
            size='small'
            aria-label='Close image'
            sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(0,0,0,0.5)', color: '#fff', zIndex: 1, '&:hover': { bgcolor: 'rgba(0,0,0,0.75)' } }}
          >
            <Close fontSize='small' />
          </IconButton>
          <Box
            component='img'
            src={src}
            alt={alt}
            sx={{ display: 'block', maxWidth: '90vw', maxHeight: '90dvh', borderRadius: 1, objectFit: 'contain' }}
          />
        </Box>
      </Dialog>
    </>
  )
}

export function ZoomableImage ({ src, alt = '', sx = {} }) {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  return (
    <>
      <Box sx={{ position: 'relative', ...sx }}>
        {!loaded && <Skeleton variant='rectangular' sx={{ position: 'absolute', inset: 0, borderRadius: 'inherit' }} />}
        <Box component='img' src={src} alt={alt} onLoad={() => setLoaded(true)} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: loaded ? 1 : 0, transition: 'opacity 0.3s ease' }} />
        {loaded && (
          <IconButton
            size='small'
            onClick={() => setOpen(true)}
            sx={{ position: 'absolute', bottom: 6, right: 6, bgcolor: 'rgba(0,0,0,0.45)', color: '#fff', '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' } }}
          >
            <ZoomIn fontSize='small' />
          </IconButton>
        )}
      </Box>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth={false}
        PaperProps={{ sx: { bgcolor: 'transparent', boxShadow: 'none', m: 1 } }}
        slotProps={{ backdrop: { sx: { bgcolor: 'rgba(0,0,0,0.85)' } } }}
      >
        <Box sx={{ position: 'relative' }}>
          <IconButton
            onClick={() => setOpen(false)}
            size='small'
            aria-label='Close image'
            sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(0,0,0,0.5)', color: '#fff', zIndex: 1, '&:hover': { bgcolor: 'rgba(0,0,0,0.75)' } }}
          >
            <Close fontSize='small' />
          </IconButton>
          <Box
            component='img'
            src={src}
            alt={alt}
            sx={{ display: 'block', maxWidth: '90vw', maxHeight: '90dvh', borderRadius: 1, objectFit: 'contain' }}
          />
        </Box>
      </Dialog>
    </>
  )
}

ImageLightbox.propTypes = { src: PropTypes.string.isRequired, alt: PropTypes.string, sx: PropTypes.object }
ZoomableImage.propTypes = { src: PropTypes.string.isRequired, alt: PropTypes.string, sx: PropTypes.object }
