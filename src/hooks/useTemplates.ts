import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export interface TemplateVar {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "date";
  required?: boolean;
}

export interface Template {
  id: string;
  firm_id: string | null;
  template_name: string;
  template_name_bn: string;
  template_category: string;
  description_bn: string | null;
  template_content: string;
  variables: TemplateVar[];
  language: "bengali" | "english" | "both";
  usage_count: number;
  is_active: boolean;
  created_at?: string;
}

export function useTemplates(args: { search?: string; category?: string } = {}) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["doc-templates", user?.firm_id, args],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase
        .from("document_templates")
        .select("*")
        .eq("is_active", true)
        .or(`firm_id.is.null,firm_id.eq.${user!.firm_id ?? "00000000-0000-0000-0000-000000000000"}`)
        .order("usage_count", { ascending: false });
      if (args.search) q = q.or(`template_name.ilike.%${args.search}%,template_name_bn.ilike.%${args.search}%`);
      if (args.category && args.category !== "all") q = q.eq("template_category", args.category);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Template[];
    },
  });
}

export function useTemplate(id: string | undefined) {
  return useQuery({
    queryKey: ["doc-template", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("document_templates")
        .select("*")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data as Template;
    },
  });
}

export function useCreateTemplate() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (t: Omit<Template, "id" | "usage_count" | "is_active" | "firm_id" | "created_at">) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { data, error } = await supabase
        .from("document_templates")
        .insert({
          firm_id: user.firm_id,
          template_name: t.template_name,
          template_name_bn: t.template_name_bn,
          template_category: t.template_category,
          description_bn: t.description_bn,
          template_content: t.template_content,
          variables: t.variables,
          language: t.language,
          created_by: user.id,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["doc-templates"] }),
  });
}

export function useIncrementTemplateUsage() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await supabase.from("document_templates").select("usage_count").eq("id", id).single();
      await supabase.from("document_templates").update({ usage_count: (data?.usage_count ?? 0) + 1 }).eq("id", id);
    },
  });
}

export function fillTemplate(content: string, values: Record<string, string>): string {
  return content.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k] ?? `{{${k}}}`);
}

export function extractTemplateVars(content: string): string[] {
  const set = new Set<string>();
  const re = /\{\{(\w+)\}\}/g;
  let m;
  while ((m = re.exec(content)) !== null) set.add(m[1]);
  return [...set];
}

export const TEMPLATE_CATEGORIES = [
  "petition", "vakalatnama", "notice", "affidavit", "agreement",
  "power_of_attorney", "bail_application", "plaint", "written_statement", "appeal", "other",
] as const;