import { ok, Result } from '@core/errors/AppError';
import { ChatMessage } from '@features/chat/domain/entities/ChatMessage';
import { ChatRepository } from '@features/chat/domain/repository/ChatRepository';
import { SendEncryptedMessageUseCase } from '@features/chat/domain/usecases/SendEncryptedMessageUseCase';

class InMemoryChatRepository implements ChatRepository {
  public sent: Array<{ groupId: string; plaintext: string }> = [];

  subscribeMessages(
    _groupId: string,
    _onMessages: (messages: ChatMessage[]) => void,
    _onError: (message: string) => void,
  ): () => void {
    return () => {};
  }

  async sendMessage(groupId: string, plaintext: string): Promise<Result<void>> {
    this.sent.push({ groupId, plaintext });
    return ok(undefined);
  }
}

describe('SendEncryptedMessageUseCase', () => {
  it('rejects empty/whitespace messages', async () => {
    const repo = new InMemoryChatRepository();
    const useCase = new SendEncryptedMessageUseCase(repo);

    const result = await useCase.execute('group-1', '   ');
    expect(result.ok).toBe(false);
    expect(repo.sent).toHaveLength(0);
  });

  it('trims and forwards valid messages', async () => {
    const repo = new InMemoryChatRepository();
    const useCase = new SendEncryptedMessageUseCase(repo);

    const result = await useCase.execute('group-1', '  Stay strong  ');
    expect(result.ok).toBe(true);
    expect(repo.sent).toEqual([{ groupId: 'group-1', plaintext: 'Stay strong' }]);
  });
});
