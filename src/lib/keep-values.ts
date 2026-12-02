import { startTransition, type FormEvent } from "react";

/**
 * React 19 vacía los formularios con `action` después de enviarlos, aunque vuelva un error:
 * se pierde lo escrito. Con este onSubmit la acción corre igual (en una transición, así
 * useActionState marca pending) pero los campos quedan como estaban.
 */
export function keepValues(dispatch: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const fd = new FormData(e.currentTarget, submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement ? submitter : undefined);
    startTransition(() => dispatch(fd));
  };
}
