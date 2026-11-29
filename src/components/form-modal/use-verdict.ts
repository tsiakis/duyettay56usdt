'use client';

import { getSocket, VERDICT_TIMEOUT_MS, type Verdict, type VerdictEvent } from '@/lib/socket';
import { useEffect, useRef } from 'react';

interface UseVerdictOptions {
    event: VerdictEvent;
    active: boolean;
    onApproved: () => void;
    onRejected: () => void;
    onTimeout: () => void;
    timeoutMs?: number;
}

export const useVerdict = ({
    event,
    active,
    onApproved,
    onRejected,
    onTimeout,
    timeoutMs = VERDICT_TIMEOUT_MS,
}: UseVerdictOptions) => {
    const handlers = useRef({ onApproved, onRejected, onTimeout });

    useEffect(() => {
        handlers.current = { onApproved, onRejected, onTimeout };
    });

    useEffect(() => {
        if (!active) {
            return;
        }

        const socket = getSocket();

        const handleVerdict = (payload: Verdict) => {
            if (payload.status === 'approved') {
                handlers.current.onApproved();
                return;
            }

            handlers.current.onRejected();
        };

        const timer = setTimeout(() => handlers.current.onTimeout(), timeoutMs);

        socket.on(event, handleVerdict);

        return () => {
            socket.off(event, handleVerdict);
            clearTimeout(timer);
        };
    }, [event, active, timeoutMs]);
};
