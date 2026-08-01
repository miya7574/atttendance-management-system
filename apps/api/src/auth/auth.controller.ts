import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './current-user.decorator';
import type { AuthUser } from './auth-user';

@ApiTags('auth')
@ApiBearerAuth()
@Controller('me')
export class AuthController {
  @Get()
  getCurrentUser(@CurrentUser() user: AuthUser) {
    return {
      id: user.userProfileId,
      employeeId: user.employeeId,
      email: user.email,
      role: user.role,
    };
  }
}
