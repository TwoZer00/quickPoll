import { useState, useEffect } from 'react'

export default function useMessageSnackbar () {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState()

  useEffect(() => {
    if (message?.message) {
      setOpen(true)
    } else {
      setMessage(null)
    }
  }, [message])

  const handleClose = () => setOpen(false)

  return { open, message, setMessage, handleClose }
}
