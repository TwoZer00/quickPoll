import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { closePoll, extendPoll } from '../supabase/utils'
import { getLastPolls, saveLastPoll } from '../utils/storage'

export const EXTEND_OPTIONS = [15, 30, 60]

export default function usePollControls (id, { onClose, onExtend, setMessage } = {}) {
  const { t } = useTranslation()
  const [confirmClose, setConfirmClose] = useState(false)
  const [confirmExtend, setConfirmExtend] = useState(false)

  const handleClosePoll = async () => {
    try {
      await closePoll(id)
      const polls = getLastPolls()
      const p = polls.find(p => p.id === id)
      if (p) saveLastPoll({ ...p, closedAt: new Date().toISOString() })
      setMessage?.({ message: t('poll.closedByAuthor'), severity: 'info' })
      setConfirmClose(false)
      onClose?.()
    } catch (err) {
      setMessage?.({ message: err.message, severity: 'error' })
    }
  }

  const handleExtendPoll = async (mins) => {
    try {
      await extendPoll(id, mins)
      setConfirmExtend(false)
      setMessage?.({ message: t('poll.extendSuccess'), severity: 'success' })
      onExtend?.(mins)
    } catch (err) {
      setMessage?.({ message: err.message, severity: 'error' })
    }
  }

  return {
    confirmClose,
    setConfirmClose,
    confirmExtend,
    setConfirmExtend,
    handleClosePoll,
    handleExtendPoll
  }
}
