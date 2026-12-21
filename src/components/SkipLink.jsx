export default function SkipLink () {
  // Text is intentionally hardcoded: this component renders before i18n initializes
  // and must always be in English for screen reader compatibility
  return (
    <a
      href='#main-content'
      style={{ position: 'absolute', left: '-9999px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden', zIndex: 9999 }}
      onFocus={(e) => { e.target.style.position = 'static'; e.target.style.width = 'auto'; e.target.style.height = 'auto' }}
      onBlur={(e) => { e.target.style.position = 'absolute'; e.target.style.left = '-9999px'; e.target.style.width = '1px'; e.target.style.height = '1px' }}
    >
      Skip to main content
    </a>
  )
}
