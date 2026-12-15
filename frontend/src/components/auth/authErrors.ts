export function getApiErrorMessage(
  payload: unknown,
  fallback: string,
): string {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('message' in payload)
  ) {
    return fallback;
  }

  const message = (payload as { message?: unknown }).message;
  if (Array.isArray(message)) {
    const messages = message.filter(
      (item): item is string => typeof item === 'string' && item.length > 0,
    );
    return messages.length > 0 ? messages.join(' ') : fallback;
  }

  return typeof message === 'string' && message.trim()
    ? message
    : fallback;
}

export function getThrownErrorMessage(
  error: unknown,
  fallback: string,
): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
