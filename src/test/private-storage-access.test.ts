import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

// These real files are also checked with an administrator session before release.
const files = [
  { bucket: "presentations", path: "how-to-approach-msc/slide-01.jpg" },
  { bucket: "training-content", path: "workbooks/sessie1_werkboek.pdf" },
];

describe("private course storage", () => {
  const client = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  for (const file of files) {
    it(`does not let a visitor sign a real ${file.bucket} file`, async () => {
      const { data, error } = await client.storage
        .from(file.bucket)
        .createSignedUrl(file.path, 60);
      expect(data?.signedUrl).toBeUndefined();
      expect(error).not.toBeNull();
    });
  }
});