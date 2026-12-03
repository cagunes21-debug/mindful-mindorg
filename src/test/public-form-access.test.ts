import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

// Every insert here must be refused, so these checks never leave rows behind.
const missingEnrollment = "00000000-0000-0000-0000-000000000000";

describe("public form access rules", () => {
  const client = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  it("does not let a visitor create a registration that is already paid", async () => {
    const { error } = await client.from("registrations").insert({
      name: "Test", email: "test@example.com", training_name: "Test",
      status: "confirmed", payment_status: "paid",
    });
    expect(error).not.toBeNull();
  });

  it("does not let a visitor write trainer notes on a registration", async () => {
    const { error } = await client.from("registrations").insert({
      name: "Test", email: "test@example.com", training_name: "Test",
      status: "pending", admin_notes: "forged",
    });
    expect(error).not.toBeNull();
  });

  it("does not let a visitor write a lead directly", async () => {
    const { error } = await client.from("leads").insert({
      first_name: "Test", email: "test@example.com",
    });
    expect(error).not.toBeNull();
  });

  it("does not let a visitor add a newsletter row that is not an active subscription", async () => {
    const { error } = await client.from("newsletter_subscribers").insert({
      email: "test@example.com", status: "unsubscribed",
    });
    expect(error).not.toBeNull();
  });

  it("does not let a visitor subscribe without a valid email address", async () => {
    const { error } = await client.from("newsletter_subscribers").insert({ email: "not-an-email" });
    expect(error).not.toBeNull();
  });

  it("does not accept an intake for an enrollment that does not exist", async () => {
    const { error } = await client.from("intake_submissions").insert({
      enrollment_id: missingEnrollment, reason: "x", main_theme: "x", goal: "x",
    });
    expect(error).not.toBeNull();
  });

  it("does not accept a questionnaire for an enrollment that does not exist", async () => {
    const { error } = await client.from("scs_submissions").insert({
      enrollment_id: missingEnrollment, answers: { "1": 3 }, measurement_type: "pre",
    });
    expect(error).not.toBeNull();
  });

  it("does not show assignments to a visitor", async () => {
    const { data } = await client.from("assignments").select("id").limit(1);
    expect(data ?? []).toHaveLength(0);
  });
});
