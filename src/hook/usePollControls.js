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
    await closePoll(id)
    const polls = getLastPolls()
    const p = polls.find(p => p.id === id)
    if (p) saveLastPoll({ ...p, closedAt: new Date().toISOString() })
    setMessage?.({ message: t('poll.closedByAuthor'), severity: 'info' })
    setConfirmClose(false)
    onClose?.()
  }

  const handleExtendPoll = async (mins) => {
    await extendPoll(id, mins)
    setConfirmExtend(false)
    setMessage?.({ message: t('poll.extendSuccess'), severity: 'success' })
    onExtend?.(mins)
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
