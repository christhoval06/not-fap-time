import type { LinkPreview } from '../entities/FeedPayload';

export interface LinkPreviewFetcher {
  fetchPreview(
    url: string,
    signal?: AbortSignal,
  ): Promise<LinkPreview | undefined>;
}
