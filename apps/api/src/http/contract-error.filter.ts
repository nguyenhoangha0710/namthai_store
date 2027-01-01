import { type ArgumentsHost, Catch, HttpException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { ServerResponse } from 'node:http';
import { ApiError, badRequest } from './api-error';

// Body errors come from Nest and its JSON parser with their own shapes. Map them to the contract.
@Catch()
export class ContractErrorFilter extends BaseExceptionFilter {
  override catch(error: unknown, host: ArgumentsHost): void {
    if (error instanceof ApiError) {
      const response = host.switchToHttp().getResponse<ServerResponse>();
      for (const [name, value] of Object.entries(error.headers)) response.setHeader(name, value);
      return super.catch(error, host);
    }
    switch (statusOf(error)) {
      case 400:
      case 413:
        return super.catch(badRequest(), host);
      case 415: {
        // The contract defines 415 without a body.
        const response = host.switchToHttp().getResponse<ServerResponse>();
        response.statusCode = 415;
        response.end();
        return;
      }
      default:
        super.catch(error, host);
    }
  }
}

function statusOf(error: unknown): unknown {
  if (error instanceof HttpException) return error.getStatus();
  return (error as { statusCode?: unknown } | null)?.statusCode;
}
