import { Controller, Get } from '@nestjs/common';
import { Public } from '../src/common/decorators/public.decorator.js';
import { RequirePermission } from '../src/modules/authorization/decorators/require-permission.decorator.js';
import { Permission } from '../src/modules/authorization/permission.enum.js';
import { ACCESS_ROUTE, AccessPath } from './access.constants.js';

@Controller(ACCESS_ROUTE)
export class AccessController {
  @Public()
  @Get(AccessPath.Public)
  reachPublic(): void {}

  @RequirePermission(Permission.TransportsRead)
  @Get(AccessPath.Readable)
  reachReadable(): void {}

  @RequirePermission(Permission.TransportsUpdateStatus)
  @Get(AccessPath.AdminOnly)
  reachAdminOnly(): void {}

  @Get(AccessPath.Undeclared)
  reachUndeclared(): void {}
}
