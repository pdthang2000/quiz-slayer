import { Controller, Get } from '@nestjs/common';
import { Public } from './identity/api/public.decorator';

@Public()
@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok' };
  }
}
