import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator.js';
import { ERROR_MESSAGES } from '../../../common/errors/error-messages.js';
import { PERMISSION_KEY } from '../decorators/require-permission.decorator.js';
import type { Permission } from '../permission.enum.js';
import { permissionsOf, rolesGranting } from '../role-permissions.js';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets)) {
      return true;
    }
    const permission = this.reflector.getAllAndOverride<Permission | undefined>(
      PERMISSION_KEY,
      targets,
    );
    const role = context.switchToHttp().getRequest<Request>().user?.role;
    if (permission && role && permissionsOf(role).includes(permission)) {
      return true;
    }
    throw new ForbiddenException(
      ERROR_MESSAGES.forbidden(permission ? rolesGranting(permission) : []),
    );
  }
}
