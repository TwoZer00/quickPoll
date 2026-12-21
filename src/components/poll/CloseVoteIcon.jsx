import { Box } from '@mui/material'
import { HowToVote, RemoveCircle } from '@mui/icons-material'

export default function CloseVoteIcon () {
  return (
    <Box sx={{ position: 'relative', width: 24, height: 24, display: 'inline-flex' }}>
      <HowToVote sx={{ fontSize: 24 }} />
      <RemoveCircle sx={{ fontSize: 11, position: 'absolute', bottom: -1, right: -2, color: 'error.main', bgcolor: 'background.paper', borderRadius: '50%' }} />
    </Box>
  )
}
