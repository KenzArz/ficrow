import { Head, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Brand } from '@/components/ui/Brand';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { getUsers } from '@/services/dataService';
import type { AppUser, UserRole } from '@/types/models';

const roles: UserRole[] = ['Klien', 'Freelancer'];

type AuthMode = 'demo' | 'credentials' | 'register';

export default function Login() {
    const {
        user: currentUser,
        isHydrated,
        login,
        loginWithCredentials,
        registerAccount,
    } = useAuth();
    const [mode, setMode] = useState<AuthMode>('demo');
    const [users, setUsers] = useState<AppUser[]>([]);
    const [role, setRole] = useState<UserRole>(currentUser?.role ?? 'Klien');
    const [selectedUserId, setSelectedUserId] = useState<string | null>(
        currentUser?.id ?? null,
    );
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        let active = true;

        void getUsers().then((items) => {
            if (active) {
                setUsers(items);
            }
        });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (isHydrated && currentUser) {
            setRole(currentUser.role);
            setSelectedUserId(currentUser.id);
        }
    }, [isHydrated, currentUser]);

    const filteredUsers = users.filter((user) => user.role === role);
    const selectedUser =
        users.find((user) => user.id === selectedUserId) ?? null;

    function handleRoleChange(nextRole: UserRole): void {
        if (nextRole === role) {
            return;
        }

        setRole(nextRole);
        setSelectedUserId(null);
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();
        setErrorMessage(null);

        if (submitting) {
            return;
        }

        setSubmitting(true);

        if (mode === 'demo') {
            if (!selectedUser) {
                setSubmitting(false);

                return;
            }

            const ok = await login(selectedUser);
            setSubmitting(false);

            if (ok) {
                router.visit(dashboard.url());
            } else {
                setErrorMessage('Gagal masuk dengan akun demo.');
            }

            return;
        }

        if (mode === 'credentials') {
            const result = await loginWithCredentials(email, password);
            setSubmitting(false);

            if (result.ok) {
                router.visit(dashboard.url());
            } else {
                setErrorMessage(result.error ?? 'Gagal masuk.');
            }

            return;
        }

        const result = await registerAccount({
            fullName,
            role,
            email,
            password,
            passwordConfirmation,
        });
        setSubmitting(false);

        if (result.ok) {
            router.visit(dashboard.url());
        } else {
            setErrorMessage(result.error ?? 'Pendaftaran akun gagal.');
        }
    }

    return (
        <>
            <Head title="Masuk" />
            <main className="flex min-h-screen items-center justify-center bg-surface-page px-6 py-12 text-text-primary">
                <section className="w-full max-w-md rounded-card border border-border-default bg-surface-elevated p-8">
                    <div className="flex justify-center">
                        <Brand />
                    </div>
                    <h1 className="mt-6 text-center font-heading text-h4 font-semibold text-text-primary">
                        {mode === 'register'
                            ? 'Daftar ke ficrow'
                            : 'Masuk ke ficrow'}
                    </h1>

                    <div className="mt-5 grid grid-cols-3 gap-1 rounded-sm border border-border-default bg-surface-page p-1 text-caption">
                        <button
                            type="button"
                            onClick={() => {
                                setMode('demo');
                                setErrorMessage(null);
                            }}
                            className={cn(
                                'rounded-sm py-1.5 font-medium transition-colors',
                                mode === 'demo'
                                    ? 'bg-surface-elevated text-text-primary'
                                    : 'text-text-secondary hover:text-text-primary',
                            )}
                        >
                            Demo Cepat
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setMode('credentials');
                                setErrorMessage(null);
                            }}
                            className={cn(
                                'rounded-sm py-1.5 font-medium transition-colors',
                                mode === 'credentials'
                                    ? 'bg-surface-elevated text-text-primary'
                                    : 'text-text-secondary hover:text-text-primary',
                            )}
                        >
                            Email
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setMode('register');
                                setErrorMessage(null);
                            }}
                            className={cn(
                                'rounded-sm py-1.5 font-medium transition-colors',
                                mode === 'register'
                                    ? 'bg-surface-elevated text-text-primary'
                                    : 'text-text-secondary hover:text-text-primary',
                            )}
                        >
                            Daftar
                        </button>
                    </div>

                    <form
                        onSubmit={(event) => void handleSubmit(event)}
                        className="mt-6 flex flex-col gap-5"
                    >
                        {errorMessage && (
                            <p className="rounded-sm border border-semantic-error-shade/40 bg-semantic-error-shade/10 px-3 py-2 text-small text-semantic-error-shade">
                                {errorMessage}
                            </p>
                        )}

                        {mode === 'demo' && (
                            <>
                                <fieldset className="flex flex-col gap-3">
                                    <legend className="text-small font-medium text-text-secondary">
                                        Peran
                                    </legend>
                                    <div className="grid grid-cols-2 gap-3">
                                        {roles.map((option) => (
                                            <Button
                                                key={option}
                                                type="button"
                                                variant={
                                                    role === option
                                                        ? 'primary'
                                                        : 'outline'
                                                }
                                                aria-pressed={role === option}
                                                className="w-full"
                                                onClick={() =>
                                                    handleRoleChange(option)
                                                }
                                            >
                                                {option}
                                            </Button>
                                        ))}
                                    </div>
                                </fieldset>

                                <fieldset className="flex flex-col gap-3">
                                    <legend className="text-small font-medium text-text-secondary">
                                        Nama lengkap
                                    </legend>
                                    <div className="flex flex-col gap-2">
                                        {filteredUsers.map((user) => {
                                            const selected =
                                                selectedUserId === user.id;

                                            return (
                                                <button
                                                    key={user.id}
                                                    type="button"
                                                    aria-pressed={selected}
                                                    onClick={() =>
                                                        setSelectedUserId(
                                                            user.id,
                                                        )
                                                    }
                                                    className={cn(
                                                        'flex w-full items-center gap-3 rounded-sm border px-3 py-2.5 text-left text-body transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none',
                                                        selected
                                                            ? 'border-base-turquoise bg-base-turquoise/10 text-text-primary'
                                                            : 'border-border-default text-text-secondary hover:bg-surface-raised',
                                                    )}
                                                >
                                                    <Avatar
                                                        name={user.fullName}
                                                        alt=""
                                                        size="sm"
                                                    />
                                                    <span className="font-medium">
                                                        {user.fullName}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </fieldset>
                            </>
                        )}

                        {mode === 'credentials' && (
                            <div className="flex flex-col gap-4">
                                <label className="flex flex-col gap-1.5 text-small text-text-secondary">
                                    Email
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(event) =>
                                            setEmail(event.target.value)
                                        }
                                        placeholder="rafi@ficrow.test"
                                        className="h-10 rounded-sm border border-border-default bg-surface-page px-3 text-body text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    />
                                </label>
                                <label className="flex flex-col gap-1.5 text-small text-text-secondary">
                                    Kata sandi
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(event) =>
                                            setPassword(event.target.value)
                                        }
                                        placeholder="••••••••"
                                        className="h-10 rounded-sm border border-border-default bg-surface-page px-3 text-body text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    />
                                </label>
                            </div>
                        )}

                        {mode === 'register' && (
                            <div className="flex flex-col gap-4">
                                <fieldset className="flex flex-col gap-2">
                                    <legend className="text-small font-medium text-text-secondary">
                                        Peran
                                    </legend>
                                    <div className="grid grid-cols-2 gap-3">
                                        {roles.map((option) => (
                                            <Button
                                                key={option}
                                                type="button"
                                                variant={
                                                    role === option
                                                        ? 'primary'
                                                        : 'outline'
                                                }
                                                aria-pressed={role === option}
                                                className="w-full"
                                                onClick={() =>
                                                    handleRoleChange(option)
                                                }
                                            >
                                                {option}
                                            </Button>
                                        ))}
                                    </div>
                                </fieldset>
                                <label className="flex flex-col gap-1.5 text-small text-text-secondary">
                                    Nama lengkap
                                    <input
                                        type="text"
                                        required
                                        value={fullName}
                                        onChange={(event) =>
                                            setFullName(event.target.value)
                                        }
                                        placeholder="Nama lengkap Anda"
                                        className="h-10 rounded-sm border border-border-default bg-surface-page px-3 text-body text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    />
                                </label>
                                <label className="flex flex-col gap-1.5 text-small text-text-secondary">
                                    Email
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(event) =>
                                            setEmail(event.target.value)
                                        }
                                        placeholder="nama@contoh.com"
                                        className="h-10 rounded-sm border border-border-default bg-surface-page px-3 text-body text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    />
                                </label>
                                <label className="flex flex-col gap-1.5 text-small text-text-secondary">
                                    Kata sandi (minimal 8 karakter)
                                    <input
                                        type="password"
                                        required
                                        minLength={8}
                                        value={password}
                                        onChange={(event) =>
                                            setPassword(event.target.value)
                                        }
                                        className="h-10 rounded-sm border border-border-default bg-surface-page px-3 text-body text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    />
                                </label>
                                <label className="flex flex-col gap-1.5 text-small text-text-secondary">
                                    Konfirmasi kata sandi
                                    <input
                                        type="password"
                                        required
                                        minLength={8}
                                        value={passwordConfirmation}
                                        onChange={(event) =>
                                            setPasswordConfirmation(
                                                event.target.value,
                                            )
                                        }
                                        className="h-10 rounded-sm border border-border-default bg-surface-page px-3 text-body text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none"
                                    />
                                </label>
                            </div>
                        )}

                        <Button
                            type="submit"
                            size="lg"
                            className="w-full"
                            disabled={
                                submitting || (mode === 'demo' && !selectedUser)
                            }
                        >
                            {submitting
                                ? 'Memproses...'
                                : mode === 'register'
                                  ? 'Daftar'
                                  : 'Masuk'}
                        </Button>
                    </form>
                </section>
            </main>
        </>
    );
}
