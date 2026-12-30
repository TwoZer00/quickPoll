# QuickPoll — Project Rules

Estas reglas aplican a **todo el código nuevo o modificado** en este proyecto.
Son vinculantes: no se puede omitir ninguna sin justificación explícita.

---

## Stack

- React 18 (JavaScript, no TypeScript)
- Vite 8 + @vitejs/plugin-react
- Material UI 5 — usar componentes MUI, no HTML nativo con estilos custom
- Supabase (Postgres + Realtime + Anonymous Auth)
- React Router DOM v7 (loaders, outlets, useParams)
- i18next + react-i18next — todo texto visible al usuario debe usar `t()`
- vitest 2.x + @testing-library/react para tests

---

## SOLID — obligatorio en todo código nuevo

### S — Single Responsibility
- Cada componente tiene **una sola razón para cambiar**
- Si un componente hace más de una cosa (UI + fetch + lógica de negocio), separarlo
- Estado de UI local → en el componente. Lógica reutilizable → en un hook (`src/hook/`)
- Máximo ~150 líneas por componente. Si supera ese límite, extraer

### O — Open/Closed
- Los componentes deben ser extensibles sin modificar su código interno
- Preferir props de composición (`children`, render props, slots) sobre condicionales internos por tipo
- Nuevos tipos de poll → nuevo componente, no agregar otro `if` al dispatcher existente sin revisar si aplica un mapa de componentes

### L — Liskov Substitution
- Los componentes que reciben las mismas props deben comportarse de forma intercambiable
- No romper el contrato de props al extender un componente

### I — Interface Segregation
- No pasar props que el componente no usa
- Si un componente recibe props opcionales según el contexto, dividirlo o usar composición
- Ejemplo a evitar: `<ShareMenu options={[]} voteCounts={{}} responses={[]} ratingResponses={responses} />`
- Preferir una prop `getExportData` o similar que cada padre resuelva según su tipo

### D — Dependency Inversion
- Los componentes de página **no importan `supabase` directamente**
- Toda interacción con Supabase va en `src/supabase/utils.js` o en un hook de `src/hook/`
- Los componentes dependen de hooks/funciones, no de la implementación de Supabase

---

## Hooks reutilizables — usar siempre que aplique

Antes de escribir lógica inline en un componente, verificar si ya existe un hook:

| Hook | Responsabilidad |
|------|----------------|
| `usePollClosed(id, initialClosed, initialDurationMinutes, onExtended)` | Subscripción Realtime a cierre de poll + extensión de duración |
| `usePollControls(id, callbacks)` | Estado y handlers de close/extend poll |
| `useVoteCounts(id, options)` | Conteo de votos en tiempo real con optimistic updates |
| `useColorMode()` | Tema claro/oscuro vía `ColorModeContext` |
| `useTitle(opts)` | `<title>`, meta description, hreflang |
| `useServiceStatus()` | Estado del servicio (up/down) con polling |
| `usePullToRefresh(fn, ref)` | Pull-to-refresh en móvil |
| `useInstallPrompt()` | PWA install prompt |
| `useInstallBanner()` | Visibilidad del banner de instalación PWA |
| `useFullscreen()` | Toggle fullscreen + estado |
| `useInitAuth()` | Splash screen + auth inicial en primer arranque |
| `useMessageSnackbar()` | Estado del snackbar de mensajes globales |
| `useLiveQuizVotes(pollIds, initial)` | Votos en tiempo real para todas las preguntas de una sesión |
| `useQuizPresenterSync(sessionId, ...)` | Sincronización participante ↔ presentador en quiz session |
| `useTableChannel(table, filter, cb)` | Subscripción Realtime genérica a cambios en una tabla |

Si la lógica se repite en 2+ componentes → extraer a un hook nuevo en `src/hook/`.

---

## Arquitectura — capas y responsabilidades

```
src/
├── pages/          # Orquestación: conecta hooks, pasa datos a componentes
├── components/     # UI pura: recibe props, no llama a supabase directamente
├── hook/           # Lógica con estado: Realtime, auth, UI behavior
├── supabase/
│   ├── utils.js    # Única capa de acceso a datos (Supabase)
│   └── init.js     # Cliente Supabase (singleton)
├── utils/          # Funciones puras sin estado: export, color, storage, theme
├── const/          # Constantes y enums (POLL_DURATION_OPTIONS, ERROR_CODES)
└── error/          # CError — clase de error con código y causa
```

