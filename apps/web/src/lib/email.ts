import { Resend } from "resend";
import type { Attribution } from "@/lib/attribution";

// Every website enquiry is emailed to the team through Resend, with or without a phone number.
// The team app's Lead inbox (lib/fano-app.ts) only takes leads that have a phone, so this email is
// the one notice the team gets for an email-only enquiry.
//   RESEND_API_KEY   Resend API key; with no key, no email is sent and nothing else changes
//   LEAD_EMAIL_TO    comma-separated addresses that receive each lead
//   LEAD_EMAIL_FROM  sender, on a domain verified in Resend, e.g. "Fano Website <leads@fanoproperties.com>"

export interface LeadEmail {
  inquiryId?: string;
  name: string;
  email?: string;
  phone?: string;
  message?: string;
  type?: string;
  property?: string;
  page?: string;
  country?: string;
  device?: string;
  attribution?: Attribution;
}

let client: Resend | null = null;

function recipients(): string[] {
  return (process.env.LEAD_EMAIL_TO ?? "")
    .split(",")
    .map((a) => a.trim())
    .filter((a) => a.includes("@"));
}

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function rows(lead: LeadEmail): [string, string][] {
  const a = lead.attribution ?? {};
  const source = [a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean).join(" / ");
  const ad = a.gclid || a.gbraid || a.wbraid ? "Google Ads" : a.fbclid ? "Meta Ads" : "";
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://fanoproperties.com";
  return (
    [
      ["Name", lead.name],
      ["Email", lead.email ?? ""],
      ["Phone", lead.phone ?? "Not given"],
      ["Enquiry type", lead.type ?? ""],
      ["Property", lead.property ?? ""],
      ["Page", lead.page ?? ""],
      ["Source", source || ad],
      ["Referrer", a.ref ?? ""],
      ["Visitor country", lead.country && lead.country !== "XX" ? lead.country : ""],
      ["Device", lead.device ?? ""],
      ["Admin", lead.inquiryId ? `${site}/admin/inquiries` : ""],
    ] as [string, string][]
  ).filter(([, v]) => v);
}

/** Emails the lead to the team. True when Resend accepted it; never throws. */
export async function sendLeadEmail(lead: LeadEmail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.LEAD_EMAIL_FROM?.trim();
  const to = recipients();
  if (!key || !from || to.length === 0) {
    console.warn("[lead-email] not sent: set RESEND_API_KEY, LEAD_EMAIL_FROM and LEAD_EMAIL_TO");
    return false;
  }
  client ??= new Resend(key);

  const list = rows(lead);
  const text = [...list.map(([k, v]) => `${k}: ${v}`), "", lead.message ?? ""].join("\n").trim();
  const html = `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${list
    .map(([k, v]) => `<tr><td style="color:#666;vertical-align:top">${escape(k)}</td><td>${escape(v)}</td></tr>`)
    .join("")}</table>${
    lead.message ? `<p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${escape(lead.message)}</p>` : ""
  }`;

  try {
    const { error } = await client.emails.send({
      from,
      to,
      replyTo: lead.email || undefined,
      subject: `New website lead: ${lead.name}${lead.property ? ` (${lead.property})` : ""}`.slice(0, 200),
      text,
      html,
      headers: lead.inquiryId ? { "X-Entity-Ref-ID": lead.inquiryId } : undefined,
    });
    if (error) {
      console.warn("[lead-email] not accepted", error.name, error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.warn("[lead-email] failed", e instanceof Error ? e.message : e);
    return false;
  }
}
