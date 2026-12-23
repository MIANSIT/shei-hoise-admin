import { PAYMENT_DETAILS } from "@/lib/constants/paymentDetails";
import { LOGO_CID } from "./sendEmail";

// Same palette as the payment receipt so the two emails feel like one product.
const NAVY = "#13304A";
const NAVY_SOFT = "#E8EEF4";
const SILVER = "#B0B7C0";
const INK = "#1F2937";
const MUTED = "#64748B";
const PAGE_BG = "#F2F5F8";

export interface OwnerWelcomeData {
  ownerFirstName?: string | null;
  storeName: string;
  storeUrl: string;
  loginUrl: string;
  loginEmail: string;
  setPasswordUrl: string;
  linkValidDays: number;
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const ownerWelcomeSubject = (d: OwnerWelcomeData) =>
  `Welcome to Shei Hoise – set up your login for ${d.storeName}`;

export function ownerWelcomeText(d: OwnerWelcomeData) {
  return [
    `Hello${d.ownerFirstName ? ` ${d.ownerFirstName}` : ""},`,
    "",
    `Your store ${d.storeName} has been created on Shei Hoise.`,
    "",
    `Your store address: ${d.storeUrl}`,
    `Admin login: ${d.loginUrl}`,
    `Login email: ${d.loginEmail}`,
    "",
    `Set your own password here (the link works for ${d.linkValidDays} days):`,
    d.setPasswordUrl,
    "",
    `Questions? ${PAYMENT_DETAILS.company.phone} · ${PAYMENT_DETAILS.company.email}`,
    "",
    PAYMENT_DETAILS.company.name,
  ].join("\n");
}

function row(label: string, value: string) {
  return `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid ${NAVY_SOFT};font-size:13px;color:${MUTED};">${esc(label)}</td>
      <td align="right" style="padding:10px 0;border-bottom:1px solid ${NAVY_SOFT};font-size:14px;font-weight:600;color:${INK};">${value}</td>
    </tr>`;
}

export function ownerWelcomeHtml(d: OwnerWelcomeData) {
  const c = PAYMENT_DETAILS.company;
  const link = (url: string) =>
    `<a href="${esc(url)}" style="color:${NAVY};text-decoration:underline;">${esc(url.replace(/^https?:\/\//, ""))}</a>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>Welcome to ${esc(c.name)}</title>
</head>
<body style="margin:0;padding:0;background:${PAGE_BG};font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE_BG};padding:28px 12px;">
  <tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #DDE4EB;">
      <tr><td align="center" style="padding:28px 24px 18px;background:#ffffff;">
        <img src="cid:${LOGO_CID}" alt="${esc(c.name)}" height="84" style="display:block;height:84px;width:auto;border:0;margin:0 auto;">
        <div style="margin-top:6px;font-size:20px;font-weight:800;letter-spacing:.4px;color:${NAVY};">${esc(c.name)}</div>
      </td></tr>

      <tr><td align="center" style="background:${NAVY};padding:22px 24px;">
        <div style="font-size:24px;font-weight:800;color:#ffffff;">Welcome aboard!</div>
        <div style="margin-top:4px;font-size:14px;color:${SILVER};">${esc(d.storeName)}</div>
      </td></tr>

      <tr><td style="padding:28px 32px 8px;">
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${INK};">
          Hello${d.ownerFirstName ? ` ${esc(d.ownerFirstName)}` : ""},
        </p>
        <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:${INK};">
          Your store has been created. Choose your own password to sign in to your dashboard.
        </p>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
          <tr><td align="center">
            <a href="${esc(d.setPasswordUrl)}" style="display:inline-block;background:${NAVY};color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:10px;">Set my password</a>
          </td></tr>
        </table>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${row("Login email", esc(d.loginEmail))}
          ${row("Admin login", link(d.loginUrl))}
          ${row("Your store", link(d.storeUrl))}
        </table>

        <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:${MUTED};">
          The button works for ${d.linkValidDays} days and can be used once. If it has expired, use
          &ldquo;Forgot password&rdquo; on the login page.
        </p>
      </td></tr>

      <tr><td style="padding:18px 32px 30px;">
        <p style="margin:0;font-size:13px;line-height:1.6;color:${MUTED};">
          Need help? Reply to this email or contact us:<br>
          <strong style="color:${INK};">${esc(c.phone)}</strong> &nbsp;&middot;&nbsp;
          <a href="mailto:${esc(c.email)}" style="color:${NAVY};text-decoration:underline;">${esc(c.email)}</a>
        </p>
      </td></tr>

      <tr><td align="center" style="background:${NAVY};padding:18px 24px;">
        <div style="font-size:13px;font-weight:700;color:#ffffff;">${esc(c.name)}</div>
        <div style="margin-top:3px;font-size:12px;color:${SILVER};">${esc(c.address)}</div>
      </td></tr>
    </table>
    <div style="max-width:600px;margin:14px auto 0;font-size:11px;line-height:1.5;color:${MUTED};text-align:center;">
      You are receiving this email because a store was created for you on ${esc(c.name)}.
    </div>
  </td></tr>
</table>
</body>
</html>`;
}
