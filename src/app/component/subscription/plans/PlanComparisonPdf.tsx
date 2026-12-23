"use client";

import { BrandLogoPdfTile } from "@/app/component/common/BrandLogo";
import { useRef, useState } from "react";
import { Loader2, LayoutGrid } from "lucide-react";
import { useSheiNotification } from "@/lib/hooks/useSheiNotification";
import { SubscriptionPlan } from "@/lib/types/subscription.types";
import { PAYMENT_DETAILS } from "@/lib/constants/paymentDetails";
import { featureLabel, limitLabel } from "@/lib/constants/planFeaturePresets";
import {
  getComparablePlans,
  getComparisonFeatureKeys,
  getComparisonLimitKeys,
  yearlySavingsPct,
  halfYearlySavingsPct,
  effectiveHalfYearlyPrice,
} from "@/lib/utils/planComparison";
import { isCustomPriced } from "@/lib/utils/customPricing";

// Capture width in css px, the matching A4 page height, and the white margin
// left above/below content on continuation pages.
const PAGE_W = 794;
const PAGE_H = Math.floor((PAGE_W * 842) / 595.28);
const MARGIN = 28;

function formatMoney(amount: number, currency: string) {
  const symbol = currency === "BDT" ? "৳" : `${currency} `;
  return `${symbol}${amount.toLocaleString()}`;
}

/**
 * Builds the comparison table PDF straight from whatever public/active plans
 * exist right now — add a plan, toggle a feature, change a price in the
 * plan editor, and the next download reflects it. Nothing here is hardcoded
 * to specific plan names or feature keys.
 */
