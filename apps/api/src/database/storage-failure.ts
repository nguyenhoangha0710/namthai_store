import { Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { ServiceUnavailableError } from '../shared/service-unavailable';

const logger = new Logger('Storage');

export function toServiceUnavailable(error: unknown): ServiceUnavailableError {
  // A failed query carries personal data, so log only its code.
  const reason = error instanceof QueryFailedError ? driverError(error).code : String(error);
  logger.error(`Storage failed (${reason})`);
  return new ServiceUnavailableError();
}

export function driverError(error: unknown): { code?: string; constraint?: string } {
  const source: unknown = error instanceof QueryFailedError ? error.driverError : error;
  return typeof source === 'object' && source !== null ? source : {};
}
