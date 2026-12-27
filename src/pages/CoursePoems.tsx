import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Feather, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { collectCoursePoems, type PoetryItem } from "@/lib/coursePoems";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function CoursePoems() {
  const [params, setParams] = useSearchParams();
  const search = params.get("q") || "";
  const week = params.get("week") || "all";
  const setFilter = (key: string, value: string) => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (value && value !== "all") next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });
  const { data: poems = [], isPending, isError, refetch } = useQuery({
    queryKey: ["course-poems"],
    queryFn: async () => {
      const sessionResult = await supabase.from("msc_sessions").select("id,week_number").order("week_number");
      if (sessionResult.error) throw sessionResult.error;
      const items: PoetryItem[] = [];
      let lastId: string | undefined;
      for (;;) {
        let request = supabase.from("msc_items").select("id,session_id,instructions_translations").order("id").limit(100);
        if (lastId) request = request.gt("id", lastId);
        const result = await request;
        if (result.error) throw result.error;
        if (!result.data?.length) break;
        items.push(...result.data as PoetryItem[]);
        lastId = result.data[result.data.length - 1].id;
      }
      return collectCoursePoems(items, sessionResult.data || []);
    },
  });
  const visible = poems.filter(poem => (week === "all" || poem.weeks.includes(Number(week))) &&
    `${poem.title} ${poem.author} ${poem.text}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="min-h-screen bg-warm-50">
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-14">
      <Button variant="ghost" asChild className="mb-8"><Link to="/admin-cms"><ArrowLeft className="mr-2 h-4 w-4" />Content Library</Link></Button>
      <div className="mb-8"><Feather className="mb-4 h-8 w-8 text-primary" /><h1 className="font-serif text-4xl text-foreground">Course Poems</h1>
        <p className="mt-3 text-muted-foreground">Only the poems from your course · English originals · Weeks 1–8 &amp; Retreat</p>
        <p className="mt-2 text-sm text-muted-foreground">Supplied excerpts stay excerpts. Exercise instructions and prose readings are not included.</p></div>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search poems" placeholder="Search title, author or poem…" value={search} onChange={e => setFilter("q", e.target.value)} className="bg-background pl-9" /></div>
        <Select value={week} onValueChange={value => setFilter("week", value)}><SelectTrigger aria-label="Filter by week" className="bg-background sm:w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All weeks</SelectItem>{[1,2,3,4,5,9,6,7,8].map(n => <SelectItem key={n} value={String(n)}>{n === 9 ? "Retreat" : `Week ${n}`}</SelectItem>)}</SelectContent></Select></div>
      {isPending ? <p role="status">Loading poems…</p> : isError ? <div role="alert"><p>Could not load the course poems.</p><Button onClick={() => refetch()} className="mt-3">Try again</Button></div> : <>
        <p className="mb-5 text-sm text-muted-foreground">{visible.length} poems</p>
        {!visible.length && <p>No poems match your search.</p>}
        <div className="space-y-6">{visible.map(poem => <article key={poem.title} className="rounded-2xl border border-primary/10 bg-background/90 p-6 shadow-sm sm:p-9">
          <div className="mb-4 flex flex-wrap gap-2">{poem.weeks.map(n => <Badge key={n} variant="secondary">{n === 9 ? "Retreat" : `Week ${n}`}</Badge>)}{poem.excerpt && <Badge variant="outline">Supplied excerpt</Badge>}</div>
          <h2 className="font-serif text-2xl">{poem.title}</h2><p className="mt-2 text-sm text-muted-foreground">{poem.author}</p>
          <div className="mt-6 whitespace-pre-wrap break-words font-serif text-lg leading-[1.9]">{poem.text}</div>
        </article>)}</div>
      </>}
    </main>
  </div>;
}