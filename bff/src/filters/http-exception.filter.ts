import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    let body: Record<string, unknown>;

    if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      body = {
        statusCode: status,
        ...(exceptionResponse as Record<string, unknown>),
      };
    } else {
      body = {
        statusCode: status,
        error: HttpStatus[status] ?? 'ERROR',
        message: exceptionResponse,
      };
    }

    response.status(status).json(body);
  }
}
