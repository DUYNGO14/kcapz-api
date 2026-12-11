import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

type ErrorDetails = { field: string; reason: string }[];

const STATUS_CODES: Record<number, string | undefined> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'RESOURCE_NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const requestId = request.get('x-request-id') ?? 'unavailable';
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const isServerError = status >= HttpStatus.INTERNAL_SERVER_ERROR;
    const code = this.getSafeCode(exception, status);
    const details = this.getSafeDetails(exception);

    if (isServerError) {
      this.logger.error(`Request ${requestId} failed with status ${status}`);
    }

    response.status(status).json({
      error: {
        code,
        message: isServerError
          ? 'Internal server error'
          : this.getSafeMessage(exception, status),
        ...(details.length > 0 ? { details } : {}),
      },
      requestId,
    });
  }

  private getSafeDetails(exception: unknown): ErrorDetails {
    if (!(exception instanceof HttpException)) return [];
    const body: unknown = exception.getResponse();
    if (
      typeof body !== 'object' ||
      body === null ||
      !('code' in body) ||
      body.code !== 'VALIDATION_ERROR' ||
      !('details' in body)
    )
      return [];
    const candidate = body.details;
    if (!Array.isArray(candidate)) return [];
    return candidate.filter(
      (item): item is { field: string; reason: string } =>
        typeof item === 'object' &&
        item !== null &&
        'field' in item &&
        typeof item.field === 'string' &&
        'reason' in item &&
        typeof item.reason === 'string',
    );
  }

  private getSafeCode(exception: unknown, status: number): string {
    if (exception instanceof HttpException) {
      const body: unknown = exception.getResponse();
      if (typeof body === 'object' && body !== null && 'code' in body) {
        const code = body.code;
        if (typeof code === 'string' && /^[A-Z_]+$/.test(code)) return code;
      }
    }
    return (
      STATUS_CODES[status] ??
      (status >= HttpStatus.INTERNAL_SERVER_ERROR
        ? 'INTERNAL_ERROR'
        : 'HTTP_ERROR')
    );
  }

  private getSafeMessage(exception: unknown, status: number): string {
    if (exception instanceof HttpException) {
      const body: unknown = exception.getResponse();
      if (
        typeof body === 'object' &&
        body !== null &&
        'code' in body &&
        body.code === 'VALIDATION_ERROR'
      ) {
        return 'Invalid input';
      }
    }
    if (status === HttpStatus.TOO_MANY_REQUESTS) return 'Too many requests';
    if (status === HttpStatus.NOT_FOUND) return 'Resource not found';
    if (status === HttpStatus.SERVICE_UNAVAILABLE) return 'Service unavailable';
    if (status === HttpStatus.BAD_REQUEST) return 'Invalid request';
    if (status === HttpStatus.UNAUTHORIZED) return 'Unauthorized';
    if (status === HttpStatus.FORBIDDEN) return 'Forbidden';
    if (status === HttpStatus.CONFLICT) return 'Conflict';
    return 'Request failed';
  }
}
