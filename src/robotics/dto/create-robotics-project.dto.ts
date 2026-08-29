import { IsString, IsOptional, IsArray, IsIn, IsUrl } from 'class-validator';

export class CreateRoboticsProjectDto {
  @IsString()
  title: string;

  @IsString()
  level: string;

  @IsString()
  duration: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsUrl()
  imageUrl?: string;

  @IsOptional()
  @IsArray()
  learningObjectives?: string[];

  @IsOptional()
  @IsArray()
  requiredComponents?: string[];

  @IsOptional()
  @IsArray()
  skills?: string[];

  @IsOptional()
  @IsUrl()
  codeUrl?: string;

  @IsOptional()
  @IsUrl()
  instructionsUrl?: string;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';
}
