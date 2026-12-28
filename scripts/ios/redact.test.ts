import { execFileSync } from 'node:child_process';
import path from 'node:path';

const env = {
  ...process.env,
  APPLE_TEAM_ID: 'ABCDE12345',
  ASC_KEY_ID: 'KEY123ABC',
  ASC_ISSUER_ID: '11111111-2222-3333-4444-555555555555',
};

const run = (input: string | Buffer) =>
  execFileSync('perl', [path.join(__dirname, 'redact.pl')], { input, env, encoding: 'utf8' });

const redact = (...lines: string[]) => run(lines.join('\n') + '\n');

// All names and IDs here are made up
describe('redact.pl', () => {
  it.each([
    'Failed to Use Accounts',
    'Error Downloading App Information',
    'Unable to process request - PLA Update available',
    'App Store Connect Operation Error',
    'No Team Found in Archive',
    'Invalid Provisioning Profile Signature',
    'Cloud signing permission error',
    "No profiles for 'com.partydadindustries.upupup' were found",
    'Unable to authenticate with App Store Connect',
    'No signing certificate "iOS Distribution" found',
    'The bundle version must be higher than the previously uploaded version.',
    "The device couldn't be read",
  ])('keeps Apple’s message: %s', (message) => {
    const lines = [
      `error: exportArchive ${message}`,
      `Error Domain=IDEDistributionErrorDomain Code=-1 "${message}" UserInfo={NSLocalizedDescription=${message}}`,
    ];

    expect(redact(...lines)).toBe(lines.join('\n') + '\n');
  });

  it('keeps error codes', () => {
    const line =
      'error: ITMS-90186 ENTITY_ERROR.ATTRIBUTE.INVALID FORBIDDEN.REQUIRED_AGREEMENTS_MISSING_OR_EXPIRED 409 27.1';

    expect(redact(line)).toBe(line + '\n');
  });

  it.each([
    'access for “Jane Q Doe” is required. Add an account in the Accounts settings',
    "No Accounts with App Store Connect Access for team 'Jane Q Doe'",
    'access for ‘Jane Q Doe’ is required',
    'access for "Jane Q Doe" is required',
    'NSLocalizedDescription="No access for \\"Jane Q Doe\\" here"',
    "no access for 'Jane O'Doe'",
    'no access for “Jane Q Doe',
    'Provisioning failed for Jane Q Doe (ABCDE12345)',
    'Jane Q Doe (Individual) has no profile',
    'iPhone Distribution: Jane Q Doe (ABCDE12345) not found',
    'Apple Development: jane doe (ABCDE12345) not found',
    'teamName=Jane Q Doe',
    'Code=0 "Jane Q Doe has no access"',
    'Team Jane Q Doe is not enrolled',
    'Jane Q Doe must accept the latest agreement',
    '"title" : "Jane Q Doe",',
    'note: team “Jane Q Doe”: denied',
    'Jane has no access',
    'JANE Q DOE has no access',
  ])('removes the name from: %s', (text) => {
    const out = redact(`error: ${text}`);

    expect(out).not.toMatch(/Jane|Doe|jane|doe|JANE|DOE|\bQ\b/);
    expect(out).toContain('error: ');
  });

  it.each(["D'angelo", 'D’angelo', 'Doe-smith', 'Jose\u0301', 'Rene\u0301e', 'Zoë', '王小明'])(
    'removes every part of the name: %s',
    (name) => {
      expect(redact(`error: for ${name} here`)).toBe('error: for [redacted] here\n');
    },
  );

  it('removes IDs and email addresses', () => {
    const out = redact(
      'error: key KEY123ABC issuer 11111111-2222-3333-4444-555555555555 team ABCDE12345 jane.doe+x@example.co.uk ZZZZZ99999',
    );

    expect(out).toBe(
      'error: key [redacted] issuer [redacted] team [redacted] [redacted] [redacted]\n',
    );
  });

  it('carries on past a byte that is not valid UTF-8', () => {
    const out = run(
      Buffer.concat([
        Buffer.from('error: bad '),
        Buffer.from([0xff, 0xc3]),
        Buffer.from(' access for Jane'),
        Buffer.from([0xfe]),
        Buffer.from(' next\n'),
      ]),
    );

    expect(out).toBe('error: bad [redacted] access for [redacted] next\n');
  });

  it('prints only error lines', () => {
    expect(redact('Signing Identity: "Apple Distribution: Jane Q Doe (ABCDE12345)"')).toBe('');
  });
});
