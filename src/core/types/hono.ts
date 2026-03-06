import 'hono';
import type { JwtPayload } from '../security/jwt';

declare module 'hono' {
  interface ContextVariableMap {
    requestId: string;
    jwtPayload: JwtPayload;
  }
}

export {};
