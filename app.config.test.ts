import { getConfig } from 'expo/config';

import appJson from './app.json';

const load = () => getConfig(__dirname, { skipSDKVersionRequirement: true }).exp;

describe('app.config.js', () => {
  const env = process.env;

  beforeEach(() => {
    process.env = { ...env };
    delete process.env.APP_BUILD;
    delete process.env.BUILD_NUMBER;
  });

  afterAll(() => {
    process.env = env;
  });

  it('leaves app.json as it is for Expo Go and publishing', () => {
    const config = load();

    expect(config).toMatchObject(appJson.expo);
    expect(config.updates).toEqual(appJson.expo.updates);
    expect(config.ios).toEqual(appJson.expo.ios);
  });

  it('turns updates off and sets the build number for TestFlight', () => {
    process.env.APP_BUILD = 'testflight';
    process.env.BUILD_NUMBER = '12.1';

    const config = load();

    expect(config.updates).toEqual({ ...appJson.expo.updates, enabled: false });
    expect(config.ios).toEqual({ ...appJson.expo.ios, buildNumber: '12.1' });
    expect(config.runtimeVersion).toEqual(appJson.expo.runtimeVersion);
  });

  it('stops a TestFlight build that has no build number', () => {
    process.env.APP_BUILD = 'testflight';

    expect(load).toThrow('BUILD_NUMBER');
  });
});
