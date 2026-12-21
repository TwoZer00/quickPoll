import { useState } from 'react'
import useInstallPrompt from './useInstallPrompt'

export default function useInstallBanner () {
  const { canInstall, install } = useInstallPrompt()
  const [installDismissed, setInstallDismissed] = useState(() => !!sessionStorage.getItem('install_dismissed'))

  const showInstall = canInstall && !installDismissed

  const dismiss = () => {
    sessionStorage.setItem('install_dismissed', '1')
    setInstallDismissed(true)
  }

  const installAndDismiss = () => {
    install()
    dismiss()
  }

  return { showInstall, dismiss, installAndDismiss }
}
