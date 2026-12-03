-- Assignments: readable only by participants enrolled in the matching course (admins keep access through their own policy).
ALTER POLICY "Authenticated users can view assignments"
ON public.assignments TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.course_weeks w
    JOIN public.enrollments e ON e.course_type = w.course_type
    WHERE w.id = assignments.week_id
      AND e.user_id = (SELECT auth.uid())
      AND e.status <> 'cancelled'
  )
);

-- Intake: public link may only submit for a real enrollment and may not set trainer-only fields.
ALTER POLICY "Anyone can submit intake via public link"
ON public.intake_submissions
WITH CHECK (
  public.enrollment_exists(enrollment_id)
  AND suitability_assessment IS NULL
  AND contraindications IS NULL
  AND intake_date IS NULL
  AND intake_duration_minutes IS NULL
  AND char_length(coalesce(reason, '')) <= 5000
  AND char_length(coalesce(main_theme, '')) <= 5000
  AND char_length(coalesce(goal, '')) <= 5000
  AND char_length(coalesce(expectations, '')) <= 5000
  AND char_length(coalesce(mindfulness_experience, '')) <= 5000
  AND char_length(coalesce(health_situation, '')) <= 5000
  AND char_length(coalesce(availability, '')) <= 5000
  AND char_length(coalesce(emergency_contact, '')) <= 5000
  AND char_length(coalesce(additional_notes, '')) <= 5000
  AND char_length(coalesce(duration_of_issue, '')) <= 5000
  AND char_length(coalesce(daily_impact, '')) <= 5000
  AND char_length(coalesce(previous_therapy, '')) <= 5000
);

-- SCS: public link may only submit a pre/post measurement for a real enrollment with plausible scores.
ALTER POLICY "Anyone can submit SCS via public link"
ON public.scs_submissions
WITH CHECK (
  public.enrollment_exists(enrollment_id)
  AND measurement_type IN ('pre', 'post')
  AND jsonb_typeof(answers) = 'object'
  AND char_length(answers::text) <= 5000
  AND (overall_score IS NULL OR overall_score BETWEEN 1 AND 5)
  AND (self_kindness IS NULL OR self_kindness BETWEEN 1 AND 5)
  AND (self_judgment IS NULL OR self_judgment BETWEEN 1 AND 5)
  AND (common_humanity IS NULL OR common_humanity BETWEEN 1 AND 5)
  AND (isolation IS NULL OR isolation BETWEEN 1 AND 5)
  AND (mindfulness IS NULL OR mindfulness BETWEEN 1 AND 5)
  AND (over_identification IS NULL OR over_identification BETWEEN 1 AND 5)
);

-- Leads: the contact form writes through the backend function and admins through their own policy.
DROP POLICY "Anyone can insert leads" ON public.leads;

-- Registrations: visitors may only create a fresh, unpaid, pending registration.
ALTER POLICY "Anyone can create registrations"
ON public.registrations
WITH CHECK (
  status = 'pending'
  AND coalesce(payment_status, 'pending') = 'pending'
  AND payment_link IS NULL
  AND stripe_session_id IS NULL
  AND paid_at IS NULL
  AND admin_notes IS NULL
  AND coalesce(cardinality(tags), 0) = 0
  AND char_length(btrim(name)) BETWEEN 1 AND 200
  AND char_length(email) <= 255
  AND email ~ '^[^@\s]+@[^@\s]+$'
  AND char_length(btrim(training_name)) BETWEEN 1 AND 300
  AND char_length(coalesce(phone, '')) <= 50
  AND char_length(coalesce(training_date, '')) <= 200
  AND char_length(coalesce(training_time, '')) <= 200
  AND char_length(coalesce(price, '')) <= 200
  AND char_length(coalesce(remarks, '')) <= 5000
);

CREATE POLICY "Admins can create registrations"
ON public.registrations
FOR INSERT TO authenticated
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));

-- Newsletter: visitors may only add an active subscription with a valid address.
ALTER POLICY "Anyone can subscribe to newsletter"
ON public.newsletter_subscribers
WITH CHECK (
  status = 'active'
  AND unsubscribed_at IS NULL
  AND char_length(email) <= 255
  AND email ~ '^[^@\s]+@[^@\s]+$'
);