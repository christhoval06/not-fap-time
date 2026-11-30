export interface ChatMessage {
  id: string;
  senderId: string;
  senderHandle: string;
  text: string;
  isMine: boolean;
  isEncryptedFallback: boolean;
  createdAt: Date;
}
