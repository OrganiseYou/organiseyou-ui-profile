/** A message for the developer who integrates the profile. English only, and never shown to the person. */
export function developerWarning(message: string, detail?: unknown): void {
  if (detail === undefined) console.warn(`[organiseyou/ui-profile] ${message}`);
  else console.warn(`[organiseyou/ui-profile] ${message}`, detail);
}

/** A problem with how the profile was set up, for the developer: the console, not the card. */
export function developerError(message: string, detail?: unknown): void {
  if (detail === undefined) console.error(`[organiseyou/ui-profile] ${message}`);
  else console.error(`[organiseyou/ui-profile] ${message}`, detail);
}
