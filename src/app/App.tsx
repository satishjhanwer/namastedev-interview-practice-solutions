import { lazy, Suspense } from 'react';
import { Routes, Route, Link as RouterLink } from 'react-router-dom';
import { AppBar, Box, Button, Container, Toolbar, Typography, Stack } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import ErrorBoundary from './shared/ErrorBoundary';

const SolutionPage = lazy(() => import('./pages/SolutionPage'));

export default function App() {
  return (
    <>
      <AppBar position="static" color="transparent" elevation={0}>
        <Toolbar sx={{ py: 1 }}>
          <Typography variant="h4" component="h1" sx={{ flexGrow: 1, fontWeight: 800, color: 'text.primary' }}>
            <Box component={RouterLink} to="/" sx={{ color: 'inherit' }}>
              Frontend Interview Practice Solutions
            </Box>
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              endIcon={<OpenInNewIcon />}
              href="https://namastedev.com/practice?search=&sortBy=default&language=reactJs&difficulty_level=All&status=All&companies=All&tags=All&page=1"
              target="_blank"
              rel="noreferrer noopener"
            >
              Problems
            </Button>
            <Button
              endIcon={<OpenInNewIcon />}
              href="https://github.com/satishjhanwer/namastedev-interview-practice-solutions"
              target="_blank"
              rel="noreferrer noopener"
            >
              Repo
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ py: 3 }}>
        <Container maxWidth="lg">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route
              path="/s/:slug"
              element={
                <ErrorBoundary>
                  <Suspense fallback={<div>Loading…</div>}>
                    <SolutionPage />
                  </Suspense>
                </ErrorBoundary>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Container>
      </Box>
    </>
  );
}
