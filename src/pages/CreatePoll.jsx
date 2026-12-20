import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { Add, Launch, Remove, AddPhotoAlternate, Close, AccessTime, BallotOutlined, Cloud, VisibilityOff, DeleteForever, LockOutlined, WarningAmberRounded, ContentCopy, Webhook, CalendarMonth, Quiz, CheckCircle, RadioButtonUnchecked, Star, FormatListNumbered, Edit, DragIndicator } from '@mui/icons-material'
import { Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, IconButton, InputAdornment, LinearProgress, Link, Paper, Popover, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'

import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createPoll, createQuizSession, registerWebhook, requestStateEnum } from '../supabase/utils'
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors, DragOverlay } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import PropTypes from 'prop-types'
import { uploadImage } from '../utils/cloudinary'
import { getDominantColor } from '../utils/color'
import useTitle from '../hook/useTitle'
import PageWrapper from '../components/PageWrapper'
import { POLL_DURATION_OPTIONS } from '../const/Const'
import { saveLastPoll } from '../utils/storage'
import { track } from '../utils/analytics'
import dayjs from 'dayjs'

function isValidWebhookUrl (url) {
  try {
    const { hostname, protocol } = new URL(url)
    if (protocol !== 'https:') return false
    const privateRanges = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/
    return !privateRanges.test(hostname)
  } catch {
    return false
  }
}

function QuestionSortableRow ({ id, question, index, onEdit, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto', opacity: isDragging ? 0 : 1 }
  return (
    <Box ref={setNodeRef} style={style} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.25, border: '1px solid', borderColor: isDragging ? 'primary.main' : 'divider', borderRadius: 1.5, bgcolor: isDragging ? 'action.selected' : 'background.paper', userSelect: 'none' }}>
      <Box {...attributes} {...listeners} sx={{ display: 'flex', cursor: 'grab', color: 'text.disabled', touchAction: 'none' }}>
        <DragIndicator sx={{ fontSize: 18 }} />
      </Box>
      {question.imagePreview && <Box component='img' src={question.imagePreview} sx={{ width: 32, height: 32, borderRadius: 0.5, objectFit: 'cover', flexShrink: 0 }} />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant='body2' noWrap>{question.title}</Typography>
        <Typography variant='caption' color='text.secondary'>{question.options.filter(o => o.value?.trim()).length} opts</Typography>
      </Box>
      <IconButton size='small' onClick={() => onEdit(index)}><Edit fontSize='small' /></IconButton>
      <IconButton size='small' onClick={() => onRemove(index)}><Remove fontSize='small' /></IconButton>
    </Box>
  )
}
QuestionSortableRow.propTypes = { id: PropTypes.string.isRequired, question: PropTypes.object.isRequired, index: PropTypes.number.isRequired, onEdit: PropTypes.func.isRequired, onRemove: PropTypes.func.isRequired }

