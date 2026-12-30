import { useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { Add, Launch, AccessTime, BallotOutlined, Cloud, VisibilityOff, DeleteForever, LockOutlined, ContentCopy, Webhook, Quiz, CheckCircle, CompareArrows, Star, FormatListNumbered, Edit, DragIndicator, Remove, Close } from '@mui/icons-material'
import { Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, IconButton, LinearProgress, Link, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createPoll, createQuizSession, registerWebhook } from '../supabase/utils'
import QuestionModal from '../components/poll/QuestionModal'
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors, DragOverlay } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import PropTypes from 'prop-types'
import { uploadImage } from '../utils/cloudinary'
import useTitle from '../hook/useTitle'
import PageWrapper from '../components/PageWrapper'
import { POLL_DURATION_OPTIONS, REQUEST_STATE } from '../const/Const'
import CError from '../error/Error'
import { track } from '../utils/analytics'
import dayjs from 'dayjs'
import { isValidWebhookUrl } from '../utils/webhook'
import OptionsEditor from '../components/poll/OptionsEditor'
import DurationPicker from '../components/poll/DurationPicker'
import AdvancedOptions from '../components/poll/AdvancedOptions'

function VersusPreview ({ options }) {
  const filledOptions = options.filter(o => o.value?.trim())
  const a = filledOptions[0]
  const b = filledOptions[1]
  const colorA = a?.dominantColor || '#3949ab'
  const colorB = b?.dominantColor || '#e53935'
  const labelA = a?.value?.trim() || '?'
  const labelB = b?.value?.trim() || '?'
  return (
    <Box sx={{ position: 'relative', height: 48, borderRadius: 1.5, overflow: 'hidden', display: 'flex', opacity: 0.9 }}>
      <Box sx={{ flex: 1, background: colorA, display: 'flex', alignItems: 'center', pl: 1.5, overflow: 'hidden' }}>
        <Typography variant='caption' fontWeight={700} noWrap sx={{ color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.4)' }}>{labelA}</Typography>
      </Box>
      <Box sx={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%,-50%)',
        bgcolor: 'background.paper',
        borderRadius: '50%',
        width: 24,
        height: 24,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 1,
        zIndex: 1
      }}
      >
        <Typography sx={{ fontSize: '0.5rem', fontWeight: 900, letterSpacing: 0.5 }}>VS</Typography>
      </Box>
      <Box sx={{ flex: 1, background: colorB, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', pr: 1.5, overflow: 'hidden' }}>
        <Typography variant='caption' fontWeight={700} noWrap sx={{ color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.4)' }}>{labelB}</Typography>
      </Box>
    </Box>
  )
}
VersusPreview.propTypes = { options: PropTypes.array.isRequired }

function QuestionSortableRow ({ id, question, index, onEdit, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const { t } = useTranslation()
  const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto', opacity: isDragging ? 0 : 1 }
  return (
    <Box ref={setNodeRef} style={style} sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.25, border: '1px solid', borderColor: isDragging ? 'primary.main' : 'divider', borderRadius: 1.5, bgcolor: isDragging ? 'action.selected' : 'background.paper', userSelect: 'none' }}>
      <Box {...attributes} {...listeners} sx={{ display: 'flex', cursor: 'grab', color: 'text.disabled', touchAction: 'none' }}>
        <DragIndicator sx={{ fontSize: 18 }} />
      </Box>
      {question.imagePreview && <Box component='img' src={question.imagePreview} sx={{ width: 32, height: 32, borderRadius: 0.5, objectFit: 'cover', flexShrink: 0 }} />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant='body2' noWrap>{question.title}</Typography>
        <Typography variant='caption' color='text.secondary'>{t('create.quizQuestionOpts', { n: question.options.filter(o => o.value?.trim()).length })}</Typography>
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
  const VALID_POLL_TYPES = ['multiple_choice', 'word_cloud', 'quiz_session', 'rating', 'ranking']
  const [searchParams] = useSearchParams()
  const initialType = VALID_POLL_TYPES.includes(searchParams.get('type')) ? searchParams.get('type') : 'multiple_choice'
  const [pollType, setPollType] = useState(initialType)
  const idPoll = useRef()
  const [titleError, setTitleError] = useState('')
  const [duration, setDuration] = useState(30)
  const { setMessage } = useOutletContext()
  const { lang } = useParams()
  const [requestState, setRequestState] = useState(REQUEST_STATE.none)
  const [showSuccess, setShowSuccess] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [pendingData, setPendingData] = useState(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [anonymous, setAnonymous] = useState(false)
  const [blind, setBlind] = useState(false)
  const [selfDestruct, setSelfDestruct] = useState(false)
  const [deleteDelay, setDeleteDelay] = useState(0)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const advancedRef = useRef()
  const [webhookUrl, setWebhookUrl] = useState('')
  const [webhookUrlError, setWebhookUrlError] = useState('')
  const [webhookSecret, setWebhookSecret] = useState('')
  const [description, setDescription] = useState('')
  const [showDescription, setShowDescription] = useState(false)
  const [hasCorrectAnswer, setHasCorrectAnswer] = useState(false)
  const [versus, setVersus] = useState(false)

  const pollMode = hasCorrectAnswer ? 'quiz' : versus ? 'versus' : null
  const handlePollModeChange = (_, v) => {
    setHasCorrectAnswer(v === 'quiz')
    setVersus(v === 'versus')
    if (v !== 'quiz') setOptions(prev => prev.map(o => ({ ...o, is_correct: false })))
  }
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
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(null)

  const openNewQuestion = () => { setEditingQuestionIndex(null); setQuestionModalOpen(true) }
  const openEditQuestion = (i) => { setEditingQuestionIndex(i); setQuestionModalOpen(true) }

  const handleSaveQuestion = (question) => {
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
    if (v !== 'multiple_choice') { setHasCorrectAnswer(false); setVersus(false) }
    if (v === 'ranking') { setBlind(true) } else { setBlind(false) }
    requestAnimationFrame(() => {
      const selected = pollTypeScrollRef.current?.querySelector('[aria-pressed="true"]')
      selected?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    })
  }

  const effectiveDelayMinutes = selfDestruct ? deleteDelay * 60 : null
  const navigate = useNavigate()
  useTitle({ title: t('create.pageTitle'), description: t('create.subtitle') })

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

    if (!valid) throw new CError(t('create.errors.fixErrors'))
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
      setRequestState(REQUEST_STATE.pending)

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
        const sessionId = await createQuizSession({ title, description: description.trim() || null, questions: questionsWithUploads, durationMinutes: duration, anonymous, blind, deleteDelayMinutes: effectiveDelayMinutes })
        setRequestState(REQUEST_STATE.success)
        idPoll.current = sessionId
        setShowSuccess(true)
        track('quiz_session_created', { questions: quizQuestions.length, duration })
        setTimeout(() => setRequestState(REQUEST_STATE.none), 2000)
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
      try {
        const id = await createPoll({ title, options: pollType === 'rating' ? { ratingScale } : optionsWithImages, durationMinutes: duration, pollType: effectivePollType, anonymous, blind, deleteDelayMinutes: effectiveDelayMinutes, description: description.trim() || null, versus: pollType === 'multiple_choice' && versus })
        if (webhookUrl) {
          try {
            const secret = await registerWebhook({ pollId: id, url: webhookUrl })
            setWebhookSecret(secret)
          } catch (_) { /* non-blocking */ }
        }
        setRequestState(REQUEST_STATE.success)
        idPoll.current = id
        setShowSuccess(true)
        track('poll_created', { options: optionsWithImages.length, duration, pollType: effectivePollType })
      } catch {
        setRequestState(REQUEST_STATE.error)
        setMessage({ message: t('create.errors.createFailed'), severity: 'error' }
        )
      } finally {
        setTimeout(() => setRequestState(REQUEST_STATE.none), 2000)
      }
    } catch (err) {
      setMessage({ message: err.message, severity: 'error' })
    }
  }

  return (
    <PageWrapper>
      <Paper elevation={0} variant='outlined' sx={{ width: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <LinearProgress variant='indeterminate' aria-hidden={requestState !== REQUEST_STATE.pending} sx={{ visibility: requestState === REQUEST_STATE.pending ? 'visible' : 'hidden' }} />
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
            <Box display='flex' flexDirection='column' gap={1}>
              {pollType === 'multiple_choice' && (
                <ToggleButtonGroup
                  size='small' exclusive value={pollMode} onChange={handlePollModeChange} fullWidth
                  sx={{ '& .MuiToggleButton-root': { border: '1px solid', borderColor: 'divider', textTransform: 'none', py: 0.75, flex: 1 } }}
                >
                  <ToggleButton value='quiz'>
                    <CheckCircle fontSize='small' sx={{ mr: 0.75 }} />
                    {t('create.quizCorrectToggle')}
                  </ToggleButton>
                  {options.filter(o => o.value?.trim()).length <= 2 && (
                    <ToggleButton value='versus'>
                      <CompareArrows fontSize='small' sx={{ mr: 0.75 }} />
                      {t('create.versusToggle')}
                    </ToggleButton>
                  )}
                </ToggleButtonGroup>
              )}
              {pollType === 'multiple_choice' && versus && (
                <VersusPreview options={options} />
              )}
              <OptionsEditor
                options={options}
                setOptions={setOptions}
                hasCorrectAnswer={hasCorrectAnswer}
                setHasCorrectAnswer={setHasCorrectAnswer}
                setMessage={setMessage}
                showCorrectToggle={false}
                maxOptions={versus ? 2 : undefined}
              />
            </Box>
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
                              <Typography variant='caption' color='text.secondary'>{t('create.quizQuestionOpts', { n: q.options.filter(o => o.value?.trim()).length })}</Typography>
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
            <DurationPicker duration={duration} setDuration={setDuration} />
            <Button type='submit' variant='contained' color='primary' size='large' fullWidth disabled={requestState === REQUEST_STATE.pending}>
              {pollType === 'quiz_session' ? t('create.createQuizBtn') : t('create.createBtn')}
            </Button>
          </Box>

          <Box display='flex' flexDirection='column' gap={1}>
            <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'>
              <Button
                size='small' onClick={() => {
                  const next = !showAdvanced
                  setShowAdvanced(next)
                  if (next) requestAnimationFrame(() => advancedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }))
                }}
                sx={{ color: 'text.secondary', textTransform: 'none', p: 0, '&:hover': { background: 'none', color: 'text.primary' } }}
                disableRipple
              >
                <Typography variant='caption' display='flex' alignItems='center' gap={0.75}>
                  {showAdvanced ? '▾' : '▸'} {t('create.advancedOptions')}
                  {!showAdvanced && <VisibilityOff sx={{ fontSize: '1rem', opacity: anonymous ? 1 : 0.25 }} />}
                  {!showAdvanced && <LockOutlined sx={{ fontSize: '1rem', opacity: blind ? 1 : 0.25 }} />}
                  {!showAdvanced && <DeleteForever sx={{ fontSize: '1rem', opacity: selfDestruct ? 1 : 0.25, color: selfDestruct ? 'error.main' : 'inherit' }} />}
                  {!showAdvanced && <Webhook sx={{ fontSize: '1rem', opacity: webhookUrl ? 1 : 0.25 }} />}
                </Typography>
              </Button>
            </Stack>
            {showAdvanced && (
              <Box ref={advancedRef}>
                <AdvancedOptions
                  anonymous={anonymous} setAnonymous={setAnonymous}
                  blind={blind} setBlind={setBlind}
                  selfDestruct={selfDestruct} setSelfDestruct={setSelfDestruct}
                  deleteDelay={deleteDelay} setDeleteDelay={setDeleteDelay}
                  webhookUrl={webhookUrl} setWebhookUrl={setWebhookUrl}
                  webhookUrlError={webhookUrlError} setWebhookUrlError={setWebhookUrlError}
                  hiddenOptions={pollType === 'ranking' ? ['blind'] : undefined}
                />
              </Box>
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
                <Link href={`/${lang}/terms`} target='_blank' rel='noreferrer'>{t('create.termsLink')}</Link>
                {' '}{t('create.termsAnd')}{' '}
                <Link href={`/${lang}/privacy`} target='_blank' rel='noreferrer'>{t('create.privacyLink')}</Link>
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

      <QuestionModal
        open={questionModalOpen}
        onClose={() => setQuestionModalOpen(false)}
        onSave={handleSaveQuestion}
        editingQuestion={editingQuestionIndex !== null ? quizQuestions[editingQuestionIndex] : null}
        questionIndex={editingQuestionIndex !== null ? editingQuestionIndex : quizQuestions.length}
        setMessage={setMessage}
      />
    </PageWrapper>
  )
}
