import { addDoc, collection, doc, getDoc, getFirestore, onSnapshot, orderBy, query } from "@react-native-firebase/firestore";
import { E2ECryptoService, LEGACY_KEY_VERSION } from "@core/crypto/E2ECryptoService";
import { AppError, err, ok, Result } from "@core/errors/AppError";
import { AuthRepository } from "@features/auth/domain/repository/AuthRepository";
import { ChatMessage } from "@features/chat/domain/entities/ChatMessage";
import { ChatRepository } from "@features/chat/domain/repository/ChatRepository";

export class FirebaseChatRepository implements ChatRepository {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly cryptoService: E2ECryptoService,
  ) {}

  subscribeMessages(
    groupId: string,
    onMessages: (messages: ChatMessage[]) => void,
    onError: (message: string) => void,
  ): () => void {
    let active = true;
    let unsubscribeSnapshot: (() => void) | null = null;

    const start = async () => {
      const authResult = await this.authRepository.ensureSignedIn();
      if (!active) {
        return;
      }
      if (!authResult.ok) {
        onError(authResult.error.message);
        return;
      }

      const currentUid = authResult.data;
      const db = getFirestore();
      const messagesRef = collection(db, "groups", groupId, "messages");
      const messagesQuery = query(messagesRef, orderBy("createdAtMs", "asc"));

      unsubscribeSnapshot = onSnapshot(
        messagesQuery,
        (snapshot) => {
          void Promise.all(
            snapshot.docs.map(async (docSnap) => {
              const raw = docSnap.data();
              const senderId = typeof raw.senderId === "string" ? raw.senderId : "";
              const senderHandle =
                typeof raw.senderHandle === "string"
                  ? raw.senderHandle
                  : `Vanguard-${senderId.slice(0, 4).toUpperCase()}`;
              const ciphertext = typeof raw.ciphertext === "string" ? raw.ciphertext : "";
              const createdAtMs = typeof raw.createdAtMs === "number" ? raw.createdAtMs : Date.now();

              // Messages written before key sharing have no keyVersion.
              const keyVersion =
                typeof raw.keyVersion === "number" ? raw.keyVersion : LEGACY_KEY_VERSION;

              const decrypted = await this.cryptoService.decrypt(groupId, keyVersion, ciphertext);

              return {
                id: docSnap.id,
                senderId,
                senderHandle,
                text: decrypted.ok ? decrypted.data : "",
                isMine: senderId === currentUid,
                isEncryptedFallback: !decrypted.ok,
                createdAt: new Date(createdAtMs),
              } satisfies ChatMessage;
            }),
          ).then((parsed) => {
            if (active) {
              onMessages(parsed);
            }
          });
        },
        (error) => {
          console.error("[FirebaseChatRepository] onSnapshot:", error);
          if (active) {
            onError("Could not load messages");
          }
        },
      );
    };

    void start();

    return () => {
      active = false;
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
      }
    };
  }

  async sendMessage(groupId: string, plaintext: string): Promise<Result<void>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    const db = getFirestore();
    let keyVersion: number;
    try {
      const groupSnap = await getDoc(doc(db, "groups", groupId));
      const raw = groupSnap.data();
      keyVersion = typeof raw?.keyVersion === "number" ? raw.keyVersion : 1;
    } catch (error) {
      return err(new AppError("NETWORK_ERROR", "Could not send message", error));
    }

    const encrypted = await this.cryptoService.encrypt(groupId, keyVersion, plaintext);
    if (!encrypted.ok) {
      return encrypted;
    }

    try {
      const uid = authResult.data;
      await addDoc(collection(db, "groups", groupId, "messages"), {
        senderId: uid,
        senderHandle: `Vanguard-${uid.slice(0, 4).toUpperCase()}`,
        ciphertext: encrypted.data,
        keyVersion,
        createdAtMs: Date.now(),
      });
      return ok(undefined);
    } catch (error) {
      console.error("[FirebaseChatRepository] sendMessage:", error);
      return err(new AppError("NETWORK_ERROR", "Could not send message", error));
    }
  }
}
