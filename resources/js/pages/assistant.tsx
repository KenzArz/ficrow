import ClientAssistant from '@/components/assistant/ClientAssistant';
import FreelancerAssistant from '@/components/assistant/FreelancerAssistant';
import { useAuth } from '@/context/AuthContext';

export default function Assistant() {
    const { user } = useAuth();

    return user?.role === 'Freelancer' ? (
        <FreelancerAssistant />
    ) : (
        <ClientAssistant />
    );
}
