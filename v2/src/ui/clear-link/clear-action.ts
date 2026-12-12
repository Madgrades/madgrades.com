/** Clear empties a group of filters; reset puts a non-empty default back. */
export type ClearAction =
  | { readonly kind: "clear"; readonly count: number }
  | { readonly kind: "reset" };
