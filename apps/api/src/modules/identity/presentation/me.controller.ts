import { Controller, Get, Header, UseGuards } from '@nestjs/common';
import type { Identity } from '../application/authenticate';
import type { Account } from '../domain/account';
import { AccessGuard, CurrentIdentity } from './access.guard';

@Controller('api/v1/me')
export class MeController {
  @Get()
  @UseGuards(AccessGuard)
  @Header('Cache-Control', 'no-store')
  me(@CurrentIdentity() { accountId, email, role }: Identity): Account {
    return { accountId, email, role };
  }
}
