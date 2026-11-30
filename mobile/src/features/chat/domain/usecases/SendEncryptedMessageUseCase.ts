import { AppError, err, Result } from '@core/errors/AppError';
import { ChatRepository } from '../repository/ChatRepository';

export class SendEncryptedMessageUseCase {
  constructor(private readonly repository: ChatRepository) {}

  execute(groupId: string, text: string): Promise<Result<void>> {
    const trimmed = text.trim();
    if (!trimmed) {
      return Promise.resolve(
        err(new AppError('VALIDATION_ERROR', 'Message cannot be empty')),
      );
    }
    return this.repository.sendMessage(groupId, trimmed);
  }
}
