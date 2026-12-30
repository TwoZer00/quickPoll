import { useEffect, useRef } from 'react'
import usePollClosed from './usePollClosed'

/**
 * Encapsulates poll lifecycle state for any poll view.
 * Handles: realtime close, realtime duration extension, and notifying
 * non-author participants when the author extends the poll.
 *
 * @param {string} id - Poll id
 * @param {object} data - Poll data from loader ({ closed, durationMinutes, author_id })
 * @param {function} [onExtended] - Called when author extends; receives no args.
 *                                  Only called for non-authors. Omit for views
 *                                  without a notification mechanism (embed, present).
 * @param {string|null} [authorId] - Current user id from useCurrentUserId().
 *                                   Required when onExtended is provided.
 * @returns {{ closed, setClosed, durationMinutes }}
 */
export default function usePollLifecycle (id, data, onExtended, authorId) {
  const authorIdRef = useRef(authorId)
  useEffect(() => { authorIdRef.current = authorId }, [authorId])

  const { closed, setClosed, durationMinutes } = usePollClosed(
    id,
    data.closed,
    data.durationMinutes,
    onExtended
      ? () => { if (authorIdRef.current !== data.author_id) onExtended() }
      : undefined
  )

  return { closed, setClosed, durationMinutes }
}
