import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Card,
  CardContent,
  Chip,
  Fab,
  FormControl,
  FormHelperText,
  Grid,
  Link,
  OutlinedInput,
  Stack,
  Typography,
  Box,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { getAllSolutions } from '../registry';

const PAGE_SIZE = 12;

export default function Home() {
  const nav = useNavigate();
  const items = getAllSolutions();
  const [selected, setSelected] = useState(0);
  const [params, setParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const liveRef = useRef<HTMLParagraphElement | null>(null);

  const initialQ = params.get('q') ?? '';
  const [q, setQ] = useState(initialQ);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (q) {
          next.set('q', q);
        } else {
          next.delete('q');
        }
        return next;
      },
      { replace: true },
    );
  }, [q, setParams]);

  const filtered = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter((it) => {
      const text = [it.title, it.slug, it.meta?.difficulty, it.meta?.status, ...(it.meta?.tags ?? [])].join(' ').toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [items, q]);

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [prevFiltered, setPrevFiltered] = useState(filtered);
  if (filtered !== prevFiltered) {
    setPrevFiltered(filtered);
    setVisibleCount(PAGE_SIZE);
  }

  const visibleItems = filtered.slice(0, visibleCount);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useCallback(
    (node: HTMLDivElement | null) => {
      observerRef.current?.disconnect();
      if (!node) {
        return;
      }
      observerRef.current = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setVisibleCount((v) => Math.min(filtered.length, v + PAGE_SIZE));
          }
        },
        { rootMargin: '200px' },
      );
      observerRef.current.observe(node);
    },
    [filtered.length],
  );

  useEffect(() => {
    if (!liveRef.current) {
      return;
    }
    liveRef.current.textContent = `Showing ${filtered.length} of ${items.length} solutions.`;
  }, [filtered.length, items.length]);

  const selectedIndex = filtered.length ? Math.min(selected, filtered.length - 1) : 0;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!filtered.length) {
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(selectedIndex + 1, filtered.length - 1);
      setSelected(next);
      if (next >= visibleCount) {
        setVisibleCount((v) => Math.min(filtered.length, v + PAGE_SIZE));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected(Math.max(selectedIndex - 1, 0));
    } else if (e.key === 'Enter') {
      nav(`/s/${filtered[selectedIndex].slug}`);
    }
  };

  const chipColor = (label: string) => {
    if (/^easy$/i.test(label)) return 'success';
    if (/^medium$/i.test(label)) return 'warning';
    if (/^hard$/i.test(label)) return 'error';
    if (/^done$/i.test(label)) return 'primary';
    if (/^wip$/i.test(label)) return 'secondary';
    return 'default';
  };

  const onChipClick = (text: string | undefined) => {
    if (text) {
      const parts = new Set(q.split(/\s+/).filter(Boolean));
      parts.add(text.toLowerCase());
      setQ(Array.from(parts).join(' '));
    }
  };

  return (
    <Box>
      {/* Not TextField: it also bundles Select, Menu and Modal, which nothing here uses. */}
      <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
        <OutlinedInput
          inputRef={inputRef}
          placeholder="Search by title, slug, tag…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          inputProps={{ 'aria-label': 'Search solutions', 'aria-describedby': 'search-help' }}
          startAdornment={
            <InputAdornment position="start">
              <SearchIcon sx={{ color: 'text.secondary' }} />
            </InputAdornment>
          }
        />
        <FormHelperText id="search-help">Use ↑/↓ to select, Enter to open. Click any chip to filter.</FormHelperText>
      </FormControl>

      <p ref={liveRef} aria-live="polite" className="visually-hidden" />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Showing <b>{filtered.length}</b> of <b>{items.length}</b> solutions.
      </Typography>

      {filtered.length === 0 ? (
        <Card sx={{ p: 2 }}>
          <Typography variant="h6">No matches for "{q}".</Typography>
          <Typography color="text.secondary">Try simpler keywords or clear the search box.</Typography>
        </Card>
      ) : (
        <Grid container spacing={2} sx={{ alignItems: 'stretch' }}>
          {visibleItems.map((it, idx) => (
            <Grid key={it.slug} size={{ xs: 12, sm: 6, md: 4 }} sx={{ display: 'flex' }}>
              <Card
                sx={{
                  flexGrow: 1,
                  display: 'flex',
                  position: 'relative',
                  flexDirection: 'column',
                  boxShadow: idx === selectedIndex ? '0 0 0 3px rgba(11,95,255,.35)' : undefined,
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <CardContent
                  sx={{
                    gap: 1,
                    width: '100%',
                    height: '100%',
                    display: 'grid',
                    minHeight: { md: 190 },
                    gridTemplateRows: { xs: 'auto auto auto auto', md: 'auto auto 1fr auto' },
                  }}
                >
                  <Typography variant="h6" component="h2">
                    {/* The ::after covers the card, so all of it is clickable without nesting the chips inside the link. */}
                    <Link
                      component={RouterLink}
                      to={`/s/${it.slug}`}
                      color="inherit"
                      underline="none"
                      sx={{
                        '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: '16px' },
                        '&:focus-visible': { outline: 'none' },
                        '&:focus-visible::after': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: '-3px' },
                      }}
                    >
                      {it.title}
                    </Link>
                  </Typography>

                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', '& .MuiChip-root': { zIndex: 1 } }}>
                    {it.meta?.difficulty && (
                      <Chip
                        color={chipColor(it.meta.difficulty)}
                        label={it.meta.difficulty}
                        onClick={() => onChipClick(it.meta!.difficulty)}
                      />
                    )}
                    {it.meta?.status && (
                      <Chip color={chipColor(it.meta.status)} label={it.meta.status} onClick={() => onChipClick(it.meta!.status)} />
                    )}
                    {(it.meta?.tags ?? []).slice(0, 6).map((t) => (
                      <Chip key={t} label={t} onClick={() => onChipClick(t)} />
                    ))}
                  </Stack>

                  <Typography color="text.secondary">{it.meta?.description ?? ''}</Typography>

                  <Typography variant="caption" color="text.secondary">
                    <b>Slug:</b> {it.slug}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {visibleCount < filtered.length && <div ref={sentinelRef} className="scroll-sentinel" />}

      {filtered.length > PAGE_SIZE && (
        <Fab
          color="primary"
          size="small"
          aria-label="Scroll to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          sx={{ position: 'fixed', bottom: 24, right: 24 }}
        >
          <KeyboardArrowUpIcon />
        </Fab>
      )}
    </Box>
  );
}
