import { ChatMessage } from '../entities/ChatMessage';
import { ChatRepository } from '../repository/ChatRepository';

export class SubscribeMessagesUseCase {
  constructor(private readonly repository: ChatRepository) {}

  execute(
    groupId: string,
    onMessages: (messages: ChatMessage[]) => void,
    onError: (message: string) => void,
  ): () => void {
    return this.repository.subscribeMessages(groupId, onMessages, onError);
  }
}
