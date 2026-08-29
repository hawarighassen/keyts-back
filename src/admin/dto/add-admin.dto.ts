import { IsEmail, IsString, IsOptional, IsIn } from 'class-validator';

export class AddAdminDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsOptional()
  @IsIn(['ADMIN', 'SUPER_ADMIN'])
  role?: 'ADMIN' | 'SUPER_ADMIN';
}
