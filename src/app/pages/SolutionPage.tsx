import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import { Box, Button, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { marked } from 'marked';
import { findSolution, getLazyComponent } from '../registry';
import PlaygroundShell from '../shared/PlaygroundShell';
import ErrorBoundary from '../shared/ErrorBoundary';

// Kept here rather than in the registry so this text stays out of the initial bundle.
const readmeGlobs = import.meta.glob('../../solutions/*/README.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

const cssGlobs = import.meta.glob('../../solutions/*/styles.css', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

export default function SolutionPage() {
  const { slug = '' } = useParams();
  const entry = findSolution(slug);
  const readme = readmeGlobs[`../../solutions/${slug}/README.md`];
  const [tab, setTab] = useState<0 | 1>(0);
  // getLazyComponent caches the lazy component on the registry entry itself, so this
  // stays referentially stable across renders despite being resolved via a function call.
  const Comp = useMemo(() => (entry ? getLazyComponent(entry) : null), [entry]);

  useEffect(() => {
    if (!entry) return;
    const siteTitle = document.title;
    document.title = `${entry.title} | ${siteTitle}`;
    return () => {
      document.title = siteTitle;
    };
  }, [entry]);

  if (!entry) {
    return (
      <Typography>
        Unknown solution: <code>{slug}</code>
      </Typography>
    );
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Clipboard permission denied or unsupported - nothing actionable to do here.
    }
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
          {entry.title}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button startIcon={<ContentCopyIcon />} onClick={copyLink}>
            Copy link
          </Button>
          <Button component={RouterLink} to="/" startIcon={<ArrowBackIcon />} nativeButton={false}>
            All solutions
          </Button>
        </Stack>
      </Stack>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mt: 1.5 }}>
        <Tab label="Render" />
        <Tab label="Readme" disabled={!readme} />
      </Tabs>

      {tab === 0 && Comp && (
        <Box sx={{ mt: 2 }}>
          <Suspense fallback={<div>Loading…</div>}>
            <ErrorBoundary>
              <PlaygroundShell css={cssGlobs[`../../solutions/${slug}/styles.css`]}>
                {/* Comp is memoized via the registry cache, not recreated per render - see getLazyComponent */}
                {/* eslint-disable-next-line react-hooks/static-components */}
                <Comp />
              </PlaygroundShell>
            </ErrorBoundary>
          </Suspense>
        </Box>
      )}

      {tab === 1 && readme && (
        <Box sx={{ mt: 2, color: 'text.secondary' }} dangerouslySetInnerHTML={{ __html: marked.parse(readme) as string }} />
      )}
    </Paper>
  );
}
