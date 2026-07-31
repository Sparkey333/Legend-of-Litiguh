import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function publicClient() {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  const url = process.env.SUPABASE_URL!;
  return createClient<Database>(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const getBookTree = createServerFn({ method: "GET" })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: book, error: be } = await supabase
      .from("books")
      .select("*")
      .eq("slug", data.slug)
      .maybeSingle();
    if (be) throw new Error(be.message);
    if (!book) return { book: null, cells: [] as Array<Database["public"]["Tables"]["cells"]["Row"]> };
    const { data: cells, error: ce } = await supabase
      .from("cells")
      .select("*")
      .eq("book_id", book.id)
      .order("tier", { ascending: true })
      .order("ord", { ascending: true });
    if (ce) throw new Error(ce.message);
    return { book, cells: cells ?? [] };
  });

export const getCell = createServerFn({ method: "GET" })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: cell, error } = await supabase
      .from("cells")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!cell) return { cell: null, children: [], parent: null };
    const { data: children } = await supabase
      .from("cells")
      .select("*")
      .eq("parent_id", cell.id)
      .order("ord", { ascending: true });
    let parent = null;
    if (cell.parent_id) {
      const { data: p } = await supabase.from("cells").select("*").eq("id", cell.parent_id).maybeSingle();
      parent = p;
    }
    return { cell, children: children ?? [], parent };
  });
