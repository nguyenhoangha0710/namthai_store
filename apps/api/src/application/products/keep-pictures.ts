import { createHash } from 'node:crypto';
import { CatalogNotFoundError } from '../../modules/catalog/application/product-editor';
import { type Picture, readPicture } from '../../modules/catalog/domain/picture';
import type { UnitOfWork } from './ports/unit-of-work';

// A picture is named after its content, so a name always shows the same picture (CAT-Q19).
export class KeepPictures {
  constructor(private readonly unitOfWork: UnitOfWork) {}

  async add(bytes: Buffer): Promise<string> {
    const picture = readPicture(bytes);
    const hash = createHash('sha256').update(bytes).digest('hex');
    await this.unitOfWork.write(({ pictures }) => pictures.add(hash, picture));
    return hash;
  }

  async get(hash: string): Promise<Picture> {
    const picture = await this.unitOfWork.read(({ pictures }) => pictures.find(hash));
    if (!picture) throw new CatalogNotFoundError();
    return picture;
  }
}
