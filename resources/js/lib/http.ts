export function isBrowserRuntime(): boolean {
    return (
        typeof window !== 'undefined' &&
        typeof document !== 'undefined' &&
        import.meta.env.MODE !== 'test'
    );
}

function getCsrfToken(): string | null {
    if (typeof document === 'undefined') {
        return null;
    }

    const meta = document.querySelector<HTMLMetaElement>(
        'meta[name="csrf-token"]',
    );

    if (meta?.content) {
        return meta.content;
    }

    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : null;
}

export async function apiJson<T>(
    url: string,
    options?: {
        method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
        body?: unknown;
    },
): Promise<{ ok: boolean; status: number; data: T | null }> {
    const method = options?.method ?? 'GET';
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    const csrfToken = getCsrfToken();
    if (csrfToken && method !== 'GET') {
        headers['X-CSRF-TOKEN'] = csrfToken;
    }

    if (options?.body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers,
        body:
            options?.body !== undefined
                ? JSON.stringify(options.body)
                : undefined,
    });

    if (response.status === 204) {
        return { ok: response.ok, status: response.status, data: null };
    }

    try {
        const data = (await response.json()) as T;

        return { ok: response.ok, status: response.status, data };
    } catch {
        return { ok: response.ok, status: response.status, data: null };
    }
}

export async function apiUpload<T>(
    url: string,
    formData: FormData,
): Promise<{ ok: boolean; status: number; data: T | null }> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    const csrfToken = getCsrfToken();
    if (csrfToken) {
        headers['X-CSRF-TOKEN'] = csrfToken;
    }

    const response = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: formData,
    });

    try {
        const data = (await response.json()) as T;

        return { ok: response.ok, status: response.status, data };
    } catch {
        return { ok: response.ok, status: response.status, data: null };
    }
}
