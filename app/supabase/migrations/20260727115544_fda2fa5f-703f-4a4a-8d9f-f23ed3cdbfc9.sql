
CREATE TYPE public.cell_tier AS ENUM ('series','book','act','arc','chapter','scene','shot');
CREATE TYPE public.cell_status AS ENUM ('seed','drafted','approved','generated','published');

CREATE TABLE public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  subtitle text,
  author text,
  synopsis text,
  cover_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.cells (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  tier public.cell_tier NOT NULL,
  parent_id uuid REFERENCES public.cells(id) ON DELETE CASCADE,
  ord int NOT NULL DEFAULT 0,
  title text NOT NULL,
  logline text,
  beats jsonb NOT NULL DEFAULT '[]'::jsonb,
  anchors jsonb NOT NULL DEFAULT '{}'::jsonb,
  status public.cell_status NOT NULL DEFAULT 'seed',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cells_parent_idx ON public.cells(parent_id, ord);
CREATE INDEX cells_book_tier_idx ON public.cells(book_id, tier);

CREATE TABLE public.characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text,
  archetype text,
  bio text,
  visual_bible jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cell_id uuid REFERENCES public.cells(id) ON DELETE CASCADE,
  kind text NOT NULL,
  storage_path text,
  external_url text,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL,
  handle text,
  status text NOT NULL DEFAULT 'planned',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cell_id uuid REFERENCES public.cells(id) ON DELETE SET NULL,
  channel_id uuid REFERENCES public.channels(id) ON DELETE CASCADE,
  format text NOT NULL,
  caption text,
  hashtags text[],
  scheduled_at timestamptz,
  published_at timestamptz,
  status text NOT NULL DEFAULT 'draft',
  external_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.books TO anon;
GRANT SELECT ON public.cells TO anon;
GRANT SELECT ON public.characters TO anon;
GRANT SELECT ON public.media_assets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.books TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cells TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.characters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_assets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.channels TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.books, public.cells, public.characters, public.media_assets, public.channels, public.posts TO service_role;

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cells ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read books" ON public.books FOR SELECT USING (true);
CREATE POLICY "auth manage books" ON public.books FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public read cells" ON public.cells FOR SELECT USING (true);
CREATE POLICY "auth manage cells" ON public.cells FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public read characters" ON public.characters FOR SELECT USING (true);
CREATE POLICY "auth manage characters" ON public.characters FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public read media" ON public.media_assets FOR SELECT USING (true);
CREATE POLICY "auth manage media" ON public.media_assets FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth read channels" ON public.channels FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth manage channels" ON public.channels FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth read posts" ON public.posts FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth manage posts" ON public.posts FOR ALL TO authenticated USING (true) WITH CHECK (true);

INSERT INTO public.books (slug, title, subtitle, author, synopsis) VALUES
('stone-of-matter','Stone of Matter','Book One of the Proelum Cycle','Charles Barkey','Five friends from Cephas Island are called to gather the Seven Stones before the dark energy that fractures the light can claim them.');

INSERT INTO public.cells (book_id, tier, parent_id, ord, title, logline, anchors) VALUES
((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'book', NULL, 0, 'Stone of Matter', 'On the world of Proelum, five friends from Cephas Island are called to gather the Seven Stones — one for each element of body and spirit — before the dark energy that fractures the light can claim them.', '{"palette":["deep indigo","stone gray","stardust white","ember gold","emerald depth"],"motifs":["pentagram","skeleton geometry","stone and light"],"camera":"cinematic anamorphic, mythic scale","tone":"mythopoeic YA fantasy"}'::jsonb);

INSERT INTO public.cells (book_id, tier, parent_id, ord, title, logline) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'act', (SELECT id FROM public.cells WHERE tier='book' AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 1, 'Act 1 — Spirit', 'Awakening — the seed is called out of stillness.');
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, logline) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'act', (SELECT id FROM public.cells WHERE tier='book' AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 2, 'Act 2 — Air', 'Ascent — the world widens; the mind reaches beyond itself.');
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, logline) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'act', (SELECT id FROM public.cells WHERE tier='book' AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 3, 'Act 3 — Water', 'Descent — the depths, doubts, and mirrored truths.');
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, logline) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'act', (SELECT id FROM public.cells WHERE tier='book' AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 4, 'Act 4 — Fire', 'Trial — everything asked of the hero at once.');
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, logline) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'act', (SELECT id FROM public.cells WHERE tier='book' AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 5, 'Act 5 — Earth', 'Return — what was gained is grounded in the world.');

INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 0, 'Prologue — The planet of Proelum was created kindred to Earth, to be passed through', '{"word_count": 124}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 1, 'CHAPTER I — PRELUDE - LIGHT CREATION', '{"word_count": 1675}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 2, 'CHAPTER II — prelude - SEVEN STONES', '{"word_count": 4168}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 3, 'CHAPTER III — BROTHERS', '{"word_count": 1980}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 4, 'CHAPTER IV — cLOUD MOUNTAIN', '{"word_count": 3690}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 5, 'CHAPTER V — CEPHAS ISLAND', '{"word_count": 4099}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 6, 'CHAPTER VI — INTERLUDE - THE MASTER LEVITIAN', '{"word_count": 1437}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 7, 'CHAPTER VII — HIGH FOREST', '{"word_count": 6848}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 8, 'CHAPTER VIII — WIND CAVES', '{"word_count": 8037}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 9, 'CHAPTER IX — SONG OF STARDUST', '{"word_count": 4447}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 10, 'CHAPTER X — LAKE OF LIGHT', '{"word_count": 8151}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 11, 'CHAPTER XI — DARK ENERGY', '{"word_count": 5958}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=1 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 12, 'CHAPTER XII — SLEEPWALKER', '{"word_count": 1978}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 0, 'CHAPTER XIII — INTERLUDE - LIGHT WATCHING', '{"word_count": 1712}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 1, 'CHAPTER XIV — THE LEVITICUM', '{"word_count": 8544}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 2, 'CHAPTER XV — WORLDS', '{"word_count": 6237}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 3, 'CHAPTER XVI — GARDENS', '{"word_count": 7553}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 4, 'CHAPTER XVII — CIRCLES OF LIFE', '{"word_count": 5586}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 5, 'CHAPTER XVIII — STARFISH', '{"word_count": 7587}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 6, 'CHAPTER XIX — EMERALD WHIRLPOOL', '{"word_count": 4250}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 7, 'CHAPTER XX — KEYCHAIN', '{"word_count": 3503}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=2 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 8, 'CHAPTER XXI — DARK DESIRES', '{"word_count": 3868}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=3 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 0, 'CHAPTER XXII — INTERLUDE - LIGHT SUSPICION', '{"word_count": 2066}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=3 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 1, 'CHAPTER XXIII — COLD BLOOD', '{"word_count": 8720}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=3 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 2, 'CHAPTER XXIV — EQUILIBRIA', '{"word_count": 5499}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=3 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 3, 'CHAPTER XXV — GLOWFISH', '{"word_count": 2377}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=3 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 4, 'CHAPTER XXVI — FAMILY NIGHT', '{"word_count": 7363}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=3 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 5, 'CHAPTER XXVII — THE GLASS STORM', '{"word_count": 9237}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=3 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 6, 'CHAPTER XXVIII — THE GATHERING', '{"word_count": 5482}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 0, 'CHAPTER XXIX — INTERLUDE - LIGHT FORESEEN', '{"word_count": 3632}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 1, 'CHAPTER XXX — DARK PORTALS', '{"word_count": 4669}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 2, 'CHAPTER XXXI — THE TRIALS BEGIN', '{"word_count": 4301}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 3, 'CHAPTER XXXII — THE FIRST KEY', '{"word_count": 8862}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 4, 'CHAPTER XXXIII — THE SECOND KEY', '{"word_count": 2815}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 5, 'CHAPTER XXXIV — TEMPLE CENTER', '{"word_count": 8087}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 6, 'CHAPTER XXXV — KOKUA ALONE', '{"word_count": 5676}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 7, 'CHAPTER XXXVI — CHOICES', '{"word_count": 7820}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=4 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 8, 'CHAPTER XXXVII — A NEW PATH', '{"word_count": 5752}'::jsonb);
INSERT INTO public.cells (book_id, tier, parent_id, ord, title, anchors) VALUES ((SELECT id FROM public.books WHERE slug='stone-of-matter'), 'chapter', (SELECT id FROM public.cells WHERE tier='act' AND ord=5 AND book_id=(SELECT id FROM public.books WHERE slug='stone-of-matter')), 0, 'Epilogue — The five friends from Cephas Island shared a dream that night. They', '{"word_count": 1147}'::jsonb);
