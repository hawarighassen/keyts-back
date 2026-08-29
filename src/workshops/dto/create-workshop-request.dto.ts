import { IsString, IsEmail, IsOptional, IsArray, IsIn } from 'class-validator';

export class CreateWorkshopRequestDto {
  @IsString()
  contactName: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  organizationType?: string;

  @IsArray()
  @IsString({ each: true })
  interestedIn: string[];

  @IsString()
  groupSizeAge: string;

  @IsOptional()
  @IsString()
  preferredDate?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsIn(['pending', 'contacted', 'completed', 'cancelled'])
  status?: string;
}
