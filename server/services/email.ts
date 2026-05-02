import Handlebars from "handlebars";
import { db } from "../db";
import { emailTemplates } from "@shared/schema";
import { eq } from "drizzle-orm";

export type SendEmailInput = {
  to: string;
  templateSlug: string;
  data: Record<string, unknown>;
  cc?: string;
  bcc?: string;
  replyTo?: string;
};

export type SendEmailResult = {
  ok: boolean;
  provider: string;
  messageId?: string;
  error?: string;
  skipped?: boolean;
};

interface EmailProvider {
  name: string;
  send(opts: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    from: string;
    cc?: string;
    bcc?: string;
    replyTo?: string;
  }): Promise<{ id?: string }>;
}

class ConsoleProvider implements EmailProvider {
  name = "console";
  async send(opts: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    from: string;
  }): Promise<{ id?: string }> {
    const preview = (opts.text ?? opts.html).replace(/<[^>]+>/g, " ").slice(0, 240);
    console.log(
      `[email/console] from=${opts.from} to=${opts.to} subject="${opts.subject}" preview="${preview}"`,
    );
    return { id: `console-${Date.now()}` };
  }
}

class SendGridProvider implements EmailProvider {
  name = "sendgrid";
  constructor(private apiKey: string) {}
  async send(opts: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    from: string;
    cc?: string;
    bcc?: string;
    replyTo?: string;
  }): Promise<{ id?: string }> {
    const personalizations: Record<string, unknown> = { to: [{ email: opts.to }] };
    if (opts.cc) (personalizations as { cc?: { email: string }[] }).cc = [{ email: opts.cc }];
    if (opts.bcc) (personalizations as { bcc?: { email: string }[] }).bcc = [{ email: opts.bcc }];
    const body = {
      personalizations: [personalizations],
      from: { email: opts.from, name: "PickRV" },
      subject: opts.subject,
      reply_to: opts.replyTo ? { email: opts.replyTo } : undefined,
      content: [
        { type: "text/plain", value: opts.text ?? opts.html.replace(/<[^>]+>/g, " ") },
        { type: "text/html", value: opts.html },
      ],
    };
    const resp = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`SendGrid ${resp.status}: ${text.slice(0, 200)}`);
    }
    return { id: resp.headers.get("x-message-id") ?? undefined };
  }
}

class ResendProvider implements EmailProvider {
  name = "resend";
  constructor(private apiKey: string) {}
  async send(opts: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    from: string;
    cc?: string;
    bcc?: string;
    replyTo?: string;
  }): Promise<{ id?: string }> {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: opts.from,
        to: [opts.to],
        cc: opts.cc ? [opts.cc] : undefined,
        bcc: opts.bcc ? [opts.bcc] : undefined,
        reply_to: opts.replyTo,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
      }),
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`Resend ${resp.status}: ${text.slice(0, 200)}`);
    }
    const json = (await resp.json()) as { id?: string };
    return { id: json.id };
  }
}

let cachedProvider: EmailProvider | null = null;

async function getProvider(): Promise<EmailProvider> {
  if (cachedProvider) return cachedProvider;
  if (process.env.SENDGRID_API_KEY) {
    cachedProvider = new SendGridProvider(process.env.SENDGRID_API_KEY);
  } else if (process.env.RESEND_API_KEY) {
    cachedProvider = new ResendProvider(process.env.RESEND_API_KEY);
  } else {
    cachedProvider = new ConsoleProvider();
  }
  return cachedProvider;
}

/**
 * Render a templated email using a row from `email_templates` and Handlebars
 * for variable substitution. Falls back to console logging when no provider
 * (SendGrid/Resend) is configured.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const [tmpl] = await db
    .select()
    .from(emailTemplates)
    .where(eq(emailTemplates.slug, input.templateSlug))
    .limit(1);

  if (!tmpl || !tmpl.isActive) {
    console.warn(`[email] template missing or inactive: ${input.templateSlug}`);
    return { ok: false, provider: "none", skipped: true, error: `Template not found: ${input.templateSlug}` };
  }

  let subject: string;
  let html: string;
  let text: string | undefined;
  try {
    subject = Handlebars.compile(tmpl.subject, { noEscape: false })(input.data);
    html = Handlebars.compile(tmpl.bodyHtml, { noEscape: true })(input.data);
    text = tmpl.bodyText
      ? Handlebars.compile(tmpl.bodyText, { noEscape: true })(input.data)
      : undefined;
  } catch (err) {
    return { ok: false, provider: "none", error: `Template render failed: ${(err as Error).message}` };
  }

  const provider = await getProvider();
  const from = process.env.EMAIL_FROM || "PickRV <noreply@pickrv.com>";

  try {
    const result = await provider.send({
      to: input.to,
      subject,
      html,
      text,
      from,
      cc: input.cc,
      bcc: input.bcc,
      replyTo: input.replyTo,
    });
    return { ok: true, provider: provider.name, messageId: result.id };
  } catch (err) {
    console.error(`[email/${provider.name}] send failed:`, (err as Error).message);
    return { ok: false, provider: provider.name, error: (err as Error).message };
  }
}

export async function getActiveEmailProviderName(): Promise<string> {
  const p = await getProvider();
  return p.name;
}
