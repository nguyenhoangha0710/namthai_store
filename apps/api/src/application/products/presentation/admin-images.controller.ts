import { Body, Controller, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import { invalidInput } from '../../../http/api-error';
import { AdminGuard } from '../../../modules/identity/presentation/admin.guard';
import { KeepPictures } from '../keep-pictures';
import { ProductErrors } from './product-errors';

@Controller('api/v1/admin/images')
@UseGuards(AdminGuard)
@UseInterceptors(ProductErrors)
export class AdminImagesController {
  constructor(private readonly pictures: KeepPictures) {}

  // Without a body there is nothing to parse, so Nest does not pass a Buffer.
  @Post()
  async upload(@Body() body: unknown) {
    if (!Buffer.isBuffer(body)) throw invalidInput('image');
    return { imageRef: `/images/uploads/${await this.pictures.add(body)}` };
  }
}
