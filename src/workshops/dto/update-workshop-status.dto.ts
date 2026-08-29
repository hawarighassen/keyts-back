import { IsIn, IsNotEmpty } from 'class-validator';

export class UpdateWorkshopStatusDto {
  @IsNotEmpty()
  @IsIn(['pending', 'contacted', 'completed', 'cancelled'])
  status: string;
}
