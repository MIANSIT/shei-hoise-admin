"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Switch } from "antd";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useSheiNotification } from "@/lib/hooks/useSheiNotification";
import { getFaqs } from "@/lib/queries/faq/getFaqs";
import { createFaq, updateFaq } from "@/lib/queries/faq/saveFaq";
import { deleteFaq } from "@/lib/queries/faq/deleteFaq";
import { Faq, FaqInput, hasPlaceholder, DEFAULT_FAQ_PAGE } from "@/lib/types/faq.types";
import { answerToEditorHtml, answerToPlainText, isEmptyAnswer } from "@/lib/utils/faqHtml";
import { RichTextEditor } from "@/app/component/faq/RichTextEditor";

import {
  Empty, FilterBar, HeaderActions, PageBody, Pill, SearchBox, Skeleton, Tabs,
} from "@/app/component/ui/panel";

type FaqTab = "all" | "published" | "draft" | "review";

const matchesTab = (f: Faq, t: FaqTab) =>
  t === "all" || (t === "review" ? hasPlaceholder(f) : f.is_published === (t === "published"));

const inputCls =
  "w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition";
const labelCls = "block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1";

const emptyForm: FaqInput = {
  question_en: "",
  answer_en: "",
  question_bn: "",
  answer_bn: "",
  sort_order: 0,
  page: DEFAULT_FAQ_PAGE,
  is_published: true,
};

const NEW_PAGE = "__new__";

