import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { Add, Launch, Remove, AddPhotoAlternate, Close, AccessTime } from '@mui/icons-material'
import { Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, IconButton, InputAdornment, LinearProgress, Link, Paper, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'

import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createPoll, requestStateEnum } from '../supabase/utils'
import { uploadImage } from '../utils/cloudinary'
import { getDominantColor } from '../utils/color'
import useTitle from '../hook/useTitle'
import PageWrapper from '../components/PageWrapper'
import { POLL_DURATION_OPTIONS } from '../const/Const'
import { track } from '../utils/analytics'
import dayjs from 'dayjs'

export default function CreatePoll () {
  const { t } = useTranslation()
  const [options, setOptions] = useState([{ index: 0 }, { index: 1 }])
  const idPoll = useRef()
  const [titleError, setTitleError] = useState('')
  const [duration, setDuration] = useState(30)
  const { setMessage } = useOutletContext()
  const { lang } = useParams()
  const [requestState, setRequestState] = useState(requestStateEnum.none)
  const [showSuccess, setShowSuccess] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [pendingData, setPendingData] = useState(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const navigate = useNavigate()
  useTitle({ title: t('create.pageTitle'), description: t('create.subtitle') })

  const optionsRef = useRef()
  const MAX_OPTIONS = 20

  const handleAddOption = () => setOptions(prev => prev.length >= MAX_OPTIONS ? prev : [...prev, { index: prev[prev.length - 1].index + 1 }])

  const handleRemove = (index) => setOptions(prev =>
    prev.filter(item => item.index !== index).map((item, i) => ({ ...item, index: i }))
  )

  const handleChange = (e, index) => {
    const value = e.target.value
    setOptions(prev => prev.map(item =>
      item.index === index ? { ...item, value, error: false } : item
    ))
  }

  const handleImageChange = (e, index) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setMessage({ message: t('create.errors.imageType'), severity: 'error' }); return }
    if (file.size > 5 * 1024 * 1024) { setMessage({ message: t('create.errors.imageSize'), severity: 'error' }); return }
    const preview = URL.createObjectURL(file)
    getDominantColor(file).then(color => {
      setOptions(prev => prev.map(item =>
        item.index === index ? { ...item, imageFile: file, imagePreview: preview, dominantColor: color } : item
      ))
    })
  }

  const handleRemoveImage = (index) => {
    setOptions(prev => prev.map(item =>
      item.index === index ? { ...item, imageFile: null, imagePreview: null } : item
    ))
  }

  const handleValidations = (optionValues, title) => {
    let valid = true
    if (title.length < 3) {
      setTitleError(t('create.errors.titleMin'))
      valid = false
    } else if (title.length > 200) {
      setTitleError(t('create.errors.titleMax'))
      valid = false
    } else {
      setTitleError('')
    }

    const filledOptions = optionValues.filter(v => v.length > 0)
    if (filledOptions.length < 2) {
      setOptions(prev => prev.map(item => ({
        ...item,
        error: (!item.value || item.value.trim().length === 0) ? t('create.errors.optionEmpty') : ''
      })))
      valid = false
    }

    const duplicates = new Set()
    const dupeValues = filledOptions.filter(v => {
      const lower = v.toLowerCase()
      if (duplicates.has(lower)) return true
      duplicates.add(lower)
      return false
    })
    if (dupeValues.length > 0) {
      setOptions(prev => prev.map(item => ({
        ...item,
        error: item.value && duplicates.has(item.value.trim().toLowerCase()) && dupeValues.includes(item.value.trim().toLowerCase()) ? t('create.errors.duplicate') : item.error
      })))
      valid = false
    }

    if (!valid) throw new Error(t('create.errors.fixErrors'))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const title = formData.get('title').trim()
    let optionsData = Object.fromEntries(formData)
    delete optionsData.title
    optionsData = Object.values(optionsData).map(v => v.trim()).filter(v => v.length > 0)

    try {
      handleValidations(optionsData, title)
      setPendingData({ title, optionsData })
      setShowConfirm(true)
    } catch (err) {
      setMessage({ message: err.message, severity: 'error' })
    }
  }

  const handleConfirm = async () => {
    const { title, optionsData } = pendingData
    setShowConfirm(false)
    setTermsAccepted(false)
    try {
      setRequestState(requestStateEnum.pending)

      const filledOptions = options.filter(o => o.value && o.value.trim().length > 0)
      const imageUploads = await Promise.all(
        filledOptions.map(o => o.imageFile
          ? uploadImage(o.imageFile).catch(() => null)
          : Promise.resolve(null))
      )
      const optionsWithImages = optionsData.map((text, i) => ({
        title: text,
        ...(imageUploads[i] && { image: imageUploads[i].url, image_public_id: imageUploads[i].public_id }),
        ...(filledOptions[i]?.dominantColor && imageUploads[i] && { color: filledOptions[i].dominantColor })
      }))

      createPoll({ title, options: optionsWithImages, durationMinutes: duration }).then((id) => {
        setRequestState(requestStateEnum.success)
        idPoll.current = id
        setShowSuccess(true)
        track('poll_created', { options: optionsWithImages.length, duration })
      }).catch(() => {
        setRequestState(requestStateEnum.error)
        setMessage({ message: t('create.errors.createFailed'), severity: 'error' })
      }).finally(() => {
        setTimeout(() => setRequestState(requestStateEnum.none), 2000)
      })
    } catch (err) {
      setMessage({ message: err.message, severity: 'error' })
    }
  }

  return (
    <PageWrapper>
      <Paper elevation={0} variant='outlined' sx={{ width: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <LinearProgress variant='indeterminate' sx={{ visibility: requestState === requestStateEnum.pending ? 'visible' : 'hidden' }} />
        <Box component='form' display='flex' flexDirection='column' gap={2.5} p={3} onSubmit={handleSubmit} sx={{ overflow: 'hidden', flex: 1 }}>
          <Box>
            <Typography variant='h5' fontWeight={700}>{t('create.title')}</Typography>
            <Typography variant='body2' color='text.secondary'>{t('create.subtitle')}</Typography>
          </Box>

          <TextField
            variant='outlined' label={t('create.titleLabel')} name='title' required fullWidth
            error={!!titleError} helperText={titleError}
            inputProps={{ maxLength: 200 }}
            onChange={() => titleError && setTitleError('')}
          />

          <Divider />

          <Box
            ref={optionsRef} tabIndex={-1} display='flex' flexDirection='column' gap={2} sx={{
              flex: 1,
              minHeight: 0,
              py: 1,
              overflowY: 'auto',
              pr: 0.5,
              scrollbarWidth: 'thin',
              scrollbarColor: (theme) => `${theme.palette.divider} transparent`,
              '&::-webkit-scrollbar': { width: 4 },
              '&::-webkit-scrollbar-track': { background: 'transparent' },
              '&::-webkit-scrollbar-thumb': { borderRadius: 4, backgroundColor: 'divider' }
            }}
          >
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
                  error={!!item.error}
                  helperText={item.error || ''}
                  onChange={(e) => handleChange(e, item.index)}
                  variant='outlined' label={t('create.optionLabel', { n: item.index + 1 })} autoComplete='off'
                  name={`option ${item.index}`} value={item.value || ''}
                  inputProps={{ maxLength: 200 }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position='end' sx={{ gap: 0.5 }} tabIndex={-1}>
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

          <Button
            startIcon={<Add />}
            onClick={() => { handleAddOption(); requestAnimationFrame(() => optionsRef.current?.scrollTo({ top: optionsRef.current.scrollHeight, behavior: 'smooth' })) }}
            sx={{ alignSelf: 'flex-start' }}
          >
            {t('create.addOption')}
          </Button>

          <Divider />

          <Box display='flex' flexDirection='column' gap={1.5}>
            <Box display='flex' flexDirection='column' gap={0.75}>
              <Typography variant='caption' color='text.secondary'>{t('create.durationLabel')}</Typography>
              <ToggleButtonGroup
                value={duration} exclusive onChange={(_, v) => v && setDuration(v)} size='small'
                sx={{ width: '100%', '& .MuiToggleButton-root': { flex: 1, border: '1px solid', borderColor: 'divider', textTransform: 'none', py: 0.75, transition: 'all 0.2s ease' } }}
              >
                {POLL_DURATION_OPTIONS.map(min => {
                  const opt = t(`create.durationOptions.${min}`, { returnObjects: true })
                  return (
                    <ToggleButton key={min} value={min}>
                      {opt.label} · {opt.time}
                    </ToggleButton>
                  )
                })}
              </ToggleButtonGroup>
            </Box>
            <Button type='submit' variant='contained' color='primary' size='large' fullWidth disabled={requestState === requestStateEnum.pending}>
              {t('create.createBtn')}
            </Button>
          </Box>
        </Box>
      </Paper>

      <Dialog open={showConfirm} onClose={() => { setShowConfirm(false); setTermsAccepted(false) }} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('create.confirmTitle')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant='body2' color='text.secondary'>{t('create.confirmBody')}</Typography>
          <Chip
            icon={<AccessTime fontSize='small' />}
            label={(() => {
              const closeTime = dayjs().add(duration, 'minute')
              const isToday = closeTime.isSame(dayjs(), 'day')
              const formatted = isToday ? closeTime.format('HH:mm') : closeTime.format('MMM D, HH:mm')
              return t('create.confirmDuration', { label: t(`create.durationOptions.${duration}.label`), time: t(`create.durationOptions.${duration}.time`), closeTime: formatted })
            })()}
            size='small' variant='outlined' sx={{ alignSelf: 'flex-start' }}
          />
          <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant='subtitle2' fontWeight={700}>{pendingData?.title}</Typography>
            <Divider />
            <Box display='flex' flexDirection='column' gap={0.75} sx={{ maxHeight: 240, overflowY: 'auto' }}>
              {pendingData?.optionsData.map((opt, i) => {
                const optObj = options.find(o => o.value?.trim() === opt)
                return (
                  <Box key={i} display='flex' alignItems='center' gap={1}>
                    {optObj?.imagePreview && (
                      <Box component='img' src={optObj.imagePreview} sx={{ width: 36, height: 36, borderRadius: 0.5, objectFit: 'cover', flexShrink: 0 }} />
                    )}
                    <Typography variant='body2'>{opt}</Typography>
                  </Box>
                )
              })}
            </Box>
          </Box>
          <FormControlLabel
            control={<Checkbox size='small' checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)} />}
            label={
              <Typography variant='caption'>
                {t('create.termsPrefix')}{' '}
                <Link href={`/${lang}/terms`} target='_blank' rel='noopener'>{t('create.termsLink')}</Link>
                {' '}{t('create.termsAnd')}{' '}
                <Link href={`/${lang}/privacy`} target='_blank' rel='noopener'>{t('create.privacyLink')}</Link>
              </Typography>
            }
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => { setShowConfirm(false); setTermsAccepted(false) }}>{t('create.edit')}</Button>
          <Button variant='contained' onClick={handleConfirm} disabled={!termsAccepted}>{t('create.publish')}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={showSuccess} onClose={() => setShowSuccess(false)}>
        <DialogTitle fontWeight={700}>{t('create.successTitle')}</DialogTitle>
        <DialogContent>
          <Typography>{t('create.successBody')}</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setShowSuccess(false)}>{t('create.close')}</Button>
          <Button variant='contained' startIcon={<Launch />} onClick={() => navigate(`/${lang}/poll/${idPoll.current}`)}>
            {t('create.viewPoll')}
          </Button>
        </DialogActions>
      </Dialog>
    </PageWrapper>
  )
}
