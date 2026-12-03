# Architecture rules

- Private presentation and training-file reads are authorized by storage policies against the caller's enrollment and released units, with an administrator exception; shared trainer uploads must not use uploader ownership as participant authorization.- Public form inserts (registrations, newsletter, intake, questionnaire) are constrained by RLS WITH CHECK to visitor-settable fields and a real enrollment; privileged values (paid/confirmed status, trainer-only fields) and leads are written only by administrators or service-role functions. Why: an open WITH CHECK lets visitors forge admin state.
- Course material rows are readable only through an enrollment in the matching course, with an administrator exception. Why: signing up alone must not unlock paid content.
