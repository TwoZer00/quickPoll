import { DeleteForever, LockOutlined, VisibilityOff, WarningAmberRounded } from '@mui/icons-material'
import { Box, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import PropTypes from 'prop-types'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { DELETE_DELAY_OPTIONS } from '../../const/Const'
import { isValidWebhookUrl } from '../../utils/webhook'

export default function AdvancedOptions ({
  anonymous, setAnonymous,
  blind, setBlind,
  selfDestruct, setSelfDestruct,
  deleteDelay, setDeleteDelay,
  webhookUrl, setWebhookUrl,
  webhookUrlError, setWebhookUrlError,
  hiddenOptions
}) {
  const { t } = useTranslation()
  const anonymousRef = useRef()
  const blindRef = useRef()
  const selfDestructRef = useRef()
  const webhookRef = useRef()

  return (
    <Box display='flex' flexDirection='column' gap={1}>
      <ToggleButtonGroup
        size='small'
        onChange={(_, vals) => {
          setAnonymous(vals.includes('anonymous'))
          if (!hiddenOptions?.includes('blind')) {
            setBlind(vals.includes('blind'))
            if (vals.includes('blind') && deleteDelay === 0) setDeleteDelay(1)
          }
          setSelfDestruct(vals.includes('selfDestruct'))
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
        {!hiddenOptions?.includes('blind') && (
          <Tooltip title={t('create.blindPoll')} placement='bottom'>
            <ToggleButton value='blind' ref={blindRef}>
              <LockOutlined fontSize='small' />
              <Typography variant='caption'>{t('create.blindLabel')}</Typography>
            </ToggleButton>
          </Tooltip>
        )}
        <Tooltip title={t('create.selfDestructDesc')} placement='bottom'>
          <ToggleButton value='selfDestruct' ref={selfDestructRef}>
            <DeleteForever fontSize='small' />
            <Typography variant='caption'>{t('create.selfDestructLabel')}</Typography>
          </ToggleButton>
        </Tooltip>
      </ToggleButtonGroup>
      {hiddenOptions?.includes('blind') && (
        <Stack direction='row' alignItems='center' gap={0.5}>
          <LockOutlined sx={{ fontSize: 14, color: 'text.disabled' }} />
          <Typography variant='caption' color='text.secondary'>{t('create.rankingBlindForced')}</Typography>
        </Stack>
      )}

      {selfDestruct && (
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

      {anonymous
        ? <Typography variant='caption' color='text.secondary'>{t('create.webhookDisabledAnonymous')}</Typography>
        : (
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
              if (webhookUrl && !isValidWebhookUrl(webhookUrl)) setWebhookUrlError(t('create.errors.webhookInvalid'))
            }}
          />
          )}
    </Box>
  )
}

AdvancedOptions.propTypes = {
  anonymous: PropTypes.bool.isRequired,
  setAnonymous: PropTypes.func.isRequired,
  blind: PropTypes.bool.isRequired,
  setBlind: PropTypes.func.isRequired,
  selfDestruct: PropTypes.bool.isRequired,
  setSelfDestruct: PropTypes.func.isRequired,
  deleteDelay: PropTypes.number.isRequired,
  setDeleteDelay: PropTypes.func.isRequired,
  webhookUrl: PropTypes.string.isRequired,
  setWebhookUrl: PropTypes.func.isRequired,
  webhookUrlError: PropTypes.string.isRequired,
  setWebhookUrlError: PropTypes.func.isRequired,
  hiddenOptions: PropTypes.arrayOf(PropTypes.string)
}