**Reglas de capas:**
- `pages/` puede importar de `hook/`, `supabase/utils.js`, `utils/`, `components/`, `const/`
- `components/` puede importar de `utils/`, `const/`, otros `components/` — **nunca de `supabase/`**
- `hook/` puede importar de `supabase/utils.js`, `supabase/init.js`, `utils/`, `const/`
- `utils/` solo importa de `const/` — sin dependencias de React ni Supabase
- `supabase/utils.js` importa de `supabase/init.js`, `utils/storage.js`, `error/`, `const/`

---

## Routing — convenciones de React Router v7

- Los loaders viven en `src/main.jsx` — son la única capa que llama a `getPoll`, `getOptions`, etc. antes de renderizar
- Los datos del loader se consumen con `useLoaderData()` en el componente de página
- Los errores del loader se lanzan como `CError` y los captura el `errorElement: <Error />`
- Nuevas rutas siguen el patrón `/:lang/...` para soporte i18n
- Rutas sin navbar (`/embed/`, `/present/`) tienen su propio Layout (`EmbedLayout`, `PresentLayout`)

---

## Manejo de errores

- Usar siempre `CError` — nunca `new Error()` directamente en código de aplicación
- Usar `ERROR_CODES` del enum, nunca números mágicos:
  ```js
  import { ERROR_CODES } from '../const/Const'
  throw CError.fromCode(ERROR_CODES.POLL_NOT_FOUND)
  ```
- `CError.fromError(supabaseError)` para envolver errores de Supabase — preserva `.cause`
- Toda función async en `supabase/utils.js` debe tener `try/catch` explícito
- Los componentes muestran errores via `setMessage` del outlet context, no con `alert()`

---

## Patrones prohibidos

```js
// ❌ Leer idioma desde localStorage — no es reactivo
const lang = localStorage.getItem('i18nextLng')?.slice(0, 2) || 'en'

// ✅ Usar i18n.language
const { i18n } = useTranslation()
const lang = i18n.language?.slice(0, 2) || 'en'

// ❌ Importar supabase directamente en un componente de página
import { supabase } from '../supabase/init'
supabase.channel(...).on(...).subscribe()

// ✅ Usar el hook correspondiente
const [closed] = usePollClosed(id, data.closed)

// ❌ fetch sin timeout
const res = await fetch(url)

// ✅ fetch con AbortController
const controller = new AbortController()
const tid = setTimeout(() => controller.abort(), 5000)
const res = await fetch(url, { signal: controller.signal })
clearTimeout(tid)

// ❌ Números mágicos para códigos de error
throw CError.fromCode(17, '...')

// ✅ Usar el enum
import { ERROR_CODES } from '../const/Const'
throw CError.fromCode(ERROR_CODES.INVALID_DATA, '...')

// ❌ buildTheme definida localmente en un componente
function buildTheme(mode) { return createTheme(...) }

// ✅ Importar desde utils
import { buildTheme } from '../utils/theme'

// ❌ URLs de webhook sin validar
if (!url.startsWith('https://')) ...

// ✅ Usar isValidWebhookUrl() de utils/webhook.js
import { isValidWebhookUrl } from '../utils/webhook'

// ❌ Rutas de archivo sin safePath
join(ROOT, userInput)

// ✅ Usar safePath
import { safePath } from '../utils/path'
safePath(ROOT, userInput)
```

---

## Seguridad — obligatorio

- **Nunca** pasar URLs a `fetch()` sin validar el origen (SSRF)
- **Nunca** usar `shell: true` en `spawn()`
- **Nunca** interpolar variables en rutas de archivo sin `safePath()`
- **Nunca** renderizar `href` sin validar que empiece con `http://` o `https://`
- **Nunca** guardar en `localStorage` sin validar la estructura al leer (`Array.isArray`, etc.)
- Toda variable de entorno requerida debe validarse al inicio del módulo con `if (!VAR) throw new Error(...)`
- Webhooks: validar protocolo, parsear con `new URL()`, bloquear rangos privados

---

## Iconos y elementos gráficos

- **No usar emojis como apoyo gráfico** en la UI (ni en JSX, ni en strings traducidos)
- Usar siempre iconos de `@mui/icons-material` — son consistentes con el sistema de diseño MUI
- Si ningún icono de MUI transmite lo que se necesita, avisar explícitamente en el PR/tarea: _"No existe un icono MUI adecuado para X"_ y proponer alternativa (texto, `SvgIcon` custom, o prescindir del icono)
- Los emojis solo están permitidos en contenido generado por el usuario (respuestas de word cloud, nombres de opciones ingresados por el creador del poll)

