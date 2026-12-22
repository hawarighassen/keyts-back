import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN']);

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    if (!ADMIN_ROLES.has(user.role)) {
      throw new ForbiddenException('Admin access required');
    }

    return true;
  }
}
