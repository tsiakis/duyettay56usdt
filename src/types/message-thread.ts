export interface MessageThread {
    messageId: number | null;
    messageContent: string | null;
}

export type SetMessageThread = (thread: MessageThread) => void;
