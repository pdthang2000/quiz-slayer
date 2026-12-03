import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import {
  ChangeUsername,
  ChooseUsername,
  GetMyProfile,
} from '@quizslayer/application/social/username-commands';
import { UserId } from '@quizslayer/domain/social/ids';
import { CurrentUser } from '../../shared/api/current-user.decorator';
import { IfMatchVersion } from '../../shared/api/if-match-version.decorator';
import { UsernameDto } from './dto';

/** The signed-in user's own profile (SOC-03, SOC-04). */
@Controller('me')
export class MyProfileController {
  constructor(
    private readonly getMyProfile: GetMyProfile,
    private readonly chooseUsername: ChooseUsername,
    private readonly changeUsername: ChangeUsername,
  ) {}

  /** SOC-04: `username: null` → the app shows "Choose a username" (W11) first. */
  @Get()
  async me(@CurrentUser() user: string) {
    const profile = await this.getMyProfile.execute({ userId: UserId(user) });
    return {
      username: profile?.username ?? null,
      version: profile?.version ?? null,
    };
  }

  /** SOC-03, SOC-04: the first username. */
  @Post('username')
  choose(@CurrentUser() user: string, @Body() body: UsernameDto) {
    return this.chooseUsername.execute({
      userId: UserId(user),
      username: body.username,
    });
  }

  /** SOC-04: change it any time; If-Match is the version the screen showed. */
  @Patch('username')
  change(
    @CurrentUser() user: string,
    @Body() body: UsernameDto,
    @IfMatchVersion() version: number,
  ) {
    return this.changeUsername.execute({
      userId: UserId(user),
      username: body.username,
      version,
    });
  }
}
