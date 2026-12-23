import { Add, AddPhotoAlternate, CheckCircle, Close, RadioButtonUnchecked, Remove } from '@mui/icons-material'
import { Box, Button, IconButton, InputAdornment, Stack, TextField, Tooltip, Typography } from '@mui/material'
import PropTypes from 'prop-types'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { getDominantColor } from '../../utils/color'

const MAX_OPTIONS = 20

export default function OptionsEditor ({ options, setOptions, hasCorrectAnswer, setHasCorrectAnswer, setMessage, showCorrectToggle = false }) {
  const { t } = useTranslation()
  const optionsRef = useRef()

  const handleAdd = () => {
    setOptions(prev => prev.length >= MAX_OPTIONS ? prev : [...prev, { index: prev[prev.length - 1].index + 1 }])
    requestAnimationFrame(() => optionsRef.current?.scrollTo({ top: optionsRef.current.scrollHeight, behavior: 'smooth' }))
  }

  const handleRemove = (index) => setOptions(prev =>
    prev.filter(item => item.index !== index).map((item, i) => ({ ...item, index: i }))
  )

  const handleChange = (e, index) => {
    const value = e.target.value
    setOptions(prev => prev.map(item => item.index === index ? { ...item, value, error: false } : item))
  }

  const handleImageChange = (e, index) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setMessage({ message: t('create.errors.imageType'), severity: 'error' }); return }
    if (file.size > 5 * 1024 * 1024) { setMessage({ message: t('create.errors.imageSize'), severity: 'error' }); return }
    const preview = URL.createObjectURL(file)
    getDominantColor(file).then(color => {
      setOptions(prev => prev.map(item => item.index === index ? { ...item, imageFile: file, imagePreview: preview, dominantColor: color } : item))
    })
  }

  const handleRemoveImage = (index) => setOptions(prev => prev.map(item => item.index === index ? { ...item, imageFile: null, imagePreview: null } : item))

  return (
    <>
      {showCorrectToggle && (
        <Stack direction='row' alignItems='center' justifyContent='space-between'>
          <Typography variant='caption' color='text.secondary'>{t('create.quizCorrectToggleHint')}</Typography>
          <Button
            size='small' disableRipple
            onClick={() => { setHasCorrectAnswer(v => !v); setOptions(prev => prev.map(o => ({ ...o, is_correct: false }))) }}
            sx={{ color: hasCorrectAnswer ? 'success.main' : 'text.disabled', textTransform: 'none', flexShrink: 0, ml: 1 }}
          >
            <CheckCircle fontSize='small' sx={{ mr: 0.5 }} />
            {t('create.quizCorrectToggle')}
          </Button>
        </Stack>
      )}
      <Box ref={optionsRef} tabIndex={-1} display='flex' flexDirection='column' gap={2} sx={{ py: 1 }}>
        {options.map(item => (
          <Box key={item.index} display='flex' flexDirection='column' gap={1.5}>
            {item.imagePreview && (
              <Box position='relative' sx={{ width: '100%', height: 140, borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                <Box component='img' src={item.imagePreview} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                <Box
                  onClick={() => handleRemoveImage(item.index)}
                  sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.45)', opacity: 0, cursor: 'pointer', transition: 'opacity .15s', '&:hover': { opacity: 1 } }}
                >
                  <Close sx={{ fontSize: 20, color: '#fff' }} />
                </Box>
              </Box>
            )}
            <TextField
              fullWidth size='small'
              error={!!item.error} helperText={item.error || ''}
              onChange={(e) => handleChange(e, item.index)}
              variant='outlined' label={t('create.optionLabel', { n: item.index + 1 })} autoComplete='off'
              name={`option ${item.index}`} value={item.value || ''}
              inputProps={{ maxLength: 200 }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position='end' sx={{ gap: 0.5 }} tabIndex={-1}>
                    {hasCorrectAnswer && (
                      <Tooltip title={t('create.quizCorrectLabel')}>
                        <IconButton
                          edge='end' size='small' tabIndex={-1}
                          onClick={() => setOptions(prev => prev.map(o => ({ ...o, is_correct: o.index === item.index })))}
                          sx={{ color: item.is_correct ? 'success.main' : 'text.disabled' }}
                        >
                          {item.is_correct ? <CheckCircle fontSize='small' /> : <RadioButtonUnchecked fontSize='small' />}
                        </IconButton>
                      </Tooltip>
                    )}
                    {!item.imagePreview && (
                      <IconButton component='label' edge='end' size='small' sx={{ color: 'text.disabled' }} tabIndex={-1}>
                        <AddPhotoAlternate fontSize='small' />
                        <input type='file' hidden accept='image/*' onChange={(e) => handleImageChange(e, item.index)} />
                      </IconButton>
                    )}
                    {options.length > 2 && (
                      <IconButton edge='end' aria-label={t('create.optionLabel', { n: item.index + 1 })} onClick={() => handleRemove(item.index)} sx={{ minWidth: 48, minHeight: 48 }}>
                        <Remove fontSize='small' />
                      </IconButton>
                    )}
                  </InputAdornment>
                )
              }}
            />
          </Box>
        ))}
      </Box>
      <Button startIcon={<Add />} onClick={handleAdd} sx={{ alignSelf: 'flex-start' }}>
        {t('create.addOption')}
      </Button>
    </>
  )
}

OptionsEditor.propTypes = {
  options: PropTypes.array.isRequired,
  setOptions: PropTypes.func.isRequired,
  hasCorrectAnswer: PropTypes.bool,
  setHasCorrectAnswer: PropTypes.func,
  setMessage: PropTypes.func.isRequired,
  showCorrectToggle: PropTypes.bool
}
