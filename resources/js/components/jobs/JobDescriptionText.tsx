type JobDescriptionTextProps = {
    text: string;
};

export function JobDescriptionText({ text }: JobDescriptionTextProps) {
    const lines = text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    return (
        <div className="flex flex-col gap-1.5 text-small leading-relaxed text-text-secondary">
            {lines.map((line, index) => {
                if (line.startsWith('## ')) {
                    return (
                        <h4
                            key={index}
                            className="mt-2 text-small font-semibold text-text-primary first:mt-0"
                        >
                            {line.slice(3)}
                        </h4>
                    );
                }

                if (line.startsWith('- ')) {
                    return (
                        <p key={index} className="flex gap-2 pl-1">
                            <span
                                aria-hidden="true"
                                className="text-text-muted"
                            >
                                •
                            </span>
                            <span>{line.slice(2)}</span>
                        </p>
                    );
                }

                return <p key={index}>{line}</p>;
            })}
        </div>
    );
}
