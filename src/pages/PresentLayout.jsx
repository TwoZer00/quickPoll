import { useEffect } from 'react'
import { ColorModeProvider } from '../hook/useColorMode'
import { IsolatedLayoutInner } from './EmbedLayout'

export default function PresentLayout () {
  useEffect(() => {
    document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow')
    return () => document.querySelector('meta[name="robots"]')?.setAttribute('content', 'index, follow')
  }, [])
  return (
    <ColorModeProvider>
      <IsolatedLayoutInner />
    </ColorModeProvider>
  )
}