/** "facebook_seller" → "Facebook seller" */
function pageLabel(key: string) {
  const t = key.replace(/[_-]+/g, " ").trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Same style as the existing pages: lowercase letters, numbers and underscores. */
function normalizePageKey(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export default function FaqPage() {
  const { success, error: notifyError } = useSheiNotification();
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<FaqTab>("all");
  const [pageFilter, setPageFilter] = useState("all");
  const [newPageMode, setNewPageMode] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [form, setForm] = useState<FaqInput>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchFaqs = async () => {
    setLoading(true);
    const res = await getFaqs();
    if (res.success) setFaqs(res.data);
    else notifyError("Failed to load FAQs");
    setLoading(false);
  };

  useEffect(() => {
    fetchFaqs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    const next = faqs.length ? Math.max(...faqs.map((f) => f.sort_order)) + 10 : 10;
    setEditing(null);
    setNewPageMode(false);
    setForm({ ...emptyForm, sort_order: next, page: pageFilter === "all" ? DEFAULT_FAQ_PAGE : pageFilter });
    setModalOpen(true);
  };

  const openEdit = (faq: Faq) => {
    setEditing(faq);
    setNewPageMode(false);
    setForm({
      question_en: faq.question_en,
      answer_en: faq.answer_en,
      question_bn: faq.question_bn,
      answer_bn: faq.answer_bn,
      sort_order: faq.sort_order,
      page: faq.page || DEFAULT_FAQ_PAGE,
      is_published: faq.is_published,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  const handleSave = async () => {
    if (!form.question_en.trim()) {
      notifyError("English question is required");
      return;
    }
    if (newPageMode && !normalizePageKey(form.page ?? "")) {
      notifyError("Type the new page name, or pick an existing page");
      return;
    }
    if (isEmptyAnswer(form.answer_en)) {
      notifyError("Answer is required");
      return;
    }
    setSaving(true);
    const page = normalizePageKey(form.page ?? "") || DEFAULT_FAQ_PAGE;
    const payload: FaqInput = {
      ...form,
      // Only sent when it matters, so saving keeps working before the "page"
      // column exists in the database.
      ...(page !== DEFAULT_FAQ_PAGE || editing?.page !== undefined ? { page } : { page: undefined }),
      question_en: form.question_en.trim(),
      answer_en: form.answer_en.trim(),
      question_bn: form.question_bn.trim(),
      answer_bn: isEmptyAnswer(form.answer_bn) ? "" : form.answer_bn.trim(),
    };
    const res = editing ? await updateFaq(editing.id, payload) : await createFaq(payload);
    if (res.success) {
      success(editing ? "FAQ updated" : "FAQ created");
      closeModal();
      await fetchFaqs();
    } else {
      notifyError("Failed to save FAQ");
    }
    setSaving(false);
  };

  const handleTogglePublished = async (faq: Faq) => {
    const val = !faq.is_published;
    const res = await updateFaq(faq.id, { is_published: val });
    if (res.success) {
      setFaqs((prev) => prev.map((f) => (f.id === faq.id ? { ...f, is_published: val } : f)));
    } else {
      notifyError("Failed to update FAQ");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    const res = await deleteFaq(deleteConfirm);
    if (res.success) {
      success("FAQ deleted");
      setFaqs((prev) => prev.filter((f) => f.id !== deleteConfirm));
    } else {
      notifyError("Failed to delete FAQ");
    }
    setDeleting(false);
    setDeleteConfirm(null);
  };

  const pages = useMemo(() => {
    const set = new Set<string>([DEFAULT_FAQ_PAGE]);
    faqs.forEach((f) => set.add(f.page || DEFAULT_FAQ_PAGE));
    return Array.from(set).sort((x, y) =>
      x === DEFAULT_FAQ_PAGE ? -1 : y === DEFAULT_FAQ_PAGE ? 1 : x.localeCompare(y),
    );
  }, [faqs]);

  const pageOf = (f: Faq) => f.page || DEFAULT_FAQ_PAGE;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return faqs.filter(
      (f) =>
        (!q ||
          f.question_en.toLowerCase().includes(q) ||
          answerToPlainText(f.answer_en).toLowerCase().includes(q) ||
          f.question_bn.includes(search) ||
          answerToPlainText(f.answer_bn).includes(search)) &&
        matchesTab(f, tab),
    );
  }, [faqs, search, tab]);

  // Groups shown on screen: one card per page (or just the chosen page)
  const groups = pages
    .filter((p) => pageFilter === "all" || p === pageFilter)
    .map((p) => ({ page: p, items: filtered.filter((f) => pageOf(f) === p) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <HeaderActions>
        <button onClick={openCreate} className="sh-btn !px-4 !py-2.5">
          <Plus className="h-4 w-4" /> Add question
        </button>
      </HeaderActions>

      <PageBody>
        {/* Which page's questions to show */}
        <Tabs
          value={pageFilter}
          onChange={setPageFilter}
          items={[
            { key: "all", label: "All pages", count: faqs.length },
            ...pages.map((p) => ({ key: p, label: pageLabel(p), count: faqs.filter((f) => pageOf(f) === p).length })),
          ]}
        />

        <FilterBar>
          <SearchBox value={search} onChange={setSearch} placeholder="Search questions and answers" />
          <Tabs
            value={tab}
            onChange={setTab}
            items={([
              { key: "all", label: "All" },
              { key: "published", label: "Published" },
              { key: "draft", label: "Draft" },
              { key: "review", label: "Needs review" },
            ] as const).map((t) => ({ ...t, count: faqs.filter((f) => matchesTab(f, t.key)).length }))}
          />
        </FilterBar>

        {loading ? (
          <Skeleton rows={3} />
        ) : groups.length === 0 ? (
          <Empty>
            <b>{search || tab !== "all" || pageFilter !== "all" ? "No FAQs match your filter" : "No FAQs yet"}</b>
            {!search && tab === "all" && pageFilter === "all" && (
              <p className="m-0 mt-1 text-sm">Click “Add question” to create one</p>
            )}
          </Empty>
        ) : (
          groups.map(({ page, items }) => (
            <section key={page} className="sh-card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-5 py-3">
                <div className="flex items-center gap-2.5">
                  <h2 className="m-0 text-[15px] font-bold">{pageLabel(page)}</h2>
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                    {items.length} {items.length === 1 ? "question" : "questions"}
                  </span>
                </div>
                <code className="text-[11px] text-muted-foreground">{page}</code>
              </div>
              <ul className="m-0 list-none divide-y divide-border p-0">
                {items.map((faq, i) => (
                  <li key={faq.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/40">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-muted text-xs font-bold text-muted-foreground">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <b className="block truncate text-[14px]">{faq.question_en}</b>
                      <small className="block truncate text-muted-foreground">{answerToPlainText(faq.answer_en)}</small>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {!isEmptyAnswer(faq.answer_bn) && faq.question_bn ? (
                          <Pill color="green">English + বাংলা</Pill>
                        ) : (
                          <Pill color="amber">বাংলা missing</Pill>
                        )}
                        {hasPlaceholder(faq) && <Pill color="amber">Needs review</Pill>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="hidden text-xs text-muted-foreground sm:block">
                        {faq.is_published ? "Published" : "Draft"}
                      </span>
                      <Switch
                        aria-label={`Publish ${faq.question_en}`}
                        checked={faq.is_published}
                        onChange={() => handleTogglePublished(faq)}
                      />
                      <button onClick={() => openEdit(faq)} className="sh-btn sh-btn-ghost">
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button onClick={() => setDeleteConfirm(faq.id)} aria-label="Delete" title="Delete" className="sh-btn sh-btn-danger">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </PageBody>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onCancel={closeModal}
        onOk={handleSave}
        okText={saving ? "Saving…" : editing ? "Save changes" : "Create FAQ"}
        okButtonProps={{ loading: saving }}
        cancelText="Cancel"
        title={editing ? "Edit FAQ" : "New FAQ"}
        width={680}
        destroyOnHidden
      >
        <div className="flex flex-col gap-4 pt-2">
          <div>
            <label className={labelCls}>Question (English) *</label>
            <input
              className={inputCls}
              value={form.question_en}
              onChange={(e) => setForm({ ...form, question_en: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Answer (English) *</label>
            <RichTextEditor
              key={`en-${editing?.id ?? "new"}`}
              ariaLabel="Answer (English)"
              initialHtml={answerToEditorHtml(form.answer_en)}
              onChange={(html) => setForm((f) => ({ ...f, answer_en: html }))}
            />
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {wordCount(answerToPlainText(form.answer_en))} words
            </div>
          </div>
          <div>
            <label className={labelCls}>প্রশ্ন (বাংলা)</label>
            <input
              className={inputCls}
              value={form.question_bn}
              onChange={(e) => setForm({ ...form, question_bn: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>উত্তর (বাংলা)</label>
            <RichTextEditor
              key={`bn-${editing?.id ?? "new"}`}
              ariaLabel="উত্তর (বাংলা)"
              initialHtml={answerToEditorHtml(form.answer_bn)}
              onChange={(html) => setForm((f) => ({ ...f, answer_bn: html }))}
            />
          </div>
          <div>
            <label className={labelCls}>Page</label>
            <select
              className={inputCls}
              value={newPageMode ? NEW_PAGE : form.page || DEFAULT_FAQ_PAGE}
              onChange={(e) => {
                if (e.target.value === NEW_PAGE) {
                  setNewPageMode(true);
                  setForm({ ...form, page: "" });
                } else {
                  setNewPageMode(false);
                  setForm({ ...form, page: e.target.value });
                }
              }}
            >
              {pages.map((p) => (
                <option key={p} value={p}>{pageLabel(p)} ({p})</option>
              ))}
              <option value={NEW_PAGE}>＋ New page…</option>
            </select>
            {newPageMode && (
              <input
                autoFocus
                className={inputCls + " mt-2"}
                placeholder="New page name, e.g. pricing"
                value={form.page ?? ""}
                // loose while typing so "_" can be typed; trimmed when saving
                onChange={(e) => setForm({ ...form, page: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_") })}
              />
            )}
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Pick the page that shows this question. A new page name is saved in the list after you save.
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-6">
            <div className="w-32">
              <label className={labelCls}>Sort order</label>
              <input
                type="number"
                className={inputCls}
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 pb-2">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              />
              Published (visible to the public)
            </label>
          </div>
          {hasPlaceholder(form) && (
            <div className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 rounded-lg px-3 py-2">
              This text still contains a [[PLACEHOLDER …]] marker. Replace it with the confirmed
              fact before publishing.
            </div>
          )}
        </div>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={!!deleteConfirm}
        onCancel={() => setDeleteConfirm(null)}
        onOk={handleDelete}
        okText={deleting ? "Deleting…" : "Delete"}
        okButtonProps={{ danger: true, loading: deleting }}
        cancelText="Cancel"
        title="Delete FAQ"
        width={400}
      >
        <p className="text-slate-600 dark:text-slate-400 text-sm">
          Are you sure you want to delete this FAQ? This action cannot be undone.
        </p>
      </Modal>
    </>
  );
}
