import { Children, useState, useEffect, useMemo, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Plus, Pencil, Trash2, Search, Clock, Filter,
  ChevronRight, Library, Layers, Users, User, FileText, ChevronDown, Presentation, Download, Lock, BookOpen
} from "lucide-react";
import { exportScriptPdf } from "@/components/admin/exportScriptPdf";
import SlideViewer from "@/components/admin/SlideViewer";
import TrainerOverview from "@/components/admin/TrainerOverview";
import { cn } from "@/lib/utils";
import EnrollmentContentManager from "@/components/admin/EnrollmentContentManager";

const MSC_ITEM_TYPES: Record<string, string> = {
  topic: "Onderwerp", exercise: "Oefening", meditation: "Meditatie",
  informal_practice: "Informele praktijk", reflection: "Reflectie",
  homework: "Huiswerk", break: "Pauze", closing: "Afsluiting",
};

const MSC_TYPE_COLORS: Record<string, string> = {
  topic: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  exercise: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  meditation: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  informal_practice: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  reflection: "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300",
  homework: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  break: "bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-300",
  closing: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
};

const AVAILABLE_FOR_OPTIONS = [
  { value: "both", label: "Beide", color: "bg-primary/10 text-primary" },
  { value: "group", label: "Groep", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300" },
  { value: "individual", label: "Individueel", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
];

interface MscSession { id: string; week_number: number; title: string; description: string | null; default_duration_minutes: number; }
interface MscItem { id: string; session_id: string; title: string; type: string; duration_minutes: number; is_optional: boolean; is_system: boolean; sort_order: number; instructions_markdown: string | null; notes_for_therapist: string | null; tags: string[] | null; available_for: string; instructions_translations: Record<string, string> | null; }

const SCRIPT_LANGUAGES = [
  { code: "en_original", label: "🇬🇧 English (original)", flag: "🇬🇧" },
  { code: "nl_original", label: "🇳🇱 Dutch (original)", flag: "🇳🇱" },
  { code: "en", label: "🇬🇧 EN", flag: "🇬🇧" },
  { code: "nl_literal", label: "🇳🇱 Letterlijke vertaling", flag: "🇳🇱" },
  { code: "nl", label: "🇳🇱 NL", flag: "🇳🇱" },
  { code: "cagla", label: "🌿 ÇAĞLA", flag: "🌿" },
  { code: "es", label: "🇪🇸 ES", flag: "🇪🇸" },
  { code: "tr", label: "🇹🇷 TR", flag: "🇹🇷" },
];

function getScriptLanguages(weekNumber: number) {
  return SCRIPT_LANGUAGES.filter(lang => weekNumber === 3
    ? ["en_original", "nl_original", "en", "nl_literal", "nl", "cagla"].includes(lang.code)
    : lang.code !== "nl_literal" && (!["en_original", "nl_original"].includes(lang.code) || [1, 2, 4, 5, 6, 7, 8, 9].includes(weekNumber)));
}

function sessionLabel(weekNumber: number) {
  return weekNumber === 0 ? "Introductiesessie" : weekNumber === 9 ? "Retreat" : `Week ${weekNumber}`;
}

function getScriptLanguageLabel(lang: { code: string; label: string }, weekNumber: number) {
  if (weekNumber === 2 && lang.code === "nl") return "🌿 Çağla script";
  if (weekNumber !== 3) return lang.label;
  if (lang.code === "en") return "🇬🇧 English · Original";
  if (lang.code === "nl_literal") return "🇳🇱 Letterlijke vertaling · Van English";
  if (lang.code === "nl") return "🇳🇱 Docentscript · Nederlands";
  if (lang.code === "cagla") return "🌿 Çağla · Eigen script";
  return lang.label;
}

function getScriptTabLabel(lang: { code: string; label: string }, weekNumber: number) {
  if (weekNumber !== 3) return lang.label;
  if (lang.code === "en") return "🇬🇧 English";
  if (lang.code === "nl_literal") return "🇳🇱 Letterlijke vertaling";
  if (lang.code === "nl") return "🇳🇱 Docentscript";
  if (lang.code === "cagla") return "🌿 Çağla";
  return lang.label;
}

function highlightCoreKeywords(children: ReactNode) {
  return Children.map(children, child => typeof child === "string"
    ? child.split(/(mindfulness|gedeelde menselijkheid|vriendelijkheid(?: voor jezelf)?)/gi).map((part, index) =>
        /^(mindfulness|gedeelde menselijkheid|vriendelijkheid(?: voor jezelf)?)$/i.test(part)
          ? <span key={index} className="text-terracotta-800 bg-terracotta-50 rounded px-1 font-bold not-italic">{part}</span>
          : part)
    : child);
}

export default function AdminCMS() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [sessions, setSessions] = useState<MscSession[]>([]);
  const [items, setItems] = useState<MscItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openSessions, setOpenSessions] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MscItem | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterAvailable, setFilterAvailable] = useState("all");
  const [activeTab, setActiveTab] = useState("all");
  const [form, setForm] = useState({ title: "", type: "exercise", duration_minutes: 5, instructions_markdown: "", notes_for_therapist: "", is_optional: false, is_system: true, available_for: "both", instructions_translations: {} as Record<string, string> });
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const toggleItemExpand = (id: string) => setExpandedItems(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const [scriptLang, setScriptLang] = useState<Record<string, string>>({});
  const [editLang, setEditLang] = useState("nl");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { if (session) loadData(); else setLoading(false); });
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [sessRes, itemsRes] = await Promise.all([
      supabase.from("msc_sessions").select("*").order("week_number", { ascending: true }),
      supabase.from("msc_items").select("*").order("sort_order", { ascending: true }),
    ]);
    const s = ((sessRes.data as MscSession[]) || []).sort((a, b) =>
      (a.week_number === 9 ? 5.5 : a.week_number) - (b.week_number === 9 ? 5.5 : b.week_number));
    const it = (itemsRes.data as MscItem[]) || [];
    setSessions(s);
    setItems(it);
    if (s.length > 0) setOpenSessions(new Set(s.map(x => x.id)));
    setLoading(false);
  };

  const toggleSession = (id: string) => setOpenSessions(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const getSessionItems = (sid: string) => items.filter(i => i.session_id === sid).sort((a, b) => a.sort_order - b.sort_order);

  const openCreate = (sessionId: string) => { setEditingItem(null); setSelectedSessionId(sessionId); setForm({ title: "", type: "exercise", duration_minutes: 5, instructions_markdown: "", notes_for_therapist: "", is_optional: false, is_system: true, available_for: "both", instructions_translations: {} }); setEditLang("nl"); setDialogOpen(true); };
  const openEdit = (item: MscItem) => { setEditingItem(item); setSelectedSessionId(item.session_id); setForm({ title: item.title, type: item.type, duration_minutes: item.duration_minutes, instructions_markdown: item.instructions_markdown || "", notes_for_therapist: item.notes_for_therapist || "", is_optional: item.is_optional, is_system: item.is_system, available_for: item.available_for || "both", instructions_translations: (item.instructions_translations as Record<string, string>) || {} }); setEditLang("nl"); setDialogOpen(true); };

  const saveItem = async () => {
    if (!form.title.trim() || !selectedSessionId) return;
    if (editingItem) {
      const { error } = await supabase.from("msc_items").update({ title: form.title, type: form.type, duration_minutes: form.duration_minutes, instructions_markdown: form.instructions_markdown || null, notes_for_therapist: form.notes_for_therapist || null, is_optional: form.is_optional, is_system: form.is_system, available_for: form.available_for, instructions_translations: form.instructions_translations }).eq("id", editingItem.id);
      if (error) { toast({ title: "Fout", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Item bijgewerkt" });
    } else {
      const si = getSessionItems(selectedSessionId);
      const maxSort = si.length > 0 ? Math.max(...si.map(i => i.sort_order)) + 1 : 0;
      const { error } = await supabase.from("msc_items").insert({ session_id: selectedSessionId, title: form.title, type: form.type, duration_minutes: form.duration_minutes, instructions_markdown: form.instructions_markdown || null, notes_for_therapist: form.notes_for_therapist || null, is_optional: form.is_optional, is_system: form.is_system, available_for: form.available_for, sort_order: maxSort, instructions_translations: form.instructions_translations });
      if (error) { toast({ title: "Fout", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Item toegevoegd" });
    }
    setDialogOpen(false);
    await loadData();
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase.from("msc_items").delete().eq("id", id);
    if (error) { toast({ title: "Fout", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Item verwijderd" }); await loadData();
  };

  const toggleIndividual = async (item: MscItem) => {
    const isIndiv = item.available_for === "individual" || item.available_for === "both";
    const next = isIndiv ? "group" : (item.available_for === "group" ? "both" : "individual");
    const { error } = await supabase.from("msc_items").update({ available_for: next }).eq("id", item.id);
    if (!error) setItems(prev => prev.map(i => i.id === item.id ? { ...i, available_for: next } : i));
  };

  // Filtering
  const filteredItems = items.filter(i => filterType === "all" || i.type === filterType).filter(i => filterAvailable === "all" || i.available_for === filterAvailable || i.available_for === "both").filter(i => i.title.toLowerCase().includes(search.toLowerCase()));
  const filteredBySession = (sid: string) => filteredItems.filter(i => i.session_id === sid).sort((a, b) => a.sort_order - b.sort_order);
  const individualFiltered = items.filter(i => i.available_for === "individual" || i.available_for === "both").filter(i => filterType === "all" || i.type === filterType).filter(i => i.title.toLowerCase().includes(search.toLowerCase()));
  const individualBySession = (sid: string) => individualFiltered.filter(i => i.session_id === sid).sort((a, b) => a.sort_order - b.sort_order);

  // Stats
  const individualCount = items.filter(i => i.available_for === "individual" || i.available_for === "both").length;
  const groupCount = items.filter(i => i.available_for === "group" || i.available_for === "both").length;

  const availableForBadge = (value: string) => {
    const opt = AVAILABLE_FOR_OPTIONS.find(o => o.value === value);
    if (!opt) return null;
    return <Badge variant="secondary" className={cn("text-[10px]", opt.color)}>{opt.label}</Badge>;
  };

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-warm-50">
      <SEO title="Content Library | Admin" description="Centrale contentbibliotheek" />
      <Navigation />
      <main className="pt-24 pb-16">
        <div className="container max-w-6xl mx-auto px-4">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}><ArrowLeft className="h-5 w-5" /></Button>
            <div className="flex-1">
              <h1 className="text-2xl font-light text-foreground">Content Library</h1>
              <p className="text-muted-foreground text-sm mt-1">Voeg content één keer toe, gebruik het voor groep én individueel</p>
            </div>
            <Button variant="outline" size="sm" asChild><Link to="/admin/poems"><BookOpen className="mr-2 h-4 w-4" />Poems</Link></Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin/msc-builder")} className="gap-2">
              <Layers className="h-4 w-4" /> Session Planner
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase tracking-wider">Totaal</p><p className="text-2xl font-semibold text-foreground mt-1">{items.length}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase tracking-wider">Sessies</p><p className="text-2xl font-semibold text-foreground mt-1">{sessions.length}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1"><Users className="h-3 w-3" /> Groep</p><p className="text-2xl font-semibold text-foreground mt-1">{groupCount}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1"><User className="h-3 w-3" /> Individueel</p><p className="text-2xl font-semibold text-foreground mt-1">{individualCount}</p></CardContent></Card>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
            <TabsList className="grid w-full max-w-2xl grid-cols-4">
              <TabsTrigger value="all" className="gap-2 text-sm"><Users className="h-4 w-4" /> Groepstraject <Badge variant="secondary" className="text-[10px] ml-1">{groupCount}</Badge></TabsTrigger>
              <TabsTrigger value="individual" className="gap-2 text-sm"><User className="h-4 w-4" /> Individueel <Badge variant="secondary" className="text-[10px] ml-1">{individualCount}</Badge></TabsTrigger>
              <TabsTrigger value="workbook" className="gap-2 text-sm"><BookOpen className="h-4 w-4" /> Werkboek</TabsTrigger>
              <TabsTrigger value="access" className="gap-2 text-sm"><Lock className="h-4 w-4" /> Toegang</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Zoek op titel..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[160px]"><Filter className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle types</SelectItem>
                {Object.entries(MSC_ITEM_TYPES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
            {activeTab === "all" && (
              <Select value={filterAvailable} onValueChange={setFilterAvailable}>
                <SelectTrigger className="w-[160px]"><Users className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle programma's</SelectItem>
                  {AVAILABLE_FOR_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* ═══ ALL CONTENT TAB ═══ */}
          {activeTab === "all" && (
            <div className="space-y-2">
              {sessions.map(session => {
                const sItems = filteredBySession(session.id);
                const allItems = getSessionItems(session.id);
                const isOpen = openSessions.has(session.id);
                const dur = allItems.reduce((s, i) => s + i.duration_minutes, 0);
                return (
                  <Collapsible key={session.id} open={isOpen} onOpenChange={() => toggleSession(session.id)}>
                    <CollapsibleTrigger className="w-full">
                      <Card className={cn("transition-all hover:bg-muted/50", isOpen && "ring-1 ring-primary/20 bg-primary/5")}>
                        <CardContent className="p-3 flex items-center gap-3">
                          <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform shrink-0", isOpen && "rotate-90")} />
                          <span className="text-sm font-medium">{sessionLabel(session.week_number)}</span>
                          <span className="text-xs text-muted-foreground truncate flex-1 text-left">{session.title}</span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0"><Clock className="h-3 w-3" /> {dur} min</span>
                          <Badge variant="secondary" className="text-xs">{allItems.length}</Badge>
                        </CardContent>
                      </Card>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="ml-4 mt-1 space-y-1 mb-2">
                        {sItems.map(item => {
                          const isIndiv = item.available_for === "individual" || item.available_for === "both";
                          return (
                            <div key={item.id} className="transition-all">
                              <Card className={cn("transition-all", expandedItems.has(item.id) && "ring-1 ring-primary/20")}>
                                <CardContent className="p-3">
                                  <div className="flex items-center gap-3">
                                    <Checkbox checked={isIndiv} onCheckedChange={() => toggleIndividual(item)} className="shrink-0" title="Beschikbaar voor individueel" />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className={cn("text-sm", item.is_optional && "text-muted-foreground")}>{item.title}</span>
                                        <Badge variant="secondary" className={cn("text-[10px]", MSC_TYPE_COLORS[item.type])}>{MSC_ITEM_TYPES[item.type] || item.type}</Badge>
                                        {availableForBadge(item.available_for)}
                                        {item.is_optional && <Badge variant="outline" className="text-[10px]">Optioneel</Badge>}
                                      </div>
                                    </div>
                                    <span className="text-xs text-muted-foreground flex items-center gap-0.5 shrink-0"><Clock className="h-3 w-3" /> {item.duration_minutes}m</span>
                                    {(() => {
                                      const trans = (item.instructions_translations as Record<string, any>) || {};
                                       const rawSlides = trans._slides;
                                       const slidesArray: { folder: string; count: number; title?: string }[] = Array.isArray(rawSlides) ? rawSlides : rawSlides ? [rawSlides] : [];
                                       const scriptLanguages = getScriptLanguages(session.week_number);
                                       const langFlags = scriptLanguages.filter(l => l.code === "nl" ? !!item.instructions_markdown : !!trans[l.code]).map(l => l.flag);
                                       const hasScript = scriptLanguages.some(l => l.code === "nl" ? !!item.instructions_markdown : !!trans[l.code]);
                                       const hasSlides = slidesArray.length > 0;
                                      if (!hasScript && !hasSlides) return null;
                                      return (
                                        <>
                                          {hasScript && (
                                            <Button
                                              variant={expandedItems.has(item.id) ? "secondary" : "ghost"}
                                              size="sm"
                                              className="h-7 px-2 gap-1.5 text-xs"
                                              aria-label={`Script: ${item.title}`}
                                              aria-expanded={expandedItems.has(item.id)}
                                              onClick={e => { e.stopPropagation(); toggleItemExpand(item.id); }}
                                            >
                                              <FileText className="h-3.5 w-3.5" />
                                              <span className="hidden sm:inline">Script</span>
                                              {langFlags.length > 1 && <span className="text-[10px] opacity-70">{langFlags.join("")}</span>}
                                              <ChevronDown className={cn("h-3 w-3 transition-transform", expandedItems.has(item.id) && "rotate-180")} />
                                            </Button>
                                          )}
                                          {hasSlides && (
                                            <Button
                                              variant={expandedItems.has(`slides-${item.id}`) ? "secondary" : "ghost"}
                                              size="sm"
                                              className="h-7 px-2 gap-1.5 text-xs"
                                              onClick={e => { e.stopPropagation(); toggleItemExpand(`slides-${item.id}`); }}
                                            >
                                              <Presentation className="h-3.5 w-3.5" />
                                              <span className="hidden sm:inline">Presentatie</span>
                                              <ChevronDown className={cn("h-3 w-3 transition-transform", expandedItems.has(`slides-${item.id}`) && "rotate-180")} />
                                            </Button>
                                          )}
                                        </>
                                      );
                                    })()}
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); openEdit(item); }}><Pencil className="h-3.5 w-3.5" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); deleteItem(item.id); }}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                                  </div>
                                </CardContent>
                              </Card>
                              {expandedItems.has(item.id) && (() => {
                                const rawTranslations = (item.instructions_translations as Record<string, any>) || {};
                                const translations = Object.fromEntries(Object.entries(rawTranslations).filter(([k]) => !k.startsWith("_"))) as Record<string, string>;
                                const availableLangs = getScriptLanguages(session.week_number).filter(l => l.code === "nl" ? !!item.instructions_markdown : !!translations[l.code]);
                                const activeLang = scriptLang[item.id] || (session.week_number === 3 && translations.en ? "en" : item.instructions_markdown ? "nl" : availableLangs[0]?.code || "nl");
                                const hasTranslations = Object.keys(translations).length > 0;
                                const scriptContent = activeLang === "nl" ? item.instructions_markdown : (translations[activeLang] || "");
                                if (!availableLangs.length) return null;
                                return (
                                <div className="sm:ml-6 sm:mr-2 -mt-1 relative">
                                  <div className="absolute left-0 top-0 bottom-4 w-px bg-primary/20" />
                                  <div className="sm:ml-5 rounded-b-xl border border-t-0 border-border bg-background p-4 sm:p-5 shadow-sm">
                                    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                                      <h4 className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-2">
                                        <FileText className="h-3.5 w-3.5" /> {session.week_number === 2 && activeLang === "nl" ? "Çağla script" : "Script / Instructies"}
                                      </h4>
                                      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                                        {hasTranslations && session.week_number === 3 ? (
                                          <Tabs value={activeLang} onValueChange={v => setScriptLang(prev => ({ ...prev, [item.id]: v }))} className="w-full sm:w-auto">
                                            <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-3" aria-label={`Scriptversies: ${item.title}`}>
                                              {availableLangs.map(lang => (
                                                <TabsTrigger key={lang.code} value={lang.code} className="px-2 text-sm">
                                                  {getScriptTabLabel(lang, session.week_number)}
                                                </TabsTrigger>
                                              ))}
                                            </TabsList>
                                          </Tabs>
                                        ) : hasTranslations ? (
                                          <Select value={activeLang} onValueChange={v => setScriptLang(prev => ({ ...prev, [item.id]: v }))}>
                                            <SelectTrigger className="h-7 w-[240px] max-w-full text-xs" aria-label={`Scriptversie: ${item.title}`}>
                                              <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                              {availableLangs.map(lang => (
                                                <SelectItem key={lang.code} value={lang.code}>{getScriptLanguageLabel(lang, session.week_number)}</SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                        ) : null}
                                        <Button variant="ghost" size="sm" className="h-7 px-2 gap-1 text-xs text-muted-foreground" onClick={() => exportScriptPdf(item.title, scriptContent, activeLang, activeLang === "en_original" ? "English (original)" : activeLang === "nl_original" ? "Dutch (original)" : undefined)} title="Download als PDF">
                                          <Download className="h-3.5 w-3.5" /> PDF
                                        </Button>
                                        <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] text-muted-foreground" onClick={() => toggleItemExpand(item.id)}>
                                          Sluiten ✕
                                        </Button>
                                      </div>
                                    </div>
                                    <TrainerOverview
                                      value={rawTranslations._trainer_overview}
                                      title={item.title}
                                      typeLabel={MSC_ITEM_TYPES[item.type] || item.type}
                                      durationMinutes={item.duration_minutes}
                                    />
                                    {session.week_number === 0 && (
                                      <div className="max-w-[68ch] mx-auto mb-6 flex flex-wrap gap-2 text-sm" aria-label="Kleurlegenda voor het script">
                                        <span className="rounded-lg border border-sage-300 bg-sage-50 px-3 py-2 text-sage-900"><strong>Groen · Zeg:</strong> spreek deze tekst uit</span>
                                        <span className="rounded-lg border border-terracotta-300 bg-terracotta-50 px-3 py-2 text-terracotta-900"><strong>Terracotta · Niet voorlezen:</strong> aanwijzing of pauze</span>
                                      </div>
                                    )}
                                    {scriptContent ? (
                                      <div className={cn(`prose max-w-[68ch] mx-auto text-[17px] leading-[1.9] text-foreground break-words
                                        [&_h1]:text-2xl [&_h1]:text-foreground
                                        [&_h2]:text-[22px] [&_h2]:leading-snug [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:mt-8 [&_h2:first-child]:mt-0 [&_h2]:mb-5 [&_h2]:pb-3 [&_h2]:border-b [&_h2]:border-primary/20
                                        [&_h3]:text-[19px] [&_h3]:leading-snug [&_h3]:font-semibold [&_h3]:text-primary [&_h3]:mt-8 [&_h3]:mb-4
                                        [&_p]:text-[17px] [&_p]:leading-[1.9] [&_p]:text-foreground [&_p]:mb-5
                                        [&_em]:text-primary [&_em]:not-italic [&_em]:bg-primary/8 [&_em]:rounded-md [&_em]:text-[17px] [&_em]:leading-[1.9] [&_em]:inline
                                        [&_strong]:text-foreground [&_strong]:font-semibold
                                        [&_ul]:space-y-3 [&_ul]:my-5 [&_ul]:pl-5 [&_ol]:space-y-3 [&_ol]:my-5 [&_ol]:pl-5
                                        [&_li]:text-[17px] [&_li]:leading-[1.9] [&_li]:text-foreground [&_li]:pl-2 [&_li]:marker:text-primary
                                        [&_blockquote]:text-foreground [&_blockquote]:border-primary/30
                                        [&_hr]:my-8 [&_hr]:border-primary/10`, session.week_number === 3 &&
                                        "max-w-[60ch] !text-[18px] sm:!text-[19px] !leading-[1.95] py-2 sm:py-4 " +
                                        "[&_p]:!text-[18px] sm:[&_p]:!text-[19px] [&_p]:!leading-[1.95] [&_p]:!mb-7 " +
                                        "[&_li]:!text-[18px] sm:[&_li]:!text-[19px] [&_li]:!leading-[1.95] " +
                                        "[&_em]:!text-[18px] sm:[&_em]:!text-[19px] [&_em]:!leading-[1.95] " +
                                        "[&_h1]:!text-[28px] [&_h1]:!leading-snug [&_h1]:!mb-8 " +
                                        "[&_h2]:!text-[24px] [&_h2]:!mt-12 [&_h2:first-child]:!mt-0 [&_h2]:!mb-6 " +
                                        "[&_h3]:!text-[21px] [&_h3]:!mt-10 [&_h3]:!mb-5 " +
                                        "[&_h4]:text-[19px] [&_h4]:text-foreground [&_h4]:mt-8 [&_h4]:mb-4 " +
                                        "[&_ul]:!my-7 [&_ol]:!my-7 [&_hr]:!my-12 [&_blockquote_p:last-child]:!mb-0")}>
                                        <ReactMarkdown components={session.week_number === 0 ? {
                                          h2: ({ children }) => <h2>{highlightCoreKeywords(children)}</h2>,
                                          blockquote: ({ children }) => (
                                            <blockquote className="!border-l-4 !border-sage-500 rounded-r-xl bg-sage-50 px-5 py-4 !not-italic [&_p]:!text-sage-900 [&_strong]:!text-sage-900 [&_li]:!text-sage-900 [&_p:last-child]:!mb-0">
                                              {children}
                                            </blockquote>
                                          ),
                                          p: ({ node, children }) => {
                                            const source = scriptContent.slice(node?.position?.start.offset ?? 0, node?.position?.end.offset ?? 0);
                                            const isTrainerCue = /^\*\*\[|^\*\*Niet voorlezen:/.test(source);
                                            return <p className={isTrainerCue ? "rounded-lg border-l-4 border-terracotta-500 bg-terracotta-50 px-4 py-3 !text-terracotta-900 [&_strong]:!text-terracotta-900" : undefined}>{isTrainerCue ? children : highlightCoreKeywords(children)}</p>;
                                          },
                                        } : session.week_number === 3 ? {
                                          blockquote: ({ children }) => (
                                            <blockquote className="!border-l-4 !border-primary/50 rounded-r-xl bg-primary/5 px-4 py-5 sm:px-6 !not-italic before:!content-none after:!content-none [&_p]:before:!content-none [&_p]:after:!content-none">
                                              {children}
                                            </blockquote>
                                          ),
                                        } : undefined}>{scriptContent}</ReactMarkdown>
                                      </div>
                                    ) : (
                                      <p className="text-sm text-muted-foreground italic">Nog geen vertaling beschikbaar voor deze taal.</p>
                                    )}
                                    {item.notes_for_therapist && (
                                      <div className="mt-4 pt-4 border-t border-dashed border-border">
                                        <h4 className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-2 flex items-center gap-2">
                                          💡 Notities therapeut
                                        </h4>
                                        <div className="max-w-[68ch] text-base leading-[1.8] text-foreground whitespace-pre-line">{item.notes_for_therapist}</div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                );
                              })()}
                               {expandedItems.has(`slides-${item.id}`) && (() => {
                                 const rawTrans = (item.instructions_translations as Record<string, any>) || {};
                                 const rawSlides = rawTrans._slides;
                                 const slidesArray: { folder: string; count: number; title?: string }[] = Array.isArray(rawSlides) ? rawSlides : rawSlides ? [rawSlides] : [];
                                 if (slidesArray.length === 0) return null;
                                 return (
                                   <div className="ml-6 mr-2 -mt-1 relative">
                                     <div className="absolute left-0 top-0 bottom-4 w-px bg-primary/20" />
                                     <div className="ml-5 rounded-b-xl border border-t-0 border-border bg-background p-5 shadow-sm">
                                       <div className="flex items-center justify-between mb-4">
                                         <h4 className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-2">
                                           <Presentation className="h-3.5 w-3.5" /> Presentaties ({slidesArray.length})
                                         </h4>
                                         <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] text-muted-foreground" onClick={() => toggleItemExpand(`slides-${item.id}`)}>
                                           Sluiten ✕
                                         </Button>
                                       </div>
                                       <div className="space-y-6">
                                         {slidesArray.map((sd, idx) => (
                                           <div key={idx}>
                                             {slidesArray.length > 1 && (
                                               <p className="text-xs font-medium text-muted-foreground mb-2">{sd.title || `Presentatie ${idx + 1}`}</p>
                                             )}
                                             <SlideViewer folder={sd.folder} count={sd.count} title={sd.title} />
                                           </div>
                                         ))}
                                       </div>
                                     </div>
                                   </div>
                                 );
                               })()}
                            </div>
                          );
                        })}
                        <Button variant="ghost" size="sm" className="w-full text-muted-foreground hover:text-foreground gap-2 mt-1" onClick={() => openCreate(session.id)}>
                          <Plus className="h-3.5 w-3.5" /> Item toevoegen aan {sessionLabel(session.week_number)}
                        </Button>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
              {sessions.length === 0 && <Card><CardContent className="py-12 text-center text-muted-foreground">Nog geen sessies gevonden.</CardContent></Card>}
            </div>
          )}

          {/* ═══ INDIVIDUAL SESSIONS TAB ═══ */}
          {activeTab === "individual" && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground mb-4 px-1">
                Items die beschikbaar zijn voor individuele sessies. Gebruik het vinkje in "Alle Content" om items toe te voegen of te verwijderen.
              </p>
              {sessions.map(session => {
                const sItems = individualBySession(session.id);
                if (sItems.length === 0) return null;
                const key = `ind-${session.id}`;
                const isOpen = openSessions.has(key);
                const dur = sItems.reduce((s, i) => s + i.duration_minutes, 0);
                return (
                  <Collapsible key={key} open={isOpen !== false} onOpenChange={() => toggleSession(key)}>
                    <CollapsibleTrigger className="w-full">
                      <Card className={cn("transition-all hover:bg-muted/50 border-blue-200/50 dark:border-blue-800/30", isOpen && "ring-1 ring-blue-300/30 bg-blue-50/50 dark:bg-blue-950/20")}>
                        <CardContent className="p-3 flex items-center gap-3">
                          <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform shrink-0", isOpen && "rotate-90")} />
                          <User className="h-4 w-4 text-blue-600 shrink-0" />
                          <span className="text-sm font-medium">{sessionLabel(session.week_number)}</span>
                          <span className="text-xs text-muted-foreground truncate flex-1 text-left">{session.title}</span>
                          <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0"><Clock className="h-3 w-3" /> {dur} min</span>
                          <Badge className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">{sItems.length}</Badge>
                        </CardContent>
                      </Card>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="ml-4 mt-1 space-y-1 mb-2">
                        {sItems.map(item => (
                          <Card key={item.id} className="transition-all">
                            <CardContent className="p-3 flex items-center gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm">{item.title}</span>
                                  <Badge variant="secondary" className={cn("text-[10px]", MSC_TYPE_COLORS[item.type])}>{MSC_ITEM_TYPES[item.type] || item.type}</Badge>
                                  {item.is_optional && <Badge variant="outline" className="text-[10px]">Optioneel</Badge>}
                                </div>
                              </div>
                              <span className="text-xs text-muted-foreground flex items-center gap-0.5 shrink-0"><Clock className="h-3 w-3" /> {item.duration_minutes}</span>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={e => { e.stopPropagation(); openEdit(item); }}><Pencil className="h-3.5 w-3.5" /></Button>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
              {individualCount === 0 && <Card><CardContent className="py-12 text-center text-muted-foreground">Nog geen items geselecteerd. Ga naar "Alle Content" en vink items aan.</CardContent></Card>}
            </div>
          )}

          {/* ═══ WORKBOOK TAB ═══ */}
          {activeTab === "workbook" && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground mb-4 px-1">
                Werkboeken per sessie. Deze worden aan deelnemers beschikbaar gesteld via hun dashboard.
              </p>
              {sessions.map(session => {
                const wn = session.week_number;
                const slideCount = wn === 1 ? 8 : 6;
                const hasWorkbook = wn >= 1 && wn <= 8;
                return (
                  <Card key={session.id} className={cn("transition-all", hasWorkbook && "ring-1 ring-primary/20")}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <BookOpen className={cn("h-5 w-5 shrink-0", hasWorkbook ? "text-primary" : "text-muted-foreground/40")} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{sessionLabel(wn)}</span>
                            <span className="text-xs text-muted-foreground">{session.title}</span>
                          </div>
                          {hasWorkbook ? (
                            <p className="text-xs text-primary mt-0.5">sessie{wn}_werkboek.pdf · {slideCount} pagina's</p>
                          ) : (
                            <p className="text-xs text-muted-foreground mt-0.5">Nog geen werkboek</p>
                          )}
                        </div>
                        {hasWorkbook && (
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 gap-1.5 text-xs"
                              onClick={() => toggleItemExpand(`workbook-${session.id}`)}
                            >
                              <Presentation className="h-3.5 w-3.5" />
                              Preview
                              <ChevronDown className={cn("h-3 w-3 transition-transform", expandedItems.has(`workbook-${session.id}`) && "rotate-180")} />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 gap-1.5 text-xs"
                              onClick={() => {
                                const url = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/training-content/workbooks/sessie${wn}_werkboek.docx`;
                                window.open(url, "_blank");
                              }}
                            >
                              <Download className="h-3.5 w-3.5" /> DOCX
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 gap-1.5 text-xs"
                              onClick={() => {
                                const url = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/training-content/workbooks/sessie${wn}_werkboek.pdf`;
                                window.open(url, "_blank");
                              }}
                            >
                              <Download className="h-3.5 w-3.5" /> PDF
                            </Button>
                          </div>
                        )}
                      </div>
                      {expandedItems.has(`workbook-${session.id}`) && hasWorkbook && (
                        <div className="mt-4">
                          <SlideViewer folder={`workbook-sessie${wn}`} count={slideCount} title={`Werkboek Sessie ${wn}`} />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* ═══ ACCESS TAB ═══ */}
          {activeTab === "access" && <EnrollmentContentManager />}
        </div>
      </main>
      <Footer />

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingItem ? "Item bewerken" : "Nieuw item"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Titel *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Bijv. Affectionate Breathing" /></div>
            <div className="grid grid-cols-3 gap-4">
              <div><Label>Type</Label><Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(MSC_ITEM_TYPES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Duur (min)</Label><Input type="number" min={1} value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: parseInt(e.target.value) || 1 }))} /></div>
              <div><Label>Beschikbaar voor</Label><Select value={form.available_for} onValueChange={v => setForm(f => ({ ...f, available_for: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{AVAILABLE_FOR_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <div>
              <Label>Instructies (markdown)</Label>
              <div className="flex items-center gap-3 mt-1 mb-2">
                <Select value={editLang} onValueChange={setEditLang}>
                  <SelectTrigger className="w-[240px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {getScriptLanguages(sessions.find(s => s.id === selectedSessionId)?.week_number ?? -1).map(lang => (
                      <SelectItem key={lang.code} value={lang.code}>{getScriptLanguageLabel(lang, sessions.find(s => s.id === selectedSessionId)?.week_number ?? -1)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-[10px] text-muted-foreground">
                  {editLang === "nl" ? (sessions.find(s => s.id === selectedSessionId)?.week_number === 2 ? "Çağla script" : sessions.find(s => s.id === selectedSessionId)?.week_number === 3 ? "Docentscript (NL)" : "Basistaal (NL)") : "Vertaling / versie"}
                </span>
              </div>
              <Textarea
                rows={6}
                value={editLang === "nl" ? form.instructions_markdown : (form.instructions_translations[editLang] || "")}
                onChange={e => {
                  if (editLang === "nl") {
                    setForm(f => ({ ...f, instructions_markdown: e.target.value }));
                  } else {
                    setForm(f => ({ ...f, instructions_translations: { ...f.instructions_translations, [editLang]: e.target.value } }));
                  }
                }}
                placeholder={editLang === "nl" ? (sessions.find(s => s.id === selectedSessionId)?.week_number === 2 ? "Çağla script..." : "Nederlandse instructies (basistaal)...") : `Vertaling of versie ${SCRIPT_LANGUAGES.find(l => l.code === editLang)?.label || editLang}...`}
              />
            </div>
            <div><Label>Notities voor therapeut</Label><Textarea rows={2} value={form.notes_for_therapist} onChange={e => setForm(f => ({ ...f, notes_for_therapist: e.target.value }))} placeholder="Interne notities..." /></div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2"><Switch checked={form.is_optional} onCheckedChange={c => setForm(f => ({ ...f, is_optional: c }))} id="optional" /><Label htmlFor="optional">Optioneel</Label></div>
              <div className="flex items-center gap-2"><Switch checked={form.is_system} onCheckedChange={c => setForm(f => ({ ...f, is_system: c }))} id="system" /><Label htmlFor="system">Standaard curriculum</Label></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuleren</Button>
              <Button onClick={saveItem} disabled={!form.title.trim()}>{editingItem ? "Opslaan" : "Toevoegen"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
