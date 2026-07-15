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
  hi: {
    hearing_reminder: {
      key: "hearing_reminder",
      subject: "सुनवाई अनुस्मारक: {{caseTitle}} — {{hearingDate}}",
      body:
        "प्रिय {{clientName}},\n\nयह याद दिलाने के लिए कि आपके मुकदमे {{caseTitle}} ({{caseNumber}}) की {{hearingType}} सुनवाई {{courtName}} में {{hearingDate}} को निर्धारित है।\n\nकृपया समय पर उपस्थित रहें।\n\nसादर,\n{{firmName}}",
    },
    invoice_sent: {
      key: "invoice_sent",
      subject: "बिल {{invoiceNumber}} — {{firmName}}",
      body:
        "प्रिय {{clientName}},\n\nबिल {{invoiceNumber}} ({{invoiceAmount}}) संलग्न है। कृपया शीघ्र भुगतान करें।\n\nसादर,\n{{firmName}}",
    },
    case_update: {
      key: "case_update",
      subject: "आपके मुकदमे पर अपडेट: {{caseTitle}}",
      body:
        "प्रिय {{clientName}},\n\nआपके मुकदमे {{caseTitle}} ({{caseNumber}}) पर नई जानकारी है। विवरण के लिए क्लाइंट पोर्टल में लॉगिन करें।\n\nसादर,\n{{firmName}}",
    },
    document_ready: {
      key: "document_ready",
      subject: "दस्तावेज़ तैयार: {{documentName}}",
      body:
        "प्रिय {{clientName}},\n\nआपका दस्तावेज़ {{documentName}} तैयार है और क्लाइंट पोर्टल पर उपलब्ध है।\n\nसादर,\n{{firmName}}",
    },
    payment_received: {
      key: "payment_received",
      subject: "भुगतान प्राप्त हुआ — {{paymentAmount}}",
      body:
        "प्रिय {{clientName}},\n\nहमें आपके {{paymentAmount}} के भुगतान की प्राप्ति की पुष्टि करते हुए खुशी हो रही है। धन्यवाद।\n\nसादर,\n{{firmName}}",
    },
    welcome: {
      key: "welcome",
      subject: "{{firmName}} में आपका स्वागत है",
      body:
        "प्रिय {{clientName}},\n\n{{firmName}} में आपका स्वागत है। आपका प्रतिनिधित्व करके हमें प्रसन्नता है।\n\nसादर,\n{{firmName}}",
    },
  },
  es: {
    hearing_reminder: {
      key: "hearing_reminder",
      subject: "Recordatorio de audiencia: {{caseTitle}} el {{hearingDate}}",
      body:
        "Estimado/a {{clientName}},\n\nLe recordamos que su caso {{caseTitle}} ({{caseNumber}}) tiene una audiencia de {{hearingType}} programada en {{courtName}} el {{hearingDate}}.\n\nPor favor, preséntese puntualmente.\n\nAtentamente,\n{{firmName}}",
    },
    invoice_sent: {
      key: "invoice_sent",
      subject: "Factura {{invoiceNumber}} de {{firmName}}",
      body:
        "Estimado/a {{clientName}},\n\nAdjuntamos la factura {{invoiceNumber}} por {{invoiceAmount}}. Le rogamos abonarla a la mayor brevedad.\n\nAtentamente,\n{{firmName}}",
    },
    case_update: {
      key: "case_update",
      subject: "Actualización de su caso {{caseTitle}}",
      body:
        "Estimado/a {{clientName}},\n\nTenemos una actualización sobre su caso {{caseTitle}} ({{caseNumber}}). Inicie sesión en el portal del cliente para más detalles.\n\nAtentamente,\n{{firmName}}",
    },
    document_ready: {
      key: "document_ready",
      subject: "Documento listo: {{documentName}}",
      body:
        "Estimado/a {{clientName}},\n\nSu documento {{documentName}} está listo y disponible en el portal del cliente.\n\nAtentamente,\n{{firmName}}",
    },
    payment_received: {
      key: "payment_received",
      subject: "Pago recibido — {{paymentAmount}}",
      body:
        "Estimado/a {{clientName}},\n\nConfirmamos la recepción de su pago de {{paymentAmount}}. Muchas gracias.\n\nAtentamente,\n{{firmName}}",
    },
    welcome: {
      key: "welcome",
      subject: "Bienvenido/a a {{firmName}}",
      body:
        "Estimado/a {{clientName}},\n\nBienvenido/a a {{firmName}}. Es un placer representarle.\n\nAtentamente,\n{{firmName}}",
    },
  },
  fa: {
    hearing_reminder: {
      key: "hearing_reminder",
      subject: "یادآوری جلسه: {{caseTitle}} در {{hearingDate}}",
      body:
        "{{clientName}} گرامی،\n\nیادآوری می‌شود که پرونده شما {{caseTitle}} ({{caseNumber}}) دارای جلسه {{hearingType}} در {{courtName}} در تاریخ {{hearingDate}} است.\n\nلطفاً به‌موقع حضور یابید.\n\nبا احترام،\n{{firmName}}",
    },
    invoice_sent: {
      key: "invoice_sent",
      subject: "فاکتور {{invoiceNumber}} از {{firmName}}",
      body:
        "{{clientName}} گرامی،\n\nفاکتور {{invoiceNumber}} به مبلغ {{invoiceAmount}} پیوست شده است. لطفاً در اسرع وقت پرداخت فرمایید.\n\nبا احترام،\n{{firmName}}",
    },
    case_update: {
      key: "case_update",
      subject: "به‌روزرسانی پرونده {{caseTitle}}",
      body:
        "{{clientName}} گرامی،\n\nاطلاعات جدیدی در مورد پرونده شما {{caseTitle}} ({{caseNumber}}) وجود دارد. برای جزئیات، وارد پرتال مشتری شوید.\n\nبا احترام،\n{{firmName}}",
    },
    document_ready: {
      key: "document_ready",
      subject: "سند آماده است: {{documentName}}",
      body:
        "{{clientName}} گرامی،\n\nسند {{documentName}} شما آماده و در پرتال مشتری در دسترس است.\n\nبا احترام،\n{{firmName}}",
    },
    payment_received: {
      key: "payment_received",
      subject: "پرداخت دریافت شد — {{paymentAmount}}",
      body:
        "{{clientName}} گرامی،\n\nدریافت پرداخت شما به مبلغ {{paymentAmount}} تأیید می‌شود. متشکریم.\n\nبا احترام،\n{{firmName}}",
    },
    welcome: {
      key: "welcome",
      subject: "به {{firmName}} خوش آمدید",
      body:
        "{{clientName}} گرامی،\n\nبه {{firmName}} خوش آمدید. مفتخریم که نمایندگی شما را بر عهده داریم.\n\nبا احترام،\n{{firmName}}",
    },
  },
  de: {
    hearing_reminder: {
      key: "hearing_reminder",
      subject: "Erinnerung an Verhandlung: {{caseTitle}} am {{hearingDate}}",
      body:
        "Sehr geehrte(r) {{clientName}},\n\nwir möchten Sie daran erinnern, dass in Ihrem Fall {{caseTitle}} ({{caseNumber}}) eine {{hearingType}}-Verhandlung am {{hearingDate}} beim {{courtName}} angesetzt ist.\n\nBitte erscheinen Sie pünktlich.\n\nMit freundlichen Grüßen,\n{{firmName}}",
    },
    invoice_sent: {
      key: "invoice_sent",
      subject: "Rechnung {{invoiceNumber}} von {{firmName}}",
      body:
        "Sehr geehrte(r) {{clientName}},\n\nanbei erhalten Sie die Rechnung {{invoiceNumber}} über {{invoiceAmount}}. Wir bitten um zeitnahen Ausgleich.\n\nMit freundlichen Grüßen,\n{{firmName}}",
    },
    case_update: {
      key: "case_update",
      subject: "Aktualisierung zu Ihrem Fall {{caseTitle}}",
      body:
        "Sehr geehrte(r) {{clientName}},\n\nes gibt eine Aktualisierung zu Ihrem Fall {{caseTitle}} ({{caseNumber}}). Melden Sie sich für Details im Mandantenportal an.\n\nMit freundlichen Grüßen,\n{{firmName}}",
    },
    document_ready: {
      key: "document_ready",
      subject: "Dokument bereit: {{documentName}}",
      body:
        "Sehr geehrte(r) {{clientName}},\n\nIhr Dokument {{documentName}} ist bereit und im Mandantenportal verfügbar.\n\nMit freundlichen Grüßen,\n{{firmName}}",
    },
    payment_received: {
      key: "payment_received",
      subject: "Zahlung erhalten — {{paymentAmount}}",
      body:
        "Sehr geehrte(r) {{clientName}},\n\nwir bestätigen den Eingang Ihrer Zahlung über {{paymentAmount}}. Vielen Dank.\n\nMit freundlichen Grüßen,\n{{firmName}}",
    },
    welcome: {
      key: "welcome",
      subject: "Willkommen bei {{firmName}}",
      body:
        "Sehr geehrte(r) {{clientName}},\n\nherzlich willkommen bei {{firmName}}. Wir freuen uns, Sie vertreten zu dürfen.\n\nMit freundlichen Grüßen,\n{{firmName}}",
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