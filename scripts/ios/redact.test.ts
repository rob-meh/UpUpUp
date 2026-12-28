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
    'error: exportArchive App Store Connect access for “Jane Q Doe” is required. Add an account in the Accounts settings',
    "error: exportArchive: No Accounts with App Store Connect Access for team 'Jane Q Doe'",
    'error: access for ‘Jane Q Doe’ is required',
    'error: access for "Jane Q Doe" is required',
    'Error Domain=X UserInfo={NSLocalizedDescription="No access for \\"Jane Q Doe\\" here"}',
    "error: no access for 'Jane O'Doe'",
    'error: no access for “Jane Q Doe',
    'error: Provisioning failed for Jane Q Doe (ABCDE12345)',
    'error: Jane Q Doe (Individual) has no profile',
    'Error: iPhone Distribution: Jane Q Doe (ABCDE12345) not found',
    'error: teamName=Jane Q Doe',
  ])('removes the name from: %s', (line) => {
    const out = redact(line);

    expect(out).not.toMatch(/Jane|Doe/);
    expect(out).toMatch(/error/i);
  });

  it('removes a quoted name where another line has it without quotes', () => {
    const out = redact('note: access for “Jane Q Doe”', 'error: Jane Q Doe has no access');

    expect(out).toBe('error: [redacted] has no access\n');
  });

  it('removes IDs and email addresses', () => {
    const out = redact(
      'error: key KEY123ABC issuer 11111111-2222-3333-4444-555555555555 team ABCDE12345 jane.doe+x@example.co.uk',
    );

    expect(out).toBe('error: key [redacted] issuer [redacted] team [redacted] [redacted]\n');
  });

  it('keeps what explains a failure', () => {
    const lines = [
      "error: exportArchive No profiles for 'com.partydadindustries.upupup' were found",
      'error: No signing certificate "iOS Distribution" found',
      'error: exportArchive Cloud signing permission error',
      "error: The device couldn't be read and the team's profile wasn't made",
    ];

    expect(redact(...lines)).toBe(lines.join('\n') + '\n');
  });

  it('keeps an unquoted copy of a long quoted message', () => {
    const message = 'The bundle version must be higher than the previously uploaded version.';

    const out = redact(`Error Code=-19232 "${message}"`, `error: exportArchive ${message}`);

    expect(out).toContain(`error: exportArchive ${message}`);
  });

  it.each([
    'Cloud signing permission error',
    "No profiles for 'com.partydadindustries.upupup' were found",
    'Unable to authenticate with App Store Connect',
  ])('keeps Apple’s message when the log also has it after Code=: %s', (message) => {
    const lines = [
      `error: exportArchive ${message}`,
      `Error Domain=X Code=-19232 "${message}" UserInfo={NSLocalizedDescription=${message}}`,
    ];

    const out = redact(...lines);

    expect(out).toContain(lines[0]);
    expect(out).toContain(`UserInfo={NSLocalizedDescription=${message}}`);
  });

  it.each(["'Jane Q Doe'", '“Jane Q Doe”', '\\"Jane Q Doe\\"'])(
    'removes a name quoted inside a Code= message: %s',
    (quoted) => {
      const out = redact(
        `Error Domain=X Code=0 "No access for team ${quoted}"`,
        'error: Jane Q Doe has no access',
      );

      expect(out).not.toMatch(/Jane|Doe/);
    },
  );

  it.each(['Jane Q Doe has no access', 'Team Jane Q Doe is not enrolled'])(
    'removes a Code= message with an unquoted name in it: %s',
    (message) => {
      const out = redact(`Error Domain=X Code=0 "${message}"`, `error: exportArchive ${message}`);

      expect(out).not.toMatch(/Jane|Doe/);
    },
  );

  it('does not treat JSON keys as names', () => {
    const out = redact(
      '    "title" : "Jane Q Doe",',
      '{"detail": "x", "status": "409"}',
      'error: title detail status for Jane Q Doe',
    );

    expect(out).toBe('error: title detail status for [redacted]\n');
  });

  it('still learns a quoted name that a colon follows', () => {
    const out = redact('note: team “Jane Q Doe”: denied', 'error: Jane Q Doe was denied');

    expect(out).toBe('error: [redacted] was denied\n');
  });

  it('carries on past a byte that is not valid UTF-8', () => {
    const out = run(
      Buffer.concat([
        Buffer.from('error: bad '),
        Buffer.from([0xff, 0xc3]),
        Buffer.from(' access for “Jane Q Doe”\nerror: Jane Q Doe'),
        Buffer.from([0xfe]),
        Buffer.from(' next\n'),
      ]),
    );

    expect(out).not.toMatch(/Jane|Doe/);
    expect(out).toContain('error: bad \uFFFD\uFFFD access for “[redacted]”');
    expect(out).toContain('error: [redacted]\uFFFD next');
  });

  it('prints only error lines', () => {
    expect(redact('Signing Identity: "Apple Distribution: Jane Q Doe (ABCDE12345)"')).toBe('');
  });
});
