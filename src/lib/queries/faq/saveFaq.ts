"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireSuperAdmin } from "@/lib/auth/requireSuperAdmin";
import { FaqInput } from "@/lib/types/faq.types";
import { sanitizeFaqAnswer } from "@/lib/utils/sanitizeFaqHtml";
import { isEmptyAnswer } from "@/lib/utils/faqHtml";

/** Cleans the rich text answers on the server and checks the English one is not empty. */
function cleanAnswers<T extends Partial<FaqInput>>(input: T): T {
  const out = { ...input };
  if (out.answer_en !== undefined) {
    out.answer_en = sanitizeFaqAnswer(out.answer_en);
    if (isEmptyAnswer(out.answer_en)) throw new Error("Answer is required");
  }
  if (out.answer_bn !== undefined) out.answer_bn = sanitizeFaqAnswer(out.answer_bn);
  return out;
}

export async function createFaq(input: FaqInput) {
  try {
    await requireSuperAdmin();
    const { data, error } = await supabaseAdmin
      .from("faqs")
      .insert(cleanAnswers(input))
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (err) {
    console.error("createFaq failed:", err);
    return { success: false, error: err };
  }
}

export async function updateFaq(id: string, input: Partial<FaqInput>) {
  try {
    await requireSuperAdmin();
    const { data, error } = await supabaseAdmin
      .from("faqs")
      .update(cleanAnswers(input))
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (err) {
    console.error("updateFaq failed:", err);
    return { success: false, error: err };
  }
}
