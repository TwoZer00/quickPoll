import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import PropTypes from 'prop-types'
import { EXTEND_OPTIONS } from '../../hook/usePollControls'

export default function PollControlDialogs ({
  confirmClose, onCancelClose, onConfirmClose,
  confirmExtend, onCancelExtend, onConfirmExtend
}) {
  const { t } = useTranslation()
  const [extendMins, setExtendMins] = useState(EXTEND_OPTIONS[0])

  return (
    <>
      <Dialog open={confirmClose} onClose={onCancelClose} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.closeConfirmTitle')}</DialogTitle>
        <DialogContent>
          <Typography variant='body2' color='text.secondary'>{t('poll.closeConfirmBody')}</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancelClose}>{t('common.cancel')}</Button>
          <Button variant='contained' color='error' onClick={onConfirmClose}>{t('poll.closePoll')}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmExtend} onClose={onCancelExtend} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.extendConfirmTitle')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant='body2' color='text.secondary'>{t('poll.extendConfirmBody')}</Typography>
          <Stack direction='row' justifyContent='center'>
            <ToggleButtonGroup
              value={extendMins} exclusive onChange={(_, v) => v && setExtendMins(v)} size='small'
              sx={{ '& .MuiToggleButton-root': { px: 2, border: '1px solid', borderColor: 'divider', textTransform: 'none' } }}
            >
              {EXTEND_OPTIONS.map(m => (
                <ToggleButton key={m} value={m}>{t('poll.extendOption', { n: m })}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCancelExtend}>{t('common.cancel')}</Button>
          <Button variant='contained' onClick={() => onConfirmExtend(extendMins)}>{t('poll.extendPoll')}</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

PollControlDialogs.propTypes = {
  confirmClose: PropTypes.bool.isRequired,
  onCancelClose: PropTypes.func.isRequired,
  onConfirmClose: PropTypes.func.isRequired,
  confirmExtend: PropTypes.bool.isRequired,
  onCancelExtend: PropTypes.func.isRequired,
  onConfirmExtend: PropTypes.func.isRequired
}
