import { IsEmail, IsString } from "class-validator";

export class AddAdminDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;

  @IsString()
  name?: string;
}