---

## Calidad de código

- Sin `console.log` en código de producción — usar `if (process.env.DEBUG)` o `console.warn` con prefijo `[NombreHook]`
- Sin `eslint-disable` sin comentario explicando por qué y cuándo se puede quitar
- Sin magic numbers — usar constantes nombradas en `src/const/Const.js`
- Sin duplicación: si el mismo bloque aparece 2+ veces, extraer función/hook/componente
- Toda función async que hace fetch debe tener manejo de error explícito (`try/catch` o `.catch()`)
- Los componentes nuevos deben tener `PropTypes` definidos
- Analítica: usar `track(event, data)` de `src/utils/analytics.js` para eventos de usuario — solo en `PROD`

---

## i18n

- Todo texto visible al usuario usa `t('clave')` — nunca strings hardcodeados en JSX
- Las claves nuevas se agregan en `src/i18n/en.js` **y** `src/i18n/es.js` simultáneamente
- Formato de claves: `seccion.subClave` en camelCase
- El idioma activo se lee de `i18n.language`, nunca de `localStorage` directamente
- Las rutas con idioma siguen el patrón `/:lang/...` — `SUPPORTED_LANGS = ['en', 'es']`

---

## Realtime — Supabase

- Cada subscripción Realtime debe limpiarse en el `return` del `useEffect`:
  ```js
  return () => supabase.removeChannel(channel)
  ```
- Nombrar los canales con el patrón `tabla:id` para evitar colisiones: `poll_close:${id}`, `votes:${pollId}`
- No crear subscripciones duplicadas al mismo canal — usar `usePollClosed` en lugar de inline
- El debounce de `useVoteCounts` (300ms) es intencional — no eliminarlo

---

## Automatización — agente

El agente ejecuta scripts de validación sin pedir confirmación al usuario:

- **Lint**: `npx eslint <archivos> --max-warnings 0` — después de cada modificación de código
- **Tests**: `npx vitest run` — después de cada refactor o cambio de lógica
- **Fix automático**: `npx eslint <archivos> --fix` — para errores de formato corregibles automáticamente
- **Git**: `git add`, `git commit`, `git push` — al completar una unidad de trabajo coherente

### Documentos legales — revisión obligatoria

Antes de hacer commit de cualquier cambio que afecte las siguientes áreas, el agente debe revisar si `public/pp.md`, `public/pp.es.md`, `public/tos.md` y `public/tos.es.md` requieren actualización:

- Nuevos tipos de poll o features visibles al usuario
- Nuevos servicios de terceros (analytics, hosting, storage, etc.)
- Cambios en cómo se almacenan, retienen o eliminan datos (self-destruct, retención, exportación)
- Cambios en la API pública o webhooks
- Cambios en autenticación o anonimato
- Cambios en `localStorage` (qué se guarda, cuándo se borra)

Si alguno de esos archivos requiere cambios, actualizarlos en el mismo commit e incluir la fecha de actualización real (`**Last Updated:** <mes> <año>` / `**Última actualización:** <mes> <año>`).

Solo se interrumpe al usuario cuando:
- Hay errores de lint que requieren decisión de diseño (no son auto-fixables)
- Los tests fallan por un motivo no obvio
- Se necesita input sobre el mensaje de commit o el alcance del cambio

---

## Tests

- Los tests viven en `src/test/` con la misma estructura que `src/`
- Usar `vitest` + `@testing-library/react`
- Toda función utilitaria nueva en `src/utils/` debe tener tests
- Los hooks con lógica compleja deben tener tests con `renderHook`
- No mockear `supabase` en tests de utils puras — las utils puras no deben depender de Supabase

---

## Tamaño y escala

QuickPoll es una **SPA mediana** (~15 páginas, ~50 componentes, ~19 hooks). Las decisiones de arquitectura deben ser proporcionales:

- **No over-engineer**: no introducir Redux, Zustand, React Query, ni Context global de datos — el estado local + hooks + loaders de React Router es suficiente
- **No under-engineer**: no poner lógica de negocio en componentes de UI ni duplicar subscripciones Realtime
- **Lazy loading**: todas las páginas se cargan con `React.lazy()` — mantener ese patrón para nuevas páginas
- **Code splitting natural**: cada página es su propio chunk — no importar páginas desde otras páginas
- **Sin librerías nuevas** sin justificación: el stack actual cubre todos los casos de uso. Evaluar si una utilidad puede implementarse en <20 líneas antes de agregar una dependencia