export default function CreatePoll () {
  const { t } = useTranslation()
  const [options, setOptions] = useState([{ index: 0 }, { index: 1 }])
  const [pollType, setPollType] = useState('multiple_choice')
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
  const [anonymous, setAnonymous] = useState(false)
  const [blind, setBlind] = useState(false)
  const [selfDestruct, setSelfDestruct] = useState(false)
  const [deleteDelay, setDeleteDelay] = useState(0)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [webhookUrlError, setWebhookUrlError] = useState('')
  const [webhookSecret, setWebhookSecret] = useState('')
  const [description, setDescription] = useState('')
  const [showDescription, setShowDescription] = useState(false)
  const [calendarAnchor, setCalendarAnchor] = useState(null)
  const [selectedDay, setSelectedDay] = useState(null)
  const isCustomDuration = !POLL_DURATION_OPTIONS.includes(duration)

  const [hasCorrectAnswer, setHasCorrectAnswer] = useState(false)
  const [ratingScale, setRatingScale] = useState(5)
  const pollTypeScrollRef = useRef()
  const questionSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )
  const [activeQuestionId, setActiveQuestionId] = useState(null)

  // Quiz session state
  const [quizQuestions, setQuizQuestions] = useState([]) // [{ title, imageFile, imagePreview, imageUrl, explanation, options: [{index,value,imageFile,imagePreview,imageUrl,dominantColor,is_correct}] }]
  const [questionModalOpen, setQuestionModalOpen] = useState(false)
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(null) // null = new
  const [qTitle, setQTitle] = useState('')
  const [qExplanation, setQExplanation] = useState('')
  const [qImageFile, setQImageFile] = useState(null)
  const [qImagePreview, setQImagePreview] = useState(null)
  const [qOptions, setQOptions] = useState([{ index: 0 }, { index: 1 }])

  const openNewQuestion = () => {
    setEditingQuestionIndex(null)
    setQTitle('')
    setQExplanation('')
    setQImageFile(null)
    setQImagePreview(null)
    setQOptions([{ index: 0 }, { index: 1 }])
    setQuestionModalOpen(true)
  }

  const openEditQuestion = (i) => {
    const q = quizQuestions[i]
    setEditingQuestionIndex(i)
    setQTitle(q.title)
    setQExplanation(q.explanation || '')
    setQImageFile(q.imageFile || null)
    setQImagePreview(q.imagePreview || null)
    setQOptions(q.options.map((o, idx) => ({ ...o, index: idx })))
    setQuestionModalOpen(true)
  }

  const handleQImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setMessage({ message: t('create.errors.imageType'), severity: 'error' }); return }
    if (file.size > 5 * 1024 * 1024) { setMessage({ message: t('create.errors.imageSize'), severity: 'error' }); return }
    setQImageFile(file)
    setQImagePreview(URL.createObjectURL(file))
  }

  const handleQOptionChange = (e, index) => {
    const value = e.target.value
    setQOptions(prev => prev.map(o => o.index === index ? { ...o, value, error: false } : o))
  }

  const handleQOptionImageChange = (e, index) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setMessage({ message: t('create.errors.imageType'), severity: 'error' }); return }
    if (file.size > 5 * 1024 * 1024) { setMessage({ message: t('create.errors.imageSize'), severity: 'error' }); return }
    const preview = URL.createObjectURL(file)
    getDominantColor(file).then(color => {
      setQOptions(prev => prev.map(o => o.index === index ? { ...o, imageFile: file, imagePreview: preview, dominantColor: color } : o))
    })
  }

  const handleSaveQuestion = () => {
    const qNum = editingQuestionIndex !== null ? editingQuestionIndex + 1 : quizQuestions.length + 1
    if (!qTitle.trim() || qTitle.trim().length < 3) {
      setMessage({ message: t('create.errors.quizQuestionNeedTitle', { n: qNum }), severity: 'error' }); return
    }
    const filled = qOptions.filter(o => o.value?.trim())
    if (filled.length < 2) {
      setMessage({ message: t('create.errors.quizQuestionNeedOptions', { n: qNum }), severity: 'error' }); return
    }
    if (!qOptions.some(o => o.is_correct)) {
      setMessage({ message: t('create.errors.quizQuestionNoCorrect', { n: qNum }), severity: 'error' }); return
    }
    const question = { uid: editingQuestionIndex !== null ? quizQuestions[editingQuestionIndex].uid : crypto.randomUUID(), title: qTitle.trim(), explanation: qExplanation.trim() || null, imageFile: qImageFile, imagePreview: qImagePreview, options: qOptions }
    setQuizQuestions(prev => {
      if (editingQuestionIndex !== null) {
        const next = [...prev]; next[editingQuestionIndex] = question; return next
      }
      return [...prev, question]
    })
    setQuestionModalOpen(false)
  }

  const handlePollTypeChange = (_, v) => {
    if (!v) return
    setPollType(v)
    if (v !== 'multiple_choice') setHasCorrectAnswer(false)
    requestAnimationFrame(() => {
      const selected = pollTypeScrollRef.current?.querySelector('[aria-pressed="true"]')
      selected?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    })
  }

  const HOUR_OPTIONS = [8, 12, 18, 23]
  const DAY_OPTIONS = Array.from({ length: 7 }, (_, i) => dayjs().add(i, 'day').startOf('day'))

  const handleDaySelect = (day) => setSelectedDay(day)

  const handleHourSelect = (hour) => {
    const target = selectedDay.hour(hour).minute(0)
    const mins = target.diff(dayjs(), 'minute')
    if (mins > 0) { setDuration(mins); setCalendarAnchor(null); setSelectedDay(null) }
  }
  const DELETE_DELAY_OPTIONS = [0, 1, 6, 12, 24]
  const effectiveDelayMinutes = selfDestruct ? deleteDelay * 60 : null
  const navigate = useNavigate()
  useTitle({ title: t('create.pageTitle'), description: t('create.subtitle') })

  const optionsRef = useRef()
  const anonymousRef = useRef()
  const blindRef = useRef()
  const selfDestructRef = useRef()
  const webhookRef = useRef()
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

    if (webhookUrl && !isValidWebhookUrl(webhookUrl)) {
      setWebhookUrlError(t('create.errors.webhookInvalid'))
      return
    }

    if (pollType === 'multiple_choice' && hasCorrectAnswer && !options.some(o => o.is_correct)) {
      setMessage({ message: t('create.errors.quizNoCorrect'), severity: 'error' })
      return
    }

    if (pollType === 'quiz_session') {
      if (title.length < 3) { setTitleError(t('create.errors.titleMin')); return }
      if (title.length > 200) { setTitleError(t('create.errors.titleMax')); return }
      if (quizQuestions.length < 1) { setMessage({ message: t('create.quizNoQuestions'), severity: 'error' }); return }
      setTitleError('')
      setPendingData({ title, optionsData: [] })
      setShowConfirm(true)
      return
    }

    if (pollType === 'rating') {
      if (title.length < 3) { setTitleError(t('create.errors.titleMin')); return }
      if (title.length > 200) { setTitleError(t('create.errors.titleMax')); return }
      setTitleError('')
      setPendingData({ title, optionsData: [] })
      setShowConfirm(true)
      return
    }

    if (pollType === 'ranking') {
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
      return
    }

    if (pollType === 'word_cloud') {
      if (title.length < 3) { setTitleError(t('create.errors.titleMin')); return }
      if (title.length > 200) { setTitleError(t('create.errors.titleMax')); return }
      setTitleError('')
      setPendingData({ title, optionsData: [] })
      setShowConfirm(true)
      return
    }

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
    const { title } = pendingData
    setShowConfirm(false)
    setTermsAccepted(false)
    try {
      setRequestState(requestStateEnum.pending)

      if (pollType === 'quiz_session') {
        // Upload question images + option images
        const questionsWithUploads = await Promise.all(quizQuestions.map(async (q) => {
          let imageUrl = null
          if (q.imageFile) {
            const res = await uploadImage(q.imageFile, { quality: 'good', maxWidth: 1200 }).catch(() => null)
            imageUrl = res?.url || null
          }
          const optionsWithUploads = await Promise.all(q.options.filter(o => o.value?.trim()).map(async (o) => {
            let optImageUrl = null; let optImagePublicId = null
            if (o.imageFile) {
              const res = await uploadImage(o.imageFile, { quality: 'eco', maxWidth: 400 }).catch(() => null)
              optImageUrl = res?.url || null; optImagePublicId = res?.publicId || null
            }
            return { title: o.value.trim(), imageUrl: optImageUrl, imagePublicId: optImagePublicId, dominantColor: o.dominantColor || null, is_correct: o.is_correct || false }
          }))
          return { title: q.title, explanation: q.explanation, imageUrl, options: optionsWithUploads }
        }))
        const sessionId = await createQuizSession({ title, description: description.trim() || null, questions: questionsWithUploads, durationMinutes: duration, blind, deleteDelayMinutes: effectiveDelayMinutes })
        setRequestState(requestStateEnum.success)
        idPoll.current = sessionId
        setShowSuccess(true)
        track('quiz_session_created', { questions: quizQuestions.length, duration })
        setTimeout(() => setRequestState(requestStateEnum.none), 2000)
        return
      }

      const filledOptions = options.filter(o => o.value && o.value.trim().length > 0)
      const { optionsData } = pendingData
      const imageUploads = await Promise.all(
        filledOptions.map(o => o.imageFile
          ? uploadImage(o.imageFile, { quality: 'eco', maxWidth: 400 }).catch(() => null)
          : Promise.resolve(null))
      )
      const optionsWithImages = optionsData.map((text, i) => ({
        title: text,
        ...(imageUploads[i] && { image: imageUploads[i].url, image_public_id: imageUploads[i].publicId }),
        ...(filledOptions[i]?.dominantColor && imageUploads[i] && { color: filledOptions[i].dominantColor }),
        ...((pollType === 'quiz' || (pollType === 'multiple_choice' && hasCorrectAnswer)) && { is_correct: filledOptions[i]?.is_correct || false })
      }))

      const effectivePollType = pollType === 'multiple_choice' && hasCorrectAnswer ? 'quiz' : pollType
      createPoll({ title, options: pollType === 'rating' ? { ratingScale } : optionsWithImages, durationMinutes: duration, pollType: effectivePollType, anonymous, blind, deleteDelayMinutes: effectiveDelayMinutes, description: description.trim() || null }).then(async (id) => {
        if (webhookUrl) {
          try {
            const secret = await registerWebhook({ pollId: id, url: webhookUrl })
            setWebhookSecret(secret)
            saveLastPoll({ id, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes: duration, hasWebhook: true })
          } catch (_) { /* non-blocking */ }
        }
        setRequestState(requestStateEnum.success)
        idPoll.current = id
        setShowSuccess(true)
        track('poll_created', { options: optionsWithImages.length, duration, pollType: effectivePollType })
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
        <Box component='form' display='flex' flexDirection='column' gap={2.5} p={3} onSubmit={handleSubmit} sx={{ overflowY: 'auto', flex: 1 }}>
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

          {!showDescription
            ? (
              <Button
                size='small' disableRipple
                onClick={() => setShowDescription(true)}
                sx={{ alignSelf: 'flex-start', color: 'text.disabled', textTransform: 'none', p: 0, '&:hover': { background: 'none', color: 'text.secondary' } }}
              >
                <Typography variant='caption'>+ {t('create.addDescription')}</Typography>
              </Button>
              )
            : (
              <Box sx={{ position: 'relative' }}>
                <TextField
                  variant='outlined' label={t('create.descriptionLabel')} fullWidth multiline rows={2}
                  value={description} onChange={e => setDescription(e.target.value)}
                  inputProps={{ maxLength: 500 }}
                  autoFocus
                />
                <IconButton
                  size='small' onClick={() => { setShowDescription(false); setDescription('') }}
                  sx={{ position: 'absolute', top: 6, right: 6 }}
                >
                  <Close fontSize='small' />
                </IconButton>
              </Box>
              )}

          <Divider />

          <Box display='flex' flexDirection='column' gap={1}>
            <Typography variant='caption' color='text.secondary'>{t('create.pollTypeLabel')}</Typography>
            <Box ref={pollTypeScrollRef} sx={{ overflowX: 'auto', mx: -0.5, px: 0.5, pb: 0.25 }}>
              <ToggleButtonGroup
                value={pollType} exclusive onChange={handlePollTypeChange} size='small'
                sx={{ display: 'flex', flexWrap: 'nowrap', '& .MuiToggleButton-root': { border: '1px solid', borderColor: 'divider', textTransform: 'none', py: 0.75, px: 1.5, whiteSpace: 'nowrap', flexShrink: 0 } }}
              >
                <ToggleButton value='multiple_choice'><BallotOutlined fontSize='small' sx={{ mr: 0.75 }} />{t('create.pollTypeMultiple')}</ToggleButton>
                <ToggleButton value='word_cloud'><Cloud fontSize='small' sx={{ mr: 0.75 }} />{t('create.pollTypeWordCloud')}</ToggleButton>
                <ToggleButton value='quiz_session'><Quiz fontSize='small' sx={{ mr: 0.75 }} />{t('create.pollTypeQuizSession')}</ToggleButton>
                <ToggleButton value='rating'><Star fontSize='small' sx={{ mr: 0.75 }} />{t('create.pollTypeRating')}</ToggleButton>
                <ToggleButton value='ranking'><FormatListNumbered fontSize='small' sx={{ mr: 0.75 }} />{t('create.pollTypeRanking')}</ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </Box>

          <Divider />

          {(pollType === 'multiple_choice' || pollType === 'ranking') && (
            <>
              {pollType === 'multiple_choice' && (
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
              <Box
                ref={optionsRef} tabIndex={-1} display='flex' flexDirection='column' gap={2} sx={{ py: 1 }}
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
              <Button
                startIcon={<Add />}
                onClick={() => { handleAddOption(); requestAnimationFrame(() => optionsRef.current?.scrollTo({ top: optionsRef.current.scrollHeight, behavior: 'smooth' })) }}
                sx={{ alignSelf: 'flex-start' }}
              >
                {t('create.addOption')}
              </Button>
            </>
          )}

          {pollType === 'word_cloud' && (
            <Box sx={{ p: 2, border: '1px dashed', borderColor: 'divider', borderRadius: 1 }}>
              <Typography variant='body2' color='text.secondary'>{t('create.wordCloudHint')}</Typography>
            </Box>
          )}

          {pollType === 'quiz_session' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Box sx={{ p: 2, border: '1px dashed', borderColor: 'divider', borderRadius: 1 }}>
                <Typography variant='body2' color='text.secondary'>{t('create.quizSessionHint')}</Typography>
              </Box>
              {quizQuestions.length > 0 && (
                <DndContext
                  sensors={questionSensors}
                  collisionDetection={closestCenter}
                  onDragStart={({ active }) => setActiveQuestionId(active.id)}
                  onDragEnd={({ active, over }) => {
                    setActiveQuestionId(null)
                    if (!over || active.id === over.id) return
                    setQuizQuestions(prev => arrayMove(prev, prev.findIndex(q => q.uid === active.id), prev.findIndex(q => q.uid === over.id)))
                  }}
                  onDragCancel={() => setActiveQuestionId(null)}
                >
                  <SortableContext items={quizQuestions.map(q => q.uid)} strategy={verticalListSortingStrategy}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, maxHeight: 320, overflowY: 'auto', pr: 0.5 }}>
                      {quizQuestions.map((q, i) => (
                        <QuestionSortableRow key={q.uid} id={q.uid} question={q} index={i} onEdit={openEditQuestion} onRemove={i => setQuizQuestions(prev => prev.filter((_, idx) => idx !== i))} />
                      ))}
                    </Box>
                  </SortableContext>
                  <DragOverlay>
                    {activeQuestionId !== null && (() => {
                      const q = quizQuestions.find(q => q.uid === activeQuestionId)
                      return q
                        ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.25, border: '1px solid', borderColor: 'primary.main', borderRadius: 1.5, bgcolor: 'background.paper', boxShadow: 4, userSelect: 'none' }}>
                            <DragIndicator sx={{ fontSize: 18, color: 'primary.main' }} />
                            {q.imagePreview && <Box component='img' src={q.imagePreview} sx={{ width: 32, height: 32, borderRadius: 0.5, objectFit: 'cover', flexShrink: 0 }} />}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography variant='body2' noWrap>{q.title}</Typography>
                              <Typography variant='caption' color='text.secondary'>{q.options.filter(o => o.value?.trim()).length} opts</Typography>
                            </Box>
                          </Box>
                          )
                        : null
                    })()}
                  </DragOverlay>
                </DndContext>
              )}
              <Button startIcon={<Add />} onClick={openNewQuestion} disabled={quizQuestions.length >= 20} sx={{ alignSelf: 'flex-start' }}>
                {t('create.quizAddQuestion')}
              </Button>
            </Box>
          )}

          {pollType === 'rating' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Box sx={{ p: 2, border: '1px dashed', borderColor: 'divider', borderRadius: 1 }}>
                <Typography variant='body2' color='text.secondary'>{t('create.ratingHint')}</Typography>
              </Box>
              <Box display='flex' flexDirection='column' gap={0.75}>
                <Typography variant='caption' color='text.secondary'>{t('create.ratingScaleLabel')}</Typography>
                <ToggleButtonGroup
                  value={ratingScale} exclusive onChange={(_, v) => v && setRatingScale(v)} size='small'
                  sx={{ '& .MuiToggleButton-root': { flex: 1, border: '1px solid', borderColor: 'divider', textTransform: 'none', py: 0.75 } }}
                >
                  <ToggleButton value={5}>{t('create.ratingScale5')}</ToggleButton>
                  <ToggleButton value={10}>{t('create.ratingScale10')}</ToggleButton>
                </ToggleButtonGroup>
              </Box>
            </Box>
          )}

          <Divider />

          <Box display='flex' flexDirection='column' gap={1.5}>
            <Box display='flex' flexDirection='column' gap={0.75}>
              <Typography variant='caption' color='text.secondary'>{t('create.durationLabel')}</Typography>
              <Stack direction='row' gap={0.75}>
                <ToggleButtonGroup
                  value={isCustomDuration ? null : duration} exclusive onChange={(_, v) => v && setDuration(v)} size='small'
                  sx={{ flex: 1, '& .MuiToggleButton-root': { flex: 1, border: '1px solid', borderColor: 'divider', textTransform: 'none', py: 0.75, transition: 'all 0.2s ease' } }}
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
                <Tooltip title={t('create.customDuration')}>
                  <ToggleButton
                    value='custom' selected={isCustomDuration} size='small'
                    onClick={(e) => { setCalendarAnchor(e.currentTarget); setSelectedDay(null) }}
                    sx={{ border: '1px solid', borderColor: 'divider', px: 1.5, gap: 0.5, textTransform: 'none', whiteSpace: 'nowrap' }}
                  >
                    <CalendarMonth fontSize='small' />
                    {isCustomDuration && (
                      <Typography variant='caption' fontWeight={500}>
                        {dayjs().add(duration, 'minute').format('MMM D, HH:mm')}
                      </Typography>
                    )}
                  </ToggleButton>
                </Tooltip>
              </Stack>
              <Popover
                open={Boolean(calendarAnchor)} anchorEl={calendarAnchor}
                onClose={() => { setCalendarAnchor(null); setSelectedDay(null) }}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                <Box p={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 260 }}>
                  <Typography variant='caption' color='text.secondary'>{t('create.customDuration')}</Typography>
                  <Box sx={{ display: 'flex', gap: 0.75, overflowX: 'auto', pb: 0.5 }}>
                    {DAY_OPTIONS.map(day => (
                      <Box
                        key={day.valueOf()} onClick={() => handleDaySelect(day)}
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: 48,
                          py: 1,
                          px: 0.5,
                          borderRadius: 2,
                          cursor: 'pointer',
                          border: '1px solid',
                          borderColor: selectedDay?.isSame(day, 'day') ? 'primary.main' : 'divider',
                          bgcolor: selectedDay?.isSame(day, 'day') ? 'primary.main' : 'transparent',
                          color: selectedDay?.isSame(day, 'day') ? 'primary.contrastText' : 'text.primary',
                          transition: 'all 0.15s ease',
                          '&:hover': { borderColor: 'primary.main', bgcolor: selectedDay?.isSame(day, 'day') ? 'primary.dark' : 'action.hover' }
                        }}
                      >
                        <Typography variant='caption' sx={{ opacity: 0.75, fontSize: '0.65rem', textTransform: 'uppercase' }}>{day.format('ddd')}</Typography>
                        <Typography variant='body2' fontWeight={600}>{day.format('D')}</Typography>
                      </Box>
                    ))}
                  </Box>
                  {selectedDay && (
                    <>
                      <Divider />
                      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0.75 }}>
                        {HOUR_OPTIONS.map(h => {
                          const target = selectedDay.hour(h).minute(0)
                          const isPast = target.diff(dayjs(), 'minute') <= 0
                          return (
                            <Box
                              key={h} onClick={() => !isPast && handleHourSelect(h)}
                              sx={{
                                py: 1,
                                borderRadius: 2,
                                border: '1px solid',
                                borderColor: 'divider',
                                textAlign: 'center',
                                cursor: isPast ? 'not-allowed' : 'pointer',
                                opacity: isPast ? 0.3 : 1,
                                '&:hover': !isPast ? { borderColor: 'primary.main', bgcolor: 'action.hover' } : {}
                              }}
                            >
                              <Typography variant='caption' fontWeight={500}>{target.format('HH:mm')}</Typography>
                            </Box>
                          )
                        })}
                      </Box>
                    </>
                  )}
                </Box>
              </Popover>
            </Box>
            <Button type='submit' variant='contained' color='primary' size='large' fullWidth disabled={requestState === requestStateEnum.pending}>
              {pollType === 'quiz_session' ? t('create.createQuizBtn') : t('create.createBtn')}
            </Button>
          </Box>

          <Box display='flex' flexDirection='column' gap={1}>
            <Stack direction='row' alignItems='center' gap={1}>
              <Button
                size='small' onClick={() => setShowAdvanced(v => !v)}
                sx={{ color: 'text.secondary', textTransform: 'none', p: 0, '&:hover': { background: 'none', color: 'text.primary' } }}
                disableRipple
              >
                <Typography variant='caption'>{showAdvanced ? '▾' : '▸'} {t('create.advancedOptions')}</Typography>
              </Button>
              {!showAdvanced && (
                <Stack direction='row' alignItems='center' gap={0.25}>
                  <Tooltip title={t('create.anonymousPoll')} placement='bottom'>
                    <Box component='button' type='button' onClick={() => { setShowAdvanced(true); setTimeout(() => anonymousRef.current?.focus(), 50) }} sx={{ display: 'flex', p: 0.5, opacity: anonymous ? 1 : 0.3, background: 'none', border: 'none', cursor: 'pointer', borderRadius: 1 }}>
                      <VisibilityOff sx={{ fontSize: 14, color: 'text.secondary' }} />
                    </Box>
                  </Tooltip>
                  <Tooltip title={t('create.blindPoll')} placement='bottom'>
                    <Box component='button' type='button' onClick={() => { setShowAdvanced(true); setTimeout(() => blindRef.current?.focus(), 50) }} sx={{ display: 'flex', p: 0.5, opacity: blind ? 1 : 0.3, background: 'none', border: 'none', cursor: 'pointer', borderRadius: 1 }}>
                      <LockOutlined sx={{ fontSize: 14, color: 'text.secondary' }} />
                    </Box>
                  </Tooltip>
                  <Tooltip title={t('create.selfDestructDesc')} placement='bottom'>
                    <Box component='button' type='button' onClick={() => { setShowAdvanced(true); setTimeout(() => selfDestructRef.current?.focus(), 50) }} sx={{ display: 'flex', p: 0.5, opacity: selfDestruct ? 1 : 0.3, background: 'none', border: 'none', cursor: 'pointer', borderRadius: 1 }}>
                      <DeleteForever sx={{ fontSize: 14, color: 'text.secondary' }} />
                    </Box>
                  </Tooltip>
                  <Tooltip title={t('create.webhookLabel')} placement='bottom'>
                    <Box component='button' type='button' onClick={() => { setShowAdvanced(true); setTimeout(() => webhookRef.current?.focus(), 50) }} sx={{ display: 'flex', p: 0.5, opacity: webhookUrl ? 1 : 0.3, background: 'none', border: 'none', cursor: 'pointer', borderRadius: 1 }}>
                      <Webhook sx={{ fontSize: 14, color: 'text.secondary' }} />
                    </Box>
                  </Tooltip>
                </Stack>
              )}
            </Stack>
            {showAdvanced && (
              <ToggleButtonGroup
                size='small' onChange={(_, vals) => {
                  setAnonymous(vals.includes('anonymous'))
                  setBlind(vals.includes('blind'))
                  if (vals.includes('blind') && deleteDelay === 0) setDeleteDelay(1)
                  const sd = vals.includes('selfDestruct')
                  setSelfDestruct(sd)
                }}
                value={[anonymous && 'anonymous', blind && 'blind', selfDestruct && 'selfDestruct'].filter(Boolean)}
                sx={{ width: '100%', flexWrap: 'wrap', gap: 0.75, '& .MuiToggleButton-root': { flex: 1, border: '1px solid', borderColor: 'divider', borderRadius: '6px !important', textTransform: 'none', py: 0.75, gap: 0.75, minWidth: 100 } }}
              >
                <Tooltip title={t('create.anonymousPoll')} placement='bottom'>
                  <ToggleButton value='anonymous' ref={anonymousRef}>
                    <VisibilityOff fontSize='small' />
                    <Typography variant='caption'>{t('create.anonymousLabel')}</Typography>
                  </ToggleButton>
                </Tooltip>
                <Tooltip title={t('create.blindPoll')} placement='bottom'>
                  <ToggleButton value='blind' ref={blindRef}>
                    <LockOutlined fontSize='small' />
                    <Typography variant='caption'>{t('create.blindLabel')}</Typography>
                  </ToggleButton>
                </Tooltip>
                <Tooltip title={t('create.selfDestructDesc')} placement='bottom'>
                  <ToggleButton value='selfDestruct' ref={selfDestructRef}>
                    <DeleteForever fontSize='small' />
                    <Typography variant='caption'>{t('create.selfDestructLabel')}</Typography>
                  </ToggleButton>
                </Tooltip>
              </ToggleButtonGroup>
            )}
            {showAdvanced && selfDestruct && (
              <Box display='flex' flexDirection='column' gap={0.75}>
                {deleteDelay === 0 && (
                  <Stack direction='row' alignItems='center' gap={0.5}>
                    <WarningAmberRounded sx={{ fontSize: 14, color: 'text.disabled' }} />
                    <Typography variant='caption' color='text.secondary'>{t('create.selfDestructOnCloseWarning')}</Typography>
                  </Stack>
                )}
                <ToggleButtonGroup
                  value={deleteDelay} exclusive size='small'
                  onChange={(_, v) => { if (v !== null) setDeleteDelay(v) }}
                  sx={{ '& .MuiToggleButton-root': { border: '1px solid', borderColor: 'divider', textTransform: 'none', px: 1.5, py: 0.5, fontSize: '0.75rem' } }}
                >
                  {DELETE_DELAY_OPTIONS.map(h => (
                    <ToggleButton key={h} value={h} disabled={h === 0 && blind}>
                      {h === 0 ? t('create.selfDestructOnClose') : t('create.selfDestructHours', { n: h })}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
              </Box>
            )}
            {showAdvanced && anonymous && (
              <Typography variant='caption' color='text.secondary'>{t('create.webhookDisabledAnonymous')}</Typography>
            )}
            {showAdvanced && !anonymous && (
              <TextField
                inputRef={webhookRef}
                size='small' fullWidth
                label={t('create.webhookLabel')}
                placeholder={t('create.webhookPlaceholder')}
                helperText={webhookUrlError || t('create.webhookHint')}
                FormHelperTextProps={{ sx: { mx: 0 } }}
                error={!!webhookUrlError}
                value={webhookUrl}
                onChange={e => { setWebhookUrl(e.target.value); setWebhookUrlError('') }}
                onBlur={() => {
                  if (webhookUrl && !isValidWebhookUrl(webhookUrl)) {
                    setWebhookUrlError(t('create.errors.webhookInvalid'))
                  }
                }}
              />
            )}
          </Box>
        </Box>
      </Paper>

      <Dialog open={showConfirm} onClose={() => { setShowConfirm(false); setTermsAccepted(false) }} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{pollType === 'quiz_session' ? t('create.confirmQuizTitle') : t('create.confirmTitle')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant='body2' color='text.secondary'>{pollType === 'quiz_session' ? t('create.confirmQuizBody', { n: quizQuestions.length, duration }) : t('create.confirmBody')}</Typography>
          <Chip
            icon={<AccessTime fontSize='small' />}
            label={(() => {
              const closeTime = dayjs().add(duration, 'minute')
              const isToday = closeTime.isSame(dayjs(), 'day')
              const formatted = isToday ? closeTime.format('HH:mm') : closeTime.format('MMM D, HH:mm')
              const fixedOpt = POLL_DURATION_OPTIONS.includes(duration) ? t(`create.durationOptions.${duration}`, { returnObjects: true }) : null
              return fixedOpt
                ? t('create.confirmDuration', { label: fixedOpt.label, time: fixedOpt.time, closeTime: formatted })
                : t('create.customDurationUntil', { date: formatted })
            })()}
            size='small' variant='outlined' sx={{ alignSelf: 'flex-start' }}
          />
          {(anonymous || blind || selfDestruct || webhookUrl) && (
            <Stack direction='row' gap={0.75} flexWrap='wrap'>
              {anonymous && <Chip icon={<VisibilityOff fontSize='small' />} label={t('create.anonymousLabel')} size='small' variant='outlined' />}
              {blind && <Chip icon={<LockOutlined fontSize='small' />} label={t('create.blindLabel')} size='small' variant='outlined' />}
              {selfDestruct && <Chip icon={<DeleteForever fontSize='small' />} label={deleteDelay === 0 ? t('create.selfDestructOnClose') : t('create.selfDestructHours', { n: deleteDelay })} size='small' variant='outlined' color='error' />}
              {webhookUrl && <Chip icon={<Webhook fontSize='small' />} label='Webhook' size='small' variant='outlined' />}
            </Stack>
          )}
          <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant='subtitle2' fontWeight={700}>{pendingData?.title}</Typography>
            {pollType === 'multiple_choice' && pendingData?.optionsData?.length > 0 && (
              <>
                <Divider />
                <Box display='flex' flexDirection='column' gap={0.75} sx={{ maxHeight: 240, overflowY: 'auto' }}>
                  {pendingData.optionsData.map((opt, i) => {
                    const optObj = options.find(o => o.value?.trim() === opt)
                    return (
                      <Box key={i} display='flex' alignItems='center' gap={1}>
                        {optObj?.imagePreview && (
                          <Box component='img' src={optObj.imagePreview} sx={{ width: 36, height: 36, borderRadius: 0.5, objectFit: 'cover', flexShrink: 0 }} />
                        )}
                        <Typography variant='body2'>{opt}</Typography>
                        {hasCorrectAnswer && optObj?.is_correct && <CheckCircle sx={{ fontSize: 14, color: 'success.main', ml: 'auto' }} />}
                      </Box>
                    )
                  })}
                </Box>
              </>
            )}
            {pollType === 'word_cloud' && (
              <>
                <Divider />
                <Typography variant='caption' color='text.secondary'>{t('create.wordCloudHint')}</Typography>
              </>
            )}
            {pollType === 'rating' && (
              <>
                <Divider />
                <Typography variant='caption' color='text.secondary'>{t('create.ratingHint')}</Typography>
              </>
            )}
            {pollType === 'ranking' && (
              <>
                <Divider />
                <Typography variant='caption' color='text.secondary'>{t('create.rankingHint')}</Typography>
              </>
            )}
            {pollType === 'quiz_session' && (
              <>
                <Divider />
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxHeight: 240, overflowY: 'auto' }}>
                  {quizQuestions.map((q, i) => (
                    <Box key={i} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Typography variant='caption' fontWeight={700}>Q{i + 1}: {q.title}</Typography>
                      {q.options.filter(o => o.value?.trim()).map((o, j) => (
                        <Stack key={j} direction='row' alignItems='center' gap={0.75} sx={{ pl: 1 }}>
                          {o.is_correct
                            ? <CheckCircle sx={{ fontSize: 12, color: 'success.main', flexShrink: 0 }} />
                            : <Box sx={{ width: 12, height: 12, borderRadius: '50%', border: '1px solid', borderColor: 'divider', flexShrink: 0 }} />}
                          <Typography variant='caption' color={o.is_correct ? 'success.main' : 'text.secondary'}>{o.value}</Typography>
                        </Stack>
                      ))}
                    </Box>
                  ))}
                </Box>
              </>
            )}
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
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography>{t('create.successBody')}</Typography>
          {webhookSecret && (
            <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography variant='caption' color='text.secondary'>{t('create.webhookSecretTitle')}</Typography>
              {[{ label: 'URL', value: webhookUrl }, { label: 'Secret', value: webhookSecret }].map(({ label, value }) => (
                <Stack key={label} direction='row' alignItems='center' gap={1}>
                  <Typography variant='caption' color='text.secondary' sx={{ minWidth: 40 }}>{label}</Typography>
                  <Typography variant='caption' sx={{ flex: 1, fontFamily: 'monospace', wordBreak: 'break-all', bgcolor: 'action.hover', px: 1, py: 0.5, borderRadius: 0.5 }}>{value}</Typography>
                  <IconButton size='small' onClick={() => { navigator.clipboard.writeText(value); setMessage({ message: t('create.webhookSecretCopied'), severity: 'success' }) }}>
                    <ContentCopy sx={{ fontSize: 14 }} />
                  </IconButton>
                </Stack>
              ))}
              <Typography variant='caption' color='text.secondary'>{t('create.webhookSecretHint')}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setShowSuccess(false)}>{t('create.close')}</Button>
          <Button variant='contained' startIcon={<Launch />} onClick={() => navigate(pollType === 'quiz_session' ? `/${lang}/quiz/${idPoll.current}` : `/${lang}/poll/${idPoll.current}`)}>
            {t('create.viewPoll')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={questionModalOpen} onClose={() => setQuestionModalOpen(false)} maxWidth='sm' fullWidth>
        <DialogTitle fontWeight={700}>
          {editingQuestionIndex !== null ? t('create.quizEditQuestion') : t('create.quizAddQuestion')}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label={t('create.quizQuestionTitle')} fullWidth autoFocus
            value={qTitle} onChange={e => setQTitle(e.target.value)}
            inputProps={{ maxLength: 200 }}
          />
          {qImagePreview
            ? (
              <Box position='relative' sx={{ width: '100%', height: 160, borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                <Box component='img' src={qImagePreview} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <Box onClick={() => { setQImageFile(null); setQImagePreview(null) }} sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.45)', opacity: 0, cursor: 'pointer', transition: 'opacity .15s', '&:hover': { opacity: 1 } }}>
                  <Close sx={{ fontSize: 20, color: '#fff' }} />
                </Box>
              </Box>
              )
            : (
              <Button component='label' variant='outlined' startIcon={<AddPhotoAlternate />} sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
                {t('create.quizQuestionImage')}
                <input type='file' hidden accept='image/*' onChange={handleQImageChange} />
              </Button>
              )}
          <Divider />
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {qOptions.map(item => (
              <Box key={item.index} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {item.imagePreview && (
                  <Box position='relative' sx={{ width: '100%', height: 100, borderRadius: 1.5, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                    <Box component='img' src={item.imagePreview} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <Box onClick={() => setQOptions(prev => prev.map(o => o.index === item.index ? { ...o, imageFile: null, imagePreview: null } : o))} sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.45)', opacity: 0, cursor: 'pointer', transition: 'opacity .15s', '&:hover': { opacity: 1 } }}>
                      <Close sx={{ fontSize: 16, color: '#fff' }} />
                    </Box>
                  </Box>
                )}
                <TextField
                  fullWidth size='small'
                  label={t('create.optionLabel', { n: item.index + 1 })}
                  value={item.value || ''}
                  onChange={e => handleQOptionChange(e, item.index)}
                  inputProps={{ maxLength: 200 }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position='end' sx={{ gap: 0.5 }}>
                        <Tooltip title={t('create.quizCorrectLabel')}>
                          <IconButton size='small' tabIndex={-1} onClick={() => setQOptions(prev => prev.map(o => ({ ...o, is_correct: o.index === item.index })))} sx={{ color: item.is_correct ? 'success.main' : 'text.disabled' }}>
                            {item.is_correct ? <CheckCircle fontSize='small' /> : <RadioButtonUnchecked fontSize='small' />}
                          </IconButton>
                        </Tooltip>
                        {!item.imagePreview && (
                          <IconButton component='label' size='small' sx={{ color: 'text.disabled' }} tabIndex={-1}>
                            <AddPhotoAlternate fontSize='small' />
                            <input type='file' hidden accept='image/*' onChange={e => handleQOptionImageChange(e, item.index)} />
                          </IconButton>
                        )}
                        {qOptions.length > 2 && (
                          <IconButton size='small' onClick={() => setQOptions(prev => prev.filter(o => o.index !== item.index).map((o, i) => ({ ...o, index: i })))}>
                            <Remove fontSize='small' />
                          </IconButton>
                        )}
                      </InputAdornment>
                    )
                  }}
                />
              </Box>
            ))}
            <Button startIcon={<Add />} onClick={() => setQOptions(prev => [...prev, { index: prev[prev.length - 1].index + 1 }])} sx={{ alignSelf: 'flex-start' }}>
              {t('create.addOption')}
            </Button>
          </Box>
          <Divider />
          <TextField
            label={t('create.quizQuestionExplanation')} fullWidth multiline rows={2}
            value={qExplanation} onChange={e => setQExplanation(e.target.value)}
            inputProps={{ maxLength: 500 }}
            helperText={t('create.quizQuestionExplanationHint')}
            FormHelperTextProps={{ sx: { mx: 0 } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setQuestionModalOpen(false)}>{t('common.cancel')}</Button>
          <Button variant='contained' onClick={handleSaveQuestion}>{t('create.quizSaveQuestion')}</Button>
        </DialogActions>
      </Dialog>
    </PageWrapper>
  )
}
