import { Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { ServiceUnavailableError } from '../../application/ports/service-unavailable';

const logger = new Logger('IdentityStorage');

export function toServiceUnavailable(error: unknown): ServiceUnavailableError {
  // A failed query carries emails and hashes, so log only its code.
  const reason = error instanceof QueryFailedError ? driverError(error).code : String(error);
  logger.error(`Identity storage failed (${reason})`);
  return new ServiceUnavailableError();
}

export function driverError(error: unknown): { code?: string; constraint?: string } {
  const source: unknown = error instanceof QueryFailedError ? error.driverError : error;
  return typeof source === 'object' && source !== null ? source : {};
}
