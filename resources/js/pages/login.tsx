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

export default function Login() {
    const { user: currentUser, isHydrated, login } = useAuth();
    const [users, setUsers] = useState<AppUser[]>([]);
    const [role, setRole] = useState<UserRole>(currentUser?.role ?? 'Klien');
    const [selectedUserId, setSelectedUserId] = useState<string | null>(
        currentUser?.id ?? null,
    );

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

    function handleSubmit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();

        if (!selectedUser) {
            return;
        }

        login(selectedUser);
        router.visit(dashboard.url());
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
                        Masuk ke ficrow
                    </h1>

                    <form
                        onSubmit={handleSubmit}
                        className="mt-8 flex flex-col gap-6"
                    >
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
                                        onClick={() => handleRoleChange(option)}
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
                                    const selected = selectedUserId === user.id;

                                    return (
                                        <button
                                            key={user.id}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() =>
                                                setSelectedUserId(user.id)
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

                        <Button
                            type="submit"
                            size="lg"
                            className="w-full"
                            disabled={!selectedUser}
                        >
                            Masuk
                        </Button>
                    </form>
                </section>
            </main>
        </>
    );
}
