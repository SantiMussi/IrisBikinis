import type { ZodError } from "zod";

export type ActionResult = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
};

export function fromZodError(err: ZodError): ActionResult {
  const fieldErrors: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    fieldErrors[key] ??= issue.message;
  }
  const first = err.issues[0]?.message;
  // El primer motivo va en el mensaje general: si el campo no está a la vista, igual se entiende.
  return { error: first ? `Revisá los campos marcados: ${first.replace(/\.$/, "")}.` : "Revisá los campos marcados.", fieldErrors };
}
