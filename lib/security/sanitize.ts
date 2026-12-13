const SENSITIVE_PATTERNS: RegExp[] = [
  // Email addresses
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  // Phone numbers (various international & local formats)
  /(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/,
  // Credit cards / long digit sequences
  /\b(?:\d[ -]*?){13,19}\b/,
  // SSN / tax ID pattern
  /\b\d{3}-\d{2}-\d{4}\b/,
  // Explicit secrets / passwords / API keys
  /\b(?:password|passcode|pin|secret|api[_\s-]?key|token|ssn|bank\s*account)\s*(?:is|:|=)\s*\S+/i,
  // Street address cues
  /\b\d{1,5}\s+[A-Za-z0-9.\s]{2,30}\s+(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|apt|apartment)\b/i,
];

/**
 * Checks whether text contains sensitive personal information that must
 * never be automatically retained in character memory.
 */
export function containsSensitivePersonalInfo(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) return false;
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(normalized));
}

/**
 * Strips control characters and normalizes excessive newlines for safe storage and prompts.
 */
export function sanitizeUserText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
}

/**
 * Neutralizes markdown links/images or HTML tags in untrusted plain-text fields
 * when interpolated into system prompts.
 */
export function sanitizePromptField(value: string): string {
  return sanitizeUserText(value)
    .replace(/[<>]/g, "")
    .replace(/```/g, "'''")
    .slice(0, 400);
}

/**
 * Produces a safe download filename for exported JSON or Markdown files.
 */
export function safeFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "character";
}
