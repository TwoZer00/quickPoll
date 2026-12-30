import { Box, Typography } from '@mui/material'
import { DragIndicator } from '@mui/icons-material'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import PropTypes from 'prop-types'

export default function RankingSortableItem ({ id, position, title, submitted }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <Box
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto' }}
      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: 1.5, border: '1px solid', borderColor: isDragging ? 'primary.main' : 'divider', bgcolor: isDragging ? 'action.selected' : 'background.paper', boxShadow: isDragging ? 4 : 0, cursor: submitted ? 'default' : 'grab', transition: 'box-shadow 0.2s, border-color 0.2s', userSelect: 'none' }}
      {...(submitted ? {} : { ...attributes, ...listeners })}
    >
      <Typography variant='caption' fontWeight={700} sx={{ minWidth: 20, color: 'primary.main' }}>{position}</Typography>
      <Typography variant='body2' sx={{ flex: 1 }}>{title}</Typography>
      {!submitted && <DragIndicator aria-hidden='true' sx={{ color: 'text.disabled', fontSize: 18 }} />}
    </Box>
  )
}

RankingSortableItem.propTypes = {
  id: PropTypes.string.isRequired,
  position: PropTypes.number.isRequired,
  title: PropTypes.string.isRequired,
  submitted: PropTypes.bool.isRequired
}
