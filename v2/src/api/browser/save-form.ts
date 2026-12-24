/**
 * Posts a plain HTML form without leaving the page, and says whether the
 * server saved it: such a form's saved answer is a redirect back to its page
 * (`Astro.redirect`), which this doesn't follow.
 */
export async function saveForm(form: HTMLFormElement): Promise<boolean> {
  const body = new URLSearchParams();
  for (const [name, value] of new FormData(form)) {
    if (typeof value === "string") {
      body.set(name, value);
    }
  }
  try {
    const response = await fetch(form.action, {
      method: "POST",
      body,
      redirect: "manual",
    });
    return response.type === "opaqueredirect";
  } catch {
    // Offline: not saved, which the caller handles.
    return false;
  }
}
