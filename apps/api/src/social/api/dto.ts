import { IsString, MaxLength } from 'class-validator';

// Request shapes only. SOC-04 (characters, length, dots) lives in the Username value object.

export class UsernameDto {
  @IsString()
  @MaxLength(200)
  username!: string;
}
