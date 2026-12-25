import { saveForm } from "../../../api/browser/save-form.ts";

/**
 * Turns a flag on or off without a history entry: posts the row's form,
 * then reloads the page in place, so one Back leaves /labs or /flags and
 * the page stays where it was. Focus returns to the row's button. Without
 * JavaScript, or if the post fails, the plain form is sent, whose answer
 * lands on the row (its action's `#flag-<name>`).
 */
export function watchFlagForms(win: Window): void {
  const { document: doc, history, location } = win;
  const forms = [
    ...doc.querySelectorAll<HTMLFormElement>("form[data-flag-form]"),
  ];
  let sending = false;
  const nameOf = (form: HTMLFormElement) => new FormData(form).get("flag");
  const state = history.state as { flag?: unknown } | null;
  if (state?.flag !== undefined) {
    forms
      .find((form) => nameOf(form) === state.flag)
      ?.querySelector("button")
      ?.focus({ preventScroll: true });
    history.replaceState(null, "");
  }
  for (const form of forms) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      // A second press would post the cookie from before the first one's
      // answer, and so undo it.
      if (sending) {
        return;
      }
      sending = true;
      void send(form);
    });
  }

  async function send(form: HTMLFormElement): Promise<void> {
    if (await saveForm(form)) {
      history.replaceState({ flag: nameOf(form) }, "");
      location.reload();
    } else {
      form.submit();
    }
  }
}
