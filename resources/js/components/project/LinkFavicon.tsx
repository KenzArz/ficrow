import { Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';

export function getLinkHostname(url: string): string | null {
    const trimmed = url.trim();

    if (!trimmed) {
        return null;
    }

    try {
        const parsed = new URL(
            /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
                ? trimmed
                : `https://${trimmed}`,
        );

        return parsed.hostname || null;
    } catch {
        return null;
    }
}

export function LinkFavicon({ url }: { url: string }) {
    const hostname = getLinkHostname(url);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [hostname]);

    if (!hostname || failed) {
        return (
            <Link2
                aria-hidden="true"
                className="size-4 shrink-0 text-text-secondary"
                strokeWidth={1.75}
            />
        );
    }

    return (
        <img
            src={`https://www.google.com/s2/favicons?domain=${hostname}&sz=64`}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
            onLoad={(event) => {
                if (event.currentTarget.naturalWidth <= 16) {
                    setFailed(true);
                }
            }}
            className="size-4 shrink-0 rounded-sm"
        />
    );
}
