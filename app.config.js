// The config is in app.json. This changes it only for the TestFlight build, which sets
// APP_BUILD=testflight. Expo Go, previews and publishing get app.json as it is.
module.exports = ({ config }) => {
  if (process.env.APP_BUILD !== 'testflight') return config;

  const buildNumber = process.env.BUILD_NUMBER;
  if (!buildNumber) throw new Error('A TestFlight build needs BUILD_NUMBER');

  return {
    ...config,
    ios: { ...config.ios, buildNumber },
    // The real app gets no over-the-air updates: a new version is a new build. With the
    // `sdkVersion` runtime policy, an update could need native code the build doesn't have
    updates: { ...config.updates, enabled: false },
  };
};
