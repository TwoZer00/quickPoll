import { Box, Button, Grid, Stack, Typography } from '@mui/material'
import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Add, LockOpenRounded, VisibilityOffRounded, BoltRounded, BarChartRounded } from '@mui/icons-material'
import { useTranslation } from 'react-i18next'
import useTitle from '../hook/useTitle'
import PageWrapper from '../components/PageWrapper'
import PollMock from '../components/PollMock'

export default function Home () {
  const { t } = useTranslation()
  const { lang } = useParams()
  useTitle({ title: t('home.title'), description: t('home.subtitle') })

  const features = useMemo(() => [
    { icon: <LockOpenRounded />, label: t('home.features.noSignup.label'), desc: t('home.features.noSignup.desc') },
    { icon: <VisibilityOffRounded />, label: t('home.features.blind.label'), desc: t('home.features.blind.desc') },
    { icon: <BoltRounded />, label: t('home.features.selfDestruct.label'), desc: t('home.features.selfDestruct.desc') },
    { icon: <BarChartRounded />, label: t('home.features.allFree.label'), desc: t('home.features.allFree.desc') }
  ], [t])

  return (
    <PageWrapper maxWidth='lg' sx={{ alignItems: 'center', justifyContent: { xs: 'flex-start', md: 'center' } }}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: 'center', justifyContent: 'center', gap: { xs: 5, md: 8 }, width: '100%' }}>
        <Stack component='main' gap={3} flex={1} sx={{ maxWidth: { md: 440 } }}>
          <Stack gap={1}>
            <Typography variant='h4' fontWeight={700}>{t('home.title')}</Typography>
            <Typography variant='body1' color='text.secondary' maxWidth='38ch'>
              {t('home.subtitle')}
            </Typography>
          </Stack>
          <Box>
            <Button
              variant='contained' size='large' startIcon={<Add />}
              component={Link} to={`/${lang}/create`}
              sx={{ px: 3, py: 1 }}
            >
              {t('home.createBtn')}
            </Button>
          </Box>
          <Grid container spacing={2}>
            {features.map(f => (
              <Grid item xs={6} key={f.label}>
                <Stack direction='row' alignItems='center' gap={1}>
                  <Box aria-hidden='true' sx={{ color: 'primary.main', display: 'flex', fontSize: 18 }}>{f.icon}</Box>
                  <Stack>
                    <Typography variant='caption' fontWeight={600} color='text.primary' lineHeight={1.2}>{f.label}</Typography>
                    <Typography variant='caption' color='text.secondary'>{f.desc}</Typography>
                  </Stack>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Stack>
        <Box sx={{ display: 'flex', justifyContent: 'center', width: { xs: '100%', md: 400 } }}>
          <PollMock />
        </Box>
      </Box>
    </PageWrapper>
  )
}
