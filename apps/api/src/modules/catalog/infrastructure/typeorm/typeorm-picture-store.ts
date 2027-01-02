import type { EntityManager } from 'typeorm';
import type { PictureStore } from '../../application/ports/picture-store';
import type { Picture, PictureType } from '../../domain/picture';

type PictureRow = { readonly media_type: PictureType; readonly bytes: Buffer };

export class TypeOrmPictureStore implements PictureStore {
  constructor(private readonly manager: EntityManager) {}

  async find(hash: string): Promise<Picture | null> {
    const [row] = await this.manager.query<PictureRow[]>(
      'SELECT media_type, bytes FROM pictures WHERE hash = $1',
      [hash],
    );
    return row ? { mediaType: row.media_type, bytes: row.bytes } : null;
  }

  async add(hash: string, { mediaType, bytes }: Picture): Promise<void> {
    await this.manager.query(
      `INSERT INTO pictures (hash, media_type, bytes) VALUES ($1, $2, $3)
       ON CONFLICT (hash) DO NOTHING`,
      [hash, mediaType, bytes],
    );
  }
}
