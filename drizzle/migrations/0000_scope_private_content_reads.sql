ALTER POLICY "Authenticated users can view presentations"
ON storage.objects TO authenticated
USING (
  bucket_id = 'presentations'
  AND (
    public.has_role((SELECT auth.uid()), 'admin')
    OR EXISTS (
      SELECT 1
      FROM public.course_weeks w
      JOIN public.enrollments e ON e.course_type = w.course_type
      WHERE e.user_id = (SELECT auth.uid())
        AND e.status IN ('active', 'completed', 'paused')
        AND (cardinality(e.visible_sections) = 0 OR 'presentations' = ANY(e.visible_sections))
        AND (
          (e.course_type = 'msc_8week'
            AND w.week_number BETWEEN 1 AND LEAST(8, FLOOR((CURRENT_DATE - e.start_date)::numeric / 7)::integer + 1))
          OR (e.course_type <> 'msc_8week' AND w.week_number = ANY(e.unlocked_weeks))
        )
        AND (
          storage.objects.name = split_part(
            regexp_replace(w.presentation_url, '^.*\/storage\/v1\/object\/(public|sign)\/presentations\/', ''), '?', 1)
          OR (w.presentation_url IS NOT NULL
            AND starts_with(storage.objects.name, 'week-' || w.id::text || '/'))
        )
    )
  )
);

ALTER POLICY "Authenticated users can read training content files"
ON storage.objects TO authenticated
USING (
  bucket_id = 'training-content'
  AND (
    public.has_role((SELECT auth.uid()), 'admin')
    OR EXISTS (
      SELECT 1
      FROM public.training_content_items i
      JOIN public.enrollments e ON i.training_type = CASE e.course_type
        WHEN 'msc_8week' THEN 'msc_8_week'
        WHEN 'individueel_6' THEN 'individual_6_sessions'
        WHEN 'losse_sessie' THEN 'individual_6_sessions'
        ELSE NULL
      END
      WHERE e.user_id = (SELECT auth.uid())
        AND e.status IN ('active', 'completed', 'paused')
        AND i.is_visible
        AND (i.release_date IS NULL OR i.release_date <= now())
        AND (
          (e.course_type = 'msc_8week'
            AND i.unit_number BETWEEN 1 AND LEAST(8, FLOOR((CURRENT_DATE - e.start_date)::numeric / 7)::integer + 1))
          OR (e.course_type <> 'msc_8week' AND i.unit_number = ANY(e.unlocked_weeks))
        )
        AND storage.objects.name = split_part(
          regexp_replace(i.file_url, '^.*\/storage\/v1\/object\/(public|sign)\/training-content\/', ''), '?', 1)
    )
  )
);