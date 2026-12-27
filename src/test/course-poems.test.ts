import { describe, expect, it } from "vitest";
import { collectCoursePoems } from "@/lib/coursePoems";
const sessions = [{ id: "s", week_number: 3 }];
const item = (text: string) => ({ id: "i", session_id: "s", instructions_translations: { en_original: text } });
describe("course poetry collection", () => {
  it("shows only poem text, excluding surrounding trainer guidance", () => {
    const poems = collectCoursePoems([item("Instructions first\n### Kindness\nby Naomi Shihab Nye\n\nSupplied poem.\n\nA video of Naomi Nye reading her poem.\n### Inquiry\nAsk questions.")], sessions);
    expect(poems[0].text).toBe("Supplied poem.");
    expect(poems[0].excerpt).toBe(true);
  });
  it("deduplicates poems shared by course variants", () => {
    expect(collectCoursePoems([item("### Compassion\nby Miller Williams\nHave compassion.\nTaking bold poetic license next."), item("### Compassion\nby Miller Williams\nHave compassion.\nTaking bold poetic license next.")], sessions)).toHaveLength(1);
  });
  it("does not invent missing poems or include prose readings", () => {
    expect(collectCoursePoems([item("### The Velveteen Rabbit (excerpt)\nA prose reading.")], sessions)).toEqual([]);
  });
  it("does not confuse the Self-Compassion teaching heading with the poem", () => {
    const poems = collectCoursePoems([item("### Self-Compassion\nExplain the exercise.\n### Self-Compassion\nHave compassion for yourself, even if you don't want it.\nSupplied lines\ndown there where the spirit meets the bone.")], sessions);
    expect(poems[0].text).not.toContain("Explain the exercise");
    expect(poems[0].text).toContain("Supplied lines");
  });
});