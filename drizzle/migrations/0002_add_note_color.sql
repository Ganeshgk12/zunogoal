ALTER TABLE public.notes
ADD COLUMN color text NOT NULL DEFAULT 'lavender';

ALTER TABLE public.notes
ADD CONSTRAINT notes_color_allowed
CHECK (color IN ('lavender', 'rose', 'peach', 'amber', 'sky', 'blue', 'slate', 'graphite'));