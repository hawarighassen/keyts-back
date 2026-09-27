import { IsString, IsOptional, IsArray, IsIn } from 'class-validator';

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
  @IsString()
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
  @IsString()
  codeUrl?: string;

  @IsOptional()
  @IsString()
  instructionsUrl?: string;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';
}