export function PlanComparisonPdfButton({ plans }: { plans: SubscriptionPlan[] }) {
  const { success, error: notifyError } = useSheiNotification();
  const [generating, setGenerating] = useState(false);
  const pdfRef = useRef<HTMLDivElement>(null);
  const pd = PAYMENT_DETAILS;

  const comparable = getComparablePlans(plans);
  const featureKeys = getComparisonFeatureKeys(comparable);
  const limitKeys = getComparisonLimitKeys(comparable);
  const defaultTrialPlan = plans.find((p) => p.is_default_trial_plan);
  const trialDays = defaultTrialPlan?.trial_days || Math.max(0, ...comparable.map((p) => p.trial_days));
  const colWidth = comparable.length > 0 ? `${72 / comparable.length}%` : "auto";
  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  const downloadPDF = async () => {
    if (!pdfRef.current || comparable.length === 0) return;
    setGenerating(true);
    const el = pdfRef.current;
    try {
      const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
        import("jspdf"),
        import("html2canvas"),
      ]);

      el.style.cssText =
        "display:block;position:fixed;top:0;left:0;width:794px;z-index:10000;background:#fff;";
      await new Promise((r) => setTimeout(r, 200));

      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        height: el.scrollHeight,
        windowHeight: el.scrollHeight,
      });

      // Measure while the element is still on screen (css px, relative to it).
      const totalH = el.scrollHeight;
      const root = el.getBoundingClientRect();
      const box = (n: Element) => {
        const r = n.getBoundingClientRect();
        return { top: r.top - root.top, bottom: r.bottom - root.top };
      };
      const thead = el.querySelector("thead");
      const head = thead ? box(thead) : null;
      // Break units: header, banner, each table row, footer. A section title
      // row ("Capacity", "Features", the custom-term note) is glued to the
      // row after it so it is never stranded at the bottom of a page.
      const bodyEl = el.children[1] as HTMLElement;
      const units: { top: number; bottom: number }[] = [box(el.children[0])];
      for (const child of Array.from(bodyEl.children)) {
        if (child.tagName !== "TABLE") {
          units.push(box(child));
          continue;
        }
        const rows = Array.from(child.querySelectorAll("tr"));
        let glue: { top: number } | null = null;
        for (const row of rows) {
          const b = box(row);
          const isTitle = !!row.querySelector("td[colspan]");
          if (isTitle) {
            glue = glue ?? { top: b.top };
            continue;
          }
          units.push({ top: glue ? glue.top : b.top, bottom: b.bottom });
          glue = null;
        }
      }

      el.style.cssText = "display:none;";

      const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      const pdfW = pdf.internal.pageSize.getWidth();
      const toPdf = pdfW / PAGE_W; // css px -> pdf pt
      const pxScale = canvas.width / PAGE_W; // css px -> canvas px

      // Draw the css-pixel band [from, to] of the capture at css-pixel y on the page.
      const addBand = (from: number, to: number, y: number, width = PAGE_W, x = 0) => {
        const top = Math.round(from * pxScale);
        const h = Math.max(1, Math.min(canvas.height - top, Math.round((to - from) * pxScale)));
        const slice = document.createElement("canvas");
        slice.width = canvas.width;
        slice.height = h;
        slice.getContext("2d")!.drawImage(canvas, 0, top, canvas.width, h, 0, 0, canvas.width, h);
        const ratio = width / PAGE_W;
        pdf.addImage(slice.toDataURL("image/jpeg", 0.95), "JPEG", x, y * toPdf, pdfW * ratio, (h / pxScale) * toPdf * ratio);
      };

      if (totalH <= PAGE_H) {
        addBand(0, totalH, 0);
      } else if (totalH <= PAGE_H * 1.15) {
        // Barely too tall: shrink to keep it a true one-pager.
        const k = PAGE_H / totalH;
        addBand(0, totalH, 0, PAGE_W * k, (pdfW - pdfW * k) / 2);
      } else {
        const headH = head ? head.bottom - head.top : 0;
        const capFor = (page: number) => (page === 0 ? PAGE_H : PAGE_H - 2 * MARGIN - headH);
        const ranges: [number, number][] = [];
        let start = 0;
        for (const u of units) {
          if (u.bottom - start > capFor(ranges.length) && u.top > start + 1) {
            ranges.push([start, u.top]);
            start = u.top;
          }
        }
        ranges.push([start, totalH]);

        let page = 0;
        for (const [from, to] of ranges) {
          const cap = capFor(page);
          for (let a = from; a < to; a += cap) {
            if (page > 0) {
              pdf.addPage();
              // Repeat the plan names so every page can be read on its own.
              if (head) addBand(head.top, head.bottom, MARGIN);
            }
            addBand(a, Math.min(to, a + cap), page === 0 ? 0 : MARGIN + headH);
            page++;
          }
        }
      }

      pdf.save("shei-hoise-plan-comparison.pdf");
      success("Comparison PDF downloaded!");
    } catch (err) {
      console.error("Comparison PDF error:", err);
      el.style.cssText = "display:none;";
      notifyError("Failed to generate PDF. Please try again.");
    }
    setGenerating(false);
  };

  return (
    <>
      <button
        onClick={downloadPDF}
        disabled={generating || comparable.length === 0}
        title={
          comparable.length === 0
            ? "Mark at least one plan Active + Public to compare it"
            : "Download a PDF comparing every active, public plan"
        }
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 hover:border-violet-300 dark:hover:border-violet-500/40 disabled:opacity-50 text-slate-700 dark:text-slate-200 hover:text-violet-700 dark:hover:text-violet-400 text-sm font-semibold transition"
      >
        {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LayoutGrid className="w-4 h-4" />}
        Compare Plans PDF
      </button>

      {/* Hidden document captured by html2canvas — rebuilt from live plan data every click */}
      <div
        ref={pdfRef}
        style={{
          display: "none",
          width: 794,
          backgroundColor: "#fff",
          fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ background: "linear-gradient(135deg, #0E2438 0%, #13304A 55%, #1E4A74 100%)", padding: "38px 44px 46px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <BrandLogoPdfTile height={64} />
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, color: "#B0B7C0", textTransform: "uppercase", letterSpacing: 2.5 }}>
                  Pricing &amp; Plans
                </div>
                <div style={{ fontSize: 25, fontWeight: 800, color: "#fff", letterSpacing: -0.3, marginTop: 6 }}>
                  {pd.company.name}
                </div>
                <div style={{ fontSize: 12.5, color: "#E8EEF4", marginTop: 4 }}>Choose the plan that fits your store</div>
              </div>
            </div>
            <div style={{ fontSize: 10, color: "#B0B7C0", whiteSpace: "nowrap" }}>{today}</div>
          </div>
        </div>

        <div style={{ padding: "0 44px 36px" }}>
          {/* Trial banner — overlaps the header bottom edge */}
          {trialDays > 0 && (
            <div
              style={{
                marginTop: -22,
                marginBottom: 26,
                borderRadius: 12,
                background: "#fff",
                border: "1px solid #E3EBF3",
                boxShadow: "0 6px 18px rgba(109,40,217,0.12)",
                padding: "16px 20px",
                display: "flex",
                alignItems: "center",
                gap: 13,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: "#EEF3F8",
                  color: "#13304A",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                ✓
              </div>
              <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.5 }}>
                <span style={{ fontWeight: 800, color: "#0f172a" }}>Every new store starts free.</span>{" "}
                Get full access for {trialDays} days — no plan required upfront. Pick one below whenever you&apos;re ready.
              </div>
            </div>
          )}

          {comparable.length === 0 ? (
            <div style={{ fontSize: 13, color: "#64748b" }}>No active, public plans to compare.</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: comparable.length > 4 ? 10.5 : 12 }}>
              <thead>
                <tr>
                  <th style={{ width: "26%" }} />
                  {comparable.map((p) => (
                    <th
                      key={p.id}
                      style={{
                        width: colWidth,
                        padding: "0 8px 14px",
                        textAlign: "center",
                        verticalAlign: "bottom",
                        borderBottom: `2px solid ${p.is_featured ? "#13304A" : "#e2e8f0"}`,
                      }}
                    >
                      <div style={{ height: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {p.is_featured && (
                          <span
                            style={{
                              display: "inline-block",
                              fontSize: 8.5,
                              fontWeight: 800,
                              color: "#fff",
                              background: "#13304A",
                              textTransform: "uppercase",
                              letterSpacing: 1,
                              padding: "3px 10px",
                              borderRadius: 20,
                            }}
                          >
                            Most Popular
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 16.5, fontWeight: 800, color: p.is_featured ? "#0E2438" : "#0f172a", marginTop: 4 }}>
                        {p.name}
                      </div>
                      {p.trial_days > 0 && (
                        <div style={{ fontSize: 9, color: "#94a3b8", marginTop: 2 }}>{p.trial_days}-day trial</div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: "12px 8px", color: "#64748b", borderBottom: "1px solid #f1f5f9" }}>Monthly</td>
                  {comparable.map((p) => (
                    <td key={p.id} style={{ textAlign: "center", padding: "12px 8px", fontWeight: 800, fontSize: 13, borderBottom: "1px solid #f1f5f9", backgroundColor: p.is_featured ? "#F5F8FB" : "transparent" }}>
                      {isCustomPriced(p) ? "Custom price" : formatMoney(p.price_monthly, p.currency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ padding: "12px 8px", color: "#64748b", borderBottom: "1px solid #f1f5f9" }}>Half Yearly</td>
                  {comparable.map((p) => {
                    const price = effectiveHalfYearlyPrice(p);
                    const pct = halfYearlySavingsPct(p.price_monthly, price);
                    return (
                      <td key={p.id} style={{ textAlign: "center", padding: "12px 8px", borderBottom: "1px solid #f1f5f9", backgroundColor: p.is_featured ? "#F5F8FB" : "transparent" }}>
                        <div style={{ fontWeight: 800, fontSize: 13 }}>{isCustomPriced(p) ? "Custom price" : formatMoney(price, p.currency)}</div>
                        {pct > 0 && (
                          <span style={{ display: "inline-block", marginTop: 3, fontSize: 9, fontWeight: 700, color: "#92700e", background: "#fef3c7", borderRadius: 8, padding: "1px 7px" }}>
                            save {pct}%
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td style={{ padding: "12px 8px", color: "#64748b", borderBottom: "1px solid #f1f5f9" }}>Yearly</td>
                  {comparable.map((p) => {
                    const pct = yearlySavingsPct(p.price_monthly, p.price_yearly);
                    return (
                      <td key={p.id} style={{ textAlign: "center", padding: "12px 8px", borderBottom: "1px solid #f1f5f9", backgroundColor: p.is_featured ? "#F5F8FB" : "transparent" }}>
                        <div style={{ fontWeight: 800, fontSize: 13 }}>{isCustomPriced(p) ? "Custom price" : formatMoney(p.price_yearly, p.currency)}</div>
                        {pct > 0 && (
                          <span style={{ display: "inline-block", marginTop: 3, fontSize: 9, fontWeight: 700, color: "#92700e", background: "#fef3c7", borderRadius: 8, padding: "1px 7px" }}>
                            save {pct}%
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td colSpan={comparable.length + 1} style={{ padding: "14px 8px 4px" }}>
                    <div
                      style={{
                        textAlign: "center",
                        fontSize: 10.5,
                        color: "#3E6A96",
                        background: "#F3F6FA",
                        border: "1px dashed #D3DEEA",
                        borderRadius: 8,
                        padding: "9px 14px",
                      }}
                    >
                      Need a custom-length term (2, 4, 5 months...)? Contact us — {pd.company.phone} · {pd.company.email}
                    </div>
                  </td>
                </tr>

                {limitKeys.length > 0 && (
                  <tr>
                    <td colSpan={comparable.length + 1} style={{ padding: "18px 8px 6px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <span style={{ width: 4, height: 12, borderRadius: 2, background: "#7FA3C7", display: "inline-block" }} />
                        <span style={{ fontSize: 10, fontWeight: 800, color: "#13304A", textTransform: "uppercase", letterSpacing: 1.2 }}>Capacity</span>
                      </div>
                    </td>
                  </tr>
                )}
                {limitKeys.map((k, idx) => (
                  <tr key={k} style={{ backgroundColor: idx % 2 === 1 ? "#fafafa" : "transparent" }}>
                    <td style={{ padding: "9px 8px", color: "#64748b", borderBottom: "1px solid #f1f5f9" }}>{limitLabel(k)}</td>
                    {comparable.map((p) => {
                      const v = p.limits[k];
                      const label = v === undefined ? "—" : Number(v) === -1 ? "Unlimited" : Number(v).toLocaleString();
                      return (
                        <td key={p.id} style={{ textAlign: "center", padding: "9px 8px", borderBottom: "1px solid #f1f5f9", fontWeight: 600, backgroundColor: p.is_featured ? "#F5F8FB" : "transparent" }}>
                          {label}
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {featureKeys.length > 0 && (
                  <tr>
                    <td colSpan={comparable.length + 1} style={{ padding: "18px 8px 6px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <span style={{ width: 4, height: 12, borderRadius: 2, background: "#7FA3C7", display: "inline-block" }} />
                        <span style={{ fontSize: 10, fontWeight: 800, color: "#13304A", textTransform: "uppercase", letterSpacing: 1.2 }}>Features</span>
                      </div>
                    </td>
                  </tr>
                )}
                {featureKeys.map((k, idx) => (
                  <tr key={k} style={{ backgroundColor: idx % 2 === 1 ? "#fafafa" : "transparent" }}>
                    <td style={{ padding: "9px 8px", color: "#64748b", borderBottom: "1px solid #f1f5f9" }}>{featureLabel(k)}</td>
                    {comparable.map((p) => (
                      <td
                        key={p.id}
                        style={{
                          textAlign: "center",
                          padding: "9px 8px",
                          borderBottom: "1px solid #f1f5f9",
                          backgroundColor: p.is_featured ? "#F5F8FB" : "transparent",
                        }}
                      >
                        {p.features[k] ? (
                          <span
                            style={{
                              display: "inline-flex",
                              width: 18,
                              height: 18,
                              borderRadius: "50%",
                              background: "#dcfce7",
                              color: "#16a34a",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 11,
                              fontWeight: 800,
                            }}
                          >
                            ✓
                          </span>
                        ) : (
                          <span style={{ color: "#cbd5e1" }}>—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Footer */}
          <div style={{ marginTop: 30, paddingTop: 18, borderTop: "1px solid #f1f5f9" }}>
            <div style={{ height: 3, width: 56, borderRadius: 2, background: "linear-gradient(90deg, #0E2438, #2F6191)", margin: "0 auto 14px" }} />
            <div style={{ textAlign: "center", fontSize: 12, fontWeight: 800, color: "#334155" }}>{pd.company.name}</div>
            <div style={{ textAlign: "center", fontSize: 10.5, color: "#94a3b8", marginTop: 3 }}>
              {pd.company.phone} · {pd.company.email} · {pd.company.website.replace(/^https?:\/\//, "")}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
