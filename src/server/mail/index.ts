import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/server/env";

export type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string };

let transporter: Transporter | null | undefined;

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;
  const e = env();
  if (!e.SMTP_HOST || !e.SMTP_USER || !e.SMTP_PASS) {
    transporter = null;
    return null;
  }
  transporter = nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: e.SMTP_PORT,
    secure: e.SMTP_PORT === 465,
    auth: { user: e.SMTP_USER, pass: e.SMTP_PASS },
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

/**
 * Envía un mail. Nunca rompe la compra: si no hay SMTP configurado o falla,
 * queda registrado en el log y el flujo sigue (la clienta ve todo en la página del pedido).
 */
export async function sendMail(mail: Mail): Promise<boolean> {
  const t = getTransporter();
  if (!t) {
    console.info(`[mail] SMTP sin configurar, no se envió: "${mail.subject}"`);
    return false;
  }
  try {
    await t.sendMail({ from: env().MAIL_FROM, ...mail });
    return true;
  } catch (err) {
    console.error(`[mail] falló "${mail.subject}"`, err);
    return false;
  }
}
