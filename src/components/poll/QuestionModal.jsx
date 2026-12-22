import { useState, useEffect } from 'react'
import { Add, AddPhotoAlternate, Close, CheckCircle, RadioButtonUnchecked, Remove } from '@mui/icons-material'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, InputAdornment, TextField, Tooltip } from '@mui/material'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { getDominantColor } from '../../utils/color'

const EMPTY_OPTIONS = [{ index: 0 }, { index: 1 }]

export default function QuestionModal ({ open, onClose, onSave, editingQuestion, questionIndex, setMessage }) {
  const { t } = useTranslation()
  const [title, setTitle] = useState('')
  const [explanation, setExplanation] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [options, setOptions] = useState(EMPTY_OPTIONS)

  useEffect(() => {
    if (!open) return
    if (editingQuestion) {
      setTitle(editingQuestion.title)
      setExplanation(editingQuestion.explanation || '')
      setImageFile(editingQuestion.imageFile || null)
      setImagePreview(editingQuestion.imagePreview || null)
      setOptions(editingQuestion.options.map((o, i) => ({ ...o, index: i })))
    } else {
      setTitle('')
      setExplanation('')
      setImageFile(null)
      setImagePreview(null)
      setOptions(EMPTY_OPTIONS)
    }
  }, [open, editingQuestion])

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setMessage({ message: t('create.errors.imageType'), severity: 'error' }); return }
    if (file.size > 5 * 1024 * 1024) { setMessage({ message: t('create.errors.imageSize'), severity: 'error' }); return }
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleOptionChange = (e, index) => {
    const value = e.target.value
    setOptions(prev => prev.map(o => o.index === index ? { ...o, value, error: false } : o))
  }

  const handleOptionImageChange = (e, index) => {
    const file = e.target.files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setMessage({ message: t('create.errors.imageType'), severity: 'error' }); return }
    if (file.size > 5 * 1024 * 1024) { setMessage({ message: t('create.errors.imageSize'), severity: 'error' }); return }
    const preview = URL.createObjectURL(file)
    getDominantColor(file).then(color => {
      setOptions(prev => prev.map(o => o.index === index ? { ...o, imageFile: file, imagePreview: preview, dominantColor: color } : o))
    })
  }

  const handleSave = () => {
    const n = questionIndex != null ? questionIndex + 1 : '?'
    if (!title.trim() || title.trim().length < 3) {
      setMessage({ message: t('create.errors.quizQuestionNeedTitle', { n }), severity: 'error' }); return
    }
    if (options.filter(o => o.value?.trim()).length < 2) {
      setMessage({ message: t('create.errors.quizQuestionNeedOptions', { n }), severity: 'error' }); return
    }
    if (!options.some(o => o.is_correct)) {
      setMessage({ message: t('create.errors.quizQuestionNoCorrect', { n }), severity: 'error' }); return
    }
    onSave({
      uid: editingQuestion?.uid ?? crypto.randomUUID(),
      title: title.trim(),
      explanation: explanation.trim() || null,
      imageFile,
      imagePreview,
      options
    })
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth='sm' fullWidth>
      <DialogTitle fontWeight={700}>
        {editingQuestion ? t('create.quizEditQuestion') : t('create.quizAddQuestion')}
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
        <TextField
          label={t('create.quizQuestionTitle')} fullWidth autoFocus
          value={title} onChange={e => setTitle(e.target.value)}
          inputProps={{ maxLength: 200 }}
        />
        {imagePreview
          ? (
            <Box position='relative' sx={{ width: '100%', height: 160, borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
              <Box component='img' src={imagePreview} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <Box onClick={() => { setImageFile(null); setImagePreview(null) }} sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.45)', opacity: 0, cursor: 'pointer', transition: 'opacity .15s', '&:hover': { opacity: 1 } }}>
                <Close sx={{ fontSize: 20, color: '#fff' }} />
              </Box>
            </Box>
            )
          : (
            <Button component='label' variant='outlined' startIcon={<AddPhotoAlternate />} sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
              {t('create.quizQuestionImage')}
              <input type='file' hidden accept='image/*' onChange={handleImageChange} />
            </Button>
            )}
        <Divider />
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {options.map(item => (
            <Box key={item.index} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {item.imagePreview && (
                <Box position='relative' sx={{ width: '100%', height: 100, borderRadius: 1.5, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                  <Box component='img' src={item.imagePreview} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <Box onClick={() => setOptions(prev => prev.map(o => o.index === item.index ? { ...o, imageFile: null, imagePreview: null } : o))} sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.45)', opacity: 0, cursor: 'pointer', transition: 'opacity .15s', '&:hover': { opacity: 1 } }}>
                    <Close sx={{ fontSize: 16, color: '#fff' }} />
                  </Box>
                </Box>
              )}
              <TextField
                fullWidth size='small'
                label={t('create.optionLabel', { n: item.index + 1 })}
                value={item.value || ''}
                onChange={e => handleOptionChange(e, item.index)}
                inputProps={{ maxLength: 200 }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position='end' sx={{ gap: 0.5 }}>
                      <Tooltip title={t('create.quizCorrectLabel')}>
                        <IconButton
                          size='small' tabIndex={-1}
                          onClick={() => setOptions(prev => prev.map(o => ({ ...o, is_correct: o.index === item.index })))}
                          sx={{ color: item.is_correct ? 'success.main' : 'text.disabled' }}
                        >
                          {item.is_correct ? <CheckCircle fontSize='small' /> : <RadioButtonUnchecked fontSize='small' />}
                        </IconButton>
                      </Tooltip>
                      {!item.imagePreview && (
                        <IconButton component='label' size='small' sx={{ color: 'text.disabled' }} tabIndex={-1}>
                          <AddPhotoAlternate fontSize='small' />
                          <input type='file' hidden accept='image/*' onChange={e => handleOptionImageChange(e, item.index)} />
                        </IconButton>
                      )}
                      {options.length > 2 && (
                        <IconButton size='small' onClick={() => setOptions(prev => prev.filter(o => o.index !== item.index).map((o, i) => ({ ...o, index: i })))}>
                          <Remove fontSize='small' />
                        </IconButton>
                      )}
                    </InputAdornment>
                  )
                }}
              />
            </Box>
          ))}
          <Button startIcon={<Add />} onClick={() => setOptions(prev => [...prev, { index: prev[prev.length - 1].index + 1 }])} sx={{ alignSelf: 'flex-start' }}>
            {t('create.addOption')}
          </Button>
        </Box>
        <Divider />
        <TextField
          label={t('create.quizQuestionExplanation')} fullWidth multiline rows={2}
          value={explanation} onChange={e => setExplanation(e.target.value)}
          inputProps={{ maxLength: 500 }}
          helperText={t('create.quizQuestionExplanationHint')}
          FormHelperTextProps={{ sx: { mx: 0 } }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant='contained' onClick={handleSave}>{t('create.quizSaveQuestion')}</Button>
      </DialogActions>
    </Dialog>
  )
}

QuestionModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  editingQuestion: PropTypes.object,
  questionIndex: PropTypes.number,
  setMessage: PropTypes.func.isRequired
}
