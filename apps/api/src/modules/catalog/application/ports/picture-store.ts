import type { Picture } from '../../domain/picture';

export interface PictureStore {
  find(hash: string): Promise<Picture | null>;

  /** Keeps one copy when the same picture comes again. */
  add(hash: string, picture: Picture): Promise<void>;
}
