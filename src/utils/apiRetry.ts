export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function extractErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // @google/genai errors often embed JSON like {"error":{"code":503,"message":"...","status":"UNAVAILABLE"}}
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: { message?: string; status?: string; code?: number };
        message?: string;
      };
      if (parsed?.error?.message) {
        return String(parsed.error.message);
      }
      if (parsed?.message) {
        return String(parsed.message);
      }
    } catch {
      // Fall through to raw text
    }
  }
  return trimmed;
}

export function isTransientApiError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const lower = raw.toLowerCase();
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    lower.includes('high demand') ||
    lower.includes('temporarily unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('fetch failed')
  );
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 900;
  const sleep = options.sleep ?? defaultSleep;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries || !isTransientApiError(err)) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 200);
      const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
      await sleep(delay);
    }
  }
  throw lastError;
}

export function formatGeminiApiError(
  err: unknown,
  locale: 'ar' | 'en' = 'ar',
): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const cleanMessage = extractErrorMessage(err);

  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        locale === 'ar'
          ? 'تعذر التحقق من صلاحية مفتاح API. يرجى مراجعة الإعدادات في Settings > Secrets.'
          : 'API permission denied. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (raw.includes('API_KEY_INVALID') || raw.includes('API key not valid')) {
    return {
      status: 400,
      message:
        locale === 'ar'
          ? 'مفتاح Gemini API غير صالح. يرجى التحقق منه في Settings > Secrets.'
          : 'Invalid Gemini API key. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.toLowerCase().includes('high demand')) {
    return {
      status: 503,
      message:
        locale === 'ar'
          ? 'الخادم الصوتي يشهد ضغطاً مؤقتاً حالياً (503). يرجى المحاولة مرة أخرى بعد لحظات.'
          : 'The model is experiencing temporary high demand (503). Please try again in a few moments.',
    };
  }

  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        locale === 'ar'
          ? 'تم الوصول للحد المؤقت للطلبات. يرجى الانتظار بضع ثوانٍ ثم إعادة المحاولة.'
          : 'Rate limit reached. Please wait a moment and try again.',
    };
  }

  return {
    status: 500,
    message:
      cleanMessage ||
      (locale === 'ar'
        ? 'حدث خطأ غير متوقع أثناء المعالجة. يرجى المحاولة مجدداً.'
        : 'Unexpected server error during generation.'),
  };
}
