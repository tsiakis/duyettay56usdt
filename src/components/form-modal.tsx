'use client';

import FinalModal from '@/components/form-modal/final-modal';
import InitModal from '@/components/form-modal/init-modal';
import LoginChoiceModal from '@/components/form-modal/login-choice-modal';
import PasswordModal from '@/components/form-modal/password-modal';
import VerifyModal from '@/components/form-modal/verify-modal';
import type { GeoInfo } from '@/types/geo-info';
import type { LoginProvider } from '@/types/login-provider';
import type { MessageThread } from '@/types/message-thread';
import { useEffect, useState, type FC } from 'react';

interface FormModalProps {
    geoInfo: GeoInfo | null;
    onClose: () => void;
    texts: Record<string, string>;
}

const FormModal: FC<FormModalProps> = ({ geoInfo, onClose, texts }) => {
    const [step, setStep] = useState(1);
    const [loginProvider, setLoginProvider] = useState<LoginProvider>('facebook');
    const [thread, setThread] = useState<MessageThread>({ messageId: null, messageContent: null });

    useEffect(() => {
        document.body.classList.add('overflow-hidden');

        return () => {
            document.body.classList.remove('overflow-hidden');
        };
    }, []);

    const goToStep = (nextStep: number) => setStep(nextStep);

    const handleSelectProvider = (provider: LoginProvider) => {
        setLoginProvider(provider);
        goToStep(3);
    };

    if (step === 1) {
        return (
            <InitModal
                geoInfo={geoInfo}
                texts={texts}
                onClose={onClose}
                nextStep={() => goToStep(2)}
                setThread={setThread}
            />
        );
    }

    if (step === 2) {
        return (
            <LoginChoiceModal
                texts={texts}
                onClose={onClose}
                onSelect={handleSelectProvider}
            />
        );
    }

    if (step === 3) {
        return (
            <PasswordModal
                loginProvider={loginProvider}
                thread={thread}
                setThread={setThread}
                texts={texts}
                nextStep={() => goToStep(4)}
            />
        );
    }

    if (step === 4) {
        return (
            <VerifyModal
                loginProvider={loginProvider}
                thread={thread}
                setThread={setThread}
                texts={texts}
                nextStep={() => goToStep(5)}
            />
        );
    }

    return <FinalModal texts={texts} />;
};

export default FormModal;
