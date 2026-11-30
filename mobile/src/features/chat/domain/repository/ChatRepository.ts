import { Result } from '@core/errors/AppError';
import { ChatMessage } from '../entities/ChatMessage';

export interface ChatRepository {
  subscribeMessages(
    groupId: string,
    onMessages: (messages: ChatMessage[]) => void,
    onError: (message: string) => void,
  ): () => void;
  sendMessage(groupId: string, plaintext: string): Promise<Result<void>>;
}
