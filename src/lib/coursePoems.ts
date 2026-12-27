export interface PoetryItem { id: string; session_id: string; instructions_translations: Record<string, unknown> | null }
export interface CoursePoem { title: string; author: string; text: string; weeks: number[]; excerpt?: boolean }
interface Spec { title: string; author: string; start?: string; end?: string; cut?: string; excerpt?: boolean }
const specs: Spec[] = [
  { title: "Birdwings", author: "Jalāl ad-Dīn Mohammad Rūmī", start: "Your hand opens and closes and opens and closes.", end: "the two as beautifully balanced and coordinated as birds’ wings.", excerpt: true },
  { title: "Untitled", author: "Beth Strano", start: "There is no such thing as a “safe space”", end: "and we will work on it side by side." },
  { title: "Start Close In", author: "David Whyte", start: "Start close in, don't take the second step", end: "don't mistake that other for your own." },
  { title: "Just For Me", author: "Ana Villalobos" },
  { title: "My Balm", author: "Jane O’Shea", start: "I close my eyes and sigh", end: "my balm, here in the hammock of my heart." },
  { title: "This Constant Lover", author: "John Astin" },
  { title: "The River Cannot Go Back", author: "Kahlil Gibran", start: "It is said that before entering the sea a river trembles with fear.", end: "but of becoming the ocean." },
  { title: "Kindness", author: "Naomi Shihab Nye", cut: "A video of Naomi Nye", excerpt: true },
  { title: "Nothing Wants to Suffer", author: "Danusha Laméris, after Linda Hogan", start: "Nothing wants to suffer.", end: "scattered so far beyond reach." },
  { title: "Blessing the Boats (at St. Mary’s)", author: "Lucille Clifton", cut: "Beannacht (2011)" },
  { title: "Belonging", author: "John O’Donohue" },
  { title: "Beannacht (“Blessing”)", author: "John O’Donohue" },
  { title: "The Journey", author: "Mary Oliver" },
  { title: "The Way It Is", author: "William Stafford" },
  { title: "The Uses of Sorrow", author: "Mary Oliver", start: "Someone I loved once gave me a box full of darkness.", end: "It took me years to understand that this, too, was a gift." },
  { title: "Stop and Stand", author: "Rachel Holstead" },
  { title: "One Morning", author: "Rosemerry Wahtola Trommer" },
  { title: "The Guest House", author: "Rumi", cut: "- Sometimes we aren't ready" },
  { title: "Allow", author: "Danna Faulds" },
  { title: "With that Moon Language", author: "Daniel Ladinsky, inspired by Hafiz", start: "Admit something: Everyone you see", end: "what every other eye in this world is dying to hear?" },
  { title: "Wild Geese", author: "Mary Oliver", cut: "- Another option" },
  { title: "Prayer before the Prayer", author: "Desmond Tutu and Mpho Tutu van Furth" },
  { title: "Compassion", author: "Miller Williams", cut: "Taking bold poetic license" },
  { title: "Self-Compassion", author: "Adaptation after Miller Williams", start: "Have compassion for yourself, even if you don't want it.", end: "down there where the spirit meets the bone." },
  { title: "The Word", author: "Tony Hoagland" },
  { title: "Love after Love", author: "Derek Walcott", cut: "Nayyirah Waheed is" },
  { title: "as you are | you are the prayer", author: "Nayyirah Waheed" },
  { title: "On Silence", author: "Barbara Hurd", cut: "Or another poem", excerpt: true },
  { title: "Today", author: "Mary Oliver" },
  { title: "Aimless Love", author: "Billy Collins" },
];
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function collectCoursePoems(items: PoetryItem[], sessions: { id: string; week_number: number }[]): CoursePoem[] {
  const weeks = new Map(sessions.map(s => [s.id, s.week_number]));
  const poems = new Map<string, CoursePoem>();
  for (const item of items) {
    const script = item.instructions_translations?.en_original;
    const week = weeks.get(item.session_id);
    if (typeof script !== "string" || week === undefined) continue;
    for (const spec of specs) {
      let text = "";
      if (spec.start && spec.end) {
        const start = script.indexOf(spec.start);
        const end = script.indexOf(spec.end, start);
        if (start >= 0 && end >= start) text = script.slice(start, end + spec.end.length);
      } else {
        const heading = new RegExp(`^#{2,6} ${escape(spec.title)}\\s*$`, "m").exec(script);
        if (!heading) continue;
        text = script.slice(heading.index + heading[0].length).split(/\n#{1,6} /)[0];
        if (spec.cut && text.includes(spec.cut)) text = text.slice(0, text.indexOf(spec.cut));
        text = text.replace(new RegExp(`^\\s*by ${escape(spec.author)}\\s*`, "i"), "");
        if (spec.title === "Self-Compassion") text = text.replace(/^\s*\[after[^\]]+\]\s*/, "");
      }
      text = text.trim();
      if (!text) continue;
      const existing = poems.get(spec.title);
      if (existing) { if (!existing.weeks.includes(week)) existing.weeks.push(week); }
      else poems.set(spec.title, { title: spec.title, author: spec.author, text, weeks: [week], excerpt: spec.excerpt });
    }
  }
  const order = (week: number) => week === 9 ? 5.5 : week;
  return [...poems.values()].sort((a, b) => order(Math.min(...a.weeks)) - order(Math.min(...b.weeks)));
}