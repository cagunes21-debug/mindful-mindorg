CREATE TABLE public.session3_script_import (
  item_id uuid PRIMARY KEY,
  english_script text NOT NULL,
  dutch_script text NOT NULL,
  has_personal_script boolean NOT NULL DEFAULT false
);
GRANT ALL ON public.session3_script_import TO service_role;
ALTER TABLE public.session3_script_import ENABLE ROW LEVEL SECURITY;