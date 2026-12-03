import { InvalidUsername } from './errors';
import { UserId } from './ids';
import { Profile } from './profile';
import { Username } from './username';

const reason = (input: string) => {
  try {
    Username.create(input);
    return 'ok';
  } catch (e) {
    return (e as InvalidUsername).reason;
  }
};

describe('Username', () => {
  it('SOC-04: only a–z, 0–9, dot and underscore', () => {
    expect(Username.create('minh_hsk').value).toBe('minh_hsk');
    expect(Username.create('lan.toeic9').value).toBe('lan.toeic9');
    expect(reason('minh hsk')).toBe('characters');
    expect(reason('mình')).toBe('characters');
    expect(reason('minh-hsk')).toBe('characters');
  });

  it('SOC-04: stored lower case, so @Minh and @minh are the same name', () => {
    expect(Username.create('Minh_HSK').value).toBe('minh_hsk');
    expect(Username.create('@Minh').equals(Username.create('minh'))).toBe(true);
  });

  it('SOC-04: 3 to 30 characters', () => {
    expect(reason('ab')).toBe('length');
    expect(reason('abc')).toBe('ok');
    expect(reason('a'.repeat(30))).toBe('ok');
    expect(reason('a'.repeat(31))).toBe('length');
  });

  it('SOC-04: no dot at the start or end, and no two dots in a row', () => {
    expect(reason('.minh')).toBe('dots');
    expect(reason('minh.')).toBe('dots');
    expect(reason('min..h')).toBe('dots');
    expect(reason('mi.n.h')).toBe('ok');
  });
});

describe('Profile', () => {
  const user = UserId('11111111-1111-4111-8111-111111111111');

  it('SOC-03: choosing a username creates the profile', () => {
    const profile = Profile.choose(user, Username.create('minh_hsk'));
    expect(profile.username.value).toBe('minh_hsk');
    expect(profile.pullEvents()).toEqual([
      { type: 'UsernameChosen', userId: user, username: 'minh_hsk' },
    ]);
  });

  it('SOC-04: the username can be changed at any time', () => {
    const profile = Profile.choose(user, Username.create('minh_hsk'));
    profile.pullEvents();
    profile.changeUsername(Username.create('minh.toeic'));
    expect(profile.username.value).toBe('minh.toeic');
    expect(profile.pullEvents()).toEqual([
      {
        type: 'UsernameChanged',
        userId: user,
        from: 'minh_hsk',
        to: 'minh.toeic',
      },
    ]);
    profile.changeUsername(Username.create('Minh.Toeic'));
    expect(profile.pullEvents()).toEqual([]);
  });
});
