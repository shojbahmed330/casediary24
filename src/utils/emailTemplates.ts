/** Built-in email template scaffolding for hearing reminders, invoices, etc. */

export type EmailTemplateKey =
  | "hearing_reminder"
  | "invoice_sent"
  | "case_update"
  | "document_ready"
  | "payment_received"
  | "welcome";

export interface EmailTemplate {
  key: EmailTemplateKey;
  subject: string;
  body: string;
}

export interface EmailContext {
  clientName?: string;
  firmName?: string;
  caseTitle?: string;
  caseNumber?: string;
  courtName?: string;
  hearingDate?: string;
  hearingType?: string;
  invoiceNumber?: string;
  invoiceAmount?: string;
  documentName?: string;
  paymentAmount?: string;
  appUrl?: string;
}

/** Default templates per locale. */
export const DEFAULT_TEMPLATES: Record<string, Record<EmailTemplateKey, EmailTemplate>> = {
  en: {
    hearing_reminder: {
      key: "hearing_reminder",
      subject: "Hearing reminder: {{caseTitle}} on {{hearingDate}}",
      body:
        "Dear {{clientName}},\n\nThis is a reminder that your case {{caseTitle}} ({{caseNumber}}) has a {{hearingType}} hearing scheduled at {{courtName}} on {{hearingDate}}.\n\nPlease be present on time. Contact us if you have any questions.\n\nRegards,\n{{firmName}}",
    },
    invoice_sent: {
      key: "invoice_sent",
      subject: "Invoice {{invoiceNumber}} from {{firmName}}",
      body:
        "Dear {{clientName}},\n\nPlease find attached invoice {{invoiceNumber}} for {{invoiceAmount}}.\n\nKindly settle at your earliest convenience.\n\nRegards,\n{{firmName}}",
    },
    case_update: {
      key: "case_update",
      subject: "Update on your case {{caseTitle}}",
      body:
        "Dear {{clientName}},\n\nWe have an update on your case {{caseTitle}} ({{caseNumber}}). Please log into the client portal for details.\n\nRegards,\n{{firmName}}",
    },
    document_ready: {
      key: "document_ready",
      subject: "Document ready: {{documentName}}",
      body:
        "Dear {{clientName}},\n\nYour document {{documentName}} is ready and available in the client portal.\n\nRegards,\n{{firmName}}",
    },
    payment_received: {
      key: "payment_received",
      subject: "Payment received — {{paymentAmount}}",
      body:
        "Dear {{clientName}},\n\nWe confirm receipt of your payment of {{paymentAmount}}. Thank you.\n\nRegards,\n{{firmName}}",
    },
    welcome: {
      key: "welcome",
      subject: "Welcome to {{firmName}}",
      body:
        "Dear {{clientName}},\n\nWelcome to {{firmName}}. We are glad to be representing you.\n\nRegards,\n{{firmName}}",
    },
  },
  bn: {
    hearing_reminder: {
      key: "hearing_reminder",
      subject: "শুনানির রিমাইন্ডার: {{caseTitle}} — {{hearingDate}}",
      body:
        "প্রিয় {{clientName}},\n\nআপনার মামলা {{caseTitle}} ({{caseNumber}})-এর {{hearingType}} শুনানি {{courtName}}-এ {{hearingDate}} তারিখে নির্ধারিত আছে। অনুগ্রহ করে সময়মতো উপস্থিত থাকুন।\n\nধন্যবাদান্তে,\n{{firmName}}",
    },
    invoice_sent: {
      key: "invoice_sent",
      subject: "চালান {{invoiceNumber}} — {{firmName}}",
      body:
        "প্রিয় {{clientName}},\n\nচালান {{invoiceNumber}} ({{invoiceAmount}}) সংযুক্ত করা হলো। অনুগ্রহ করে দ্রুততম সময়ে পরিশোধ করুন।\n\nধন্যবাদান্তে,\n{{firmName}}",
    },
    case_update: {
      key: "case_update",
      subject: "মামলার আপডেট: {{caseTitle}}",
      body:
        "প্রিয় {{clientName}},\n\nআপনার মামলা {{caseTitle}} ({{caseNumber}}) সম্পর্কে নতুন তথ্য রয়েছে। বিস্তারিত জানতে ক্লায়েন্ট পোর্টালে লগইন করুন।\n\nধন্যবাদান্তে,\n{{firmName}}",
    },
    document_ready: {
      key: "document_ready",
      subject: "ডকুমেন্ট প্রস্তুত: {{documentName}}",
      body:
        "প্রিয় {{clientName}},\n\nআপনার ডকুমেন্ট {{documentName}} প্রস্তুত এবং ক্লায়েন্ট পোর্টালে উপলব্ধ।\n\nধন্যবাদান্তে,\n{{firmName}}",
    },
    payment_received: {
      key: "payment_received",
      subject: "পেমেন্ট গৃহীত — {{paymentAmount}}",
      body:
        "প্রিয় {{clientName}},\n\nআপনার {{paymentAmount}} পেমেন্ট গৃহীত হয়েছে। ধন্যবাদ।\n\nধন্যবাদান্তে,\n{{firmName}}",
    },
    welcome: {
      key: "welcome",
      subject: "স্বাগতম — {{firmName}}",
      body:
        "প্রিয় {{clientName}},\n\n{{firmName}}-এ স্বাগতম। আমরা আপনার প্রতিনিধিত্ব করতে পেরে আনন্দিত।\n\nধন্যবাদান্তে,\n{{firmName}}",
    },
  },
};

/** Render template by substituting {{token}} placeholders. */
export function renderTemplate(tpl: EmailTemplate, ctx: EmailContext): { subject: string; body: string } {
  const sub = (s: string) =>
    s.replace(/\{\{(\w+)\}\}/g, (_m, k) => {
      const v = (ctx as Record<string, unknown>)[k];
      return v === undefined || v === null ? `{{${k}}}` : String(v);
    });
  return { subject: sub(tpl.subject), body: sub(tpl.body) };
}

/** Mailto link from a rendered template. */
export function mailtoLink(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}