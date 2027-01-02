import { Controller, Get, Param, Res, StreamableFile, UseInterceptors } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { KeepPictures } from '../keep-pictures';
import { ProductErrors } from './product-errors';

@Controller('images/uploads')
@UseInterceptors(ProductErrors)
export class UploadedImagesController {
  constructor(private readonly pictures: KeepPictures) {}

  @Get(':hash')
  async get(@Param('hash') hash: string, @Res({ passthrough: true }) response: ServerResponse) {
    const { mediaType, bytes } = await this.pictures.get(hash);
    // Set only now, so that browsers never keep a refusal for a year.
    response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(bytes, { type: mediaType, length: bytes.length });
  }
}
