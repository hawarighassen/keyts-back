import { IsString, IsIn } from 'class-validator';

export class UpdateProjectStatusDto {
  @IsString()
  @IsIn(['draft', 'published'])
  status: 'draft' | 'published';
}
