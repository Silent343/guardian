export type MediaType = 'PHOTO' | 'AUDIO';

export interface MediaFile {
  mediaId: string;
  deviceId: string;
  mediaType: MediaType;
  contentType: string;
  sizeBytes: number;
  downloadUrl: string;
  capturedAt: string;
  expiresAt: string;
}
