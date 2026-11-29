'use client';

import { io, type Socket } from 'socket.io-client';

export type Verdict = { status: 'approved' | 'rejected' };

export type VerdictEvent = 'login_result' | 'code_result';

export type Stage = 'password' | 'code';

interface ServerToClientEvents {
    login_result: (payload: Verdict) => void;
    code_result: (payload: Verdict) => void;
}

interface ClientToServerEvents {
    send_message: (
        payload: {
            message: string;
            message_id: number | null;
            stage?: Stage;
            type: 'tich-xanh';
        },
        callback: (response: { success: boolean; message_id?: number | null }) => void,
    ) => void;
    resume: (payload: { message_id: number }) => void;
}

// Domain cũ https://meta-review.site tạm khoá, chờ domain mới.
// const SOCKET_URL = 'https://meta-review.site';
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? '';
const SEND_TIMEOUT_MS = 15000;
export const VERDICT_TIMEOUT_MS = 180000;

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
let pendingMessageId: number | null = null;

export const getSocket = (): Socket<ServerToClientEvents, ClientToServerEvents> => {
    if (!socket) {
        socket = io(SOCKET_URL || undefined, {
            autoConnect: false,
            transports: ['websocket'],
            reconnection: true,
            reconnectionAttempts: Infinity,
        });

        // Reconnect tạo sid mới, backend cần biết tin đang chờ duyệt thuộc về ai.
        socket.on('connect', () => {
            if (pendingMessageId !== null) {
                socket?.emit('resume', { message_id: pendingMessageId });
            }
        });
    }

    return socket;
};

interface SendMessagePayload {
    message: string;
    message_id?: number | null;
    stage?: Stage;
}

export const sendMessage = (payload: SendMessagePayload): Promise<number | null> => {
    const connection = getSocket();

    if (!connection.connected) {
        connection.connect();
    }

    const data = {
        message: payload.message,
        message_id: payload.message_id ?? null,
        stage: payload.stage,
        type: 'tich-xanh' as const,
    };

    return new Promise((resolve) => {
        let isSettled = false;

        const finish = (messageId: number | null) => {
            if (isSettled) {
                return;
            }

            isSettled = true;
            clearTimeout(timer);
            if (messageId !== null) {
                pendingMessageId = messageId;
            }
            resolve(messageId);
        };

        const timer = setTimeout(() => finish(null), SEND_TIMEOUT_MS);

        try {
            connection.emit('send_message', data, (response) => {
                if (!response?.success) {
                    finish(null);
                    return;
                }

                finish(response.message_id ?? null);
            });
        } catch {
            finish(null);
        }
    });
};
