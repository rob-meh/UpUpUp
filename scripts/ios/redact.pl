#!/usr/bin/env perl
# Reads xcodebuild's log and prints its error lines for a public log. The log names the account
# holder, so each word is printed only if it is known to be safe, and every other word becomes
# [redacted]. Nothing has to recognise a name for it to be removed.
#
# Two kinds of name would get through: one written all in lowercase, and one that is also a word
# on the list below. So keep words that are people's names off that list.
# upload.sh checks APPLE_TEAM_ID, ASC_KEY_ID and ASC_ISSUER_ID before running this.
use strict;
use warnings;
use utf8;
use Encode qw(decode);
binmode STDOUT, ':encoding(UTF-8)';

my $bundle = 'com.partydadindustries.upupup';

# Words that Apple's messages write with a capital
my %apple = map { $_ => 1 } qw(
  API Access Account Accounts Add Admin Agreement Agreements App Apple Application Apps Archive
  Asset Authentication Available Binary Build Bundle Cannot Certificate Certificates Check Cloud
  Code Communication Connect ContentDelivery Contract Could Credentials Developer Development
  Distribution Domain Download Downloading Ensure Error ERROR EXPORT Export FAILED Failed Found
  ID Identifier Identifiers Info Info.plist Information Invalid Key Keys License Missing Multiple
  No Operation PLA Paid Permission Please Process Profile Profiles Program Provisioning Record
  Redundant Request SDK Server Service Session Sign Signature Signing Store Symbols Team
  TestFlight The This Unable Underlying Up UpUpUp Update Upload Use UserInfo Validation Verify
  Version Xcode Your
);

# The words that may be printed, besides those
my $safe = qr{^(?:
    [a-z]+(?:['’-][a-z]+)*                             # all lowercase
  | iOS | exportArchive
  | \d{1,5}(?:\.\d+)*                                  # a short number or a version
  | ITMS-\d+ | [A-Z]+(?:[._][A-Z]+)+                   # error codes
  | (?:NS|IDE|DVT)\w*(?:Domain|Description|Reason|Error|Suggestion)
)$}x;

# A word keeps its inner dots, apostrophes and hyphens, so that no part of a name is judged alone
my $letters = qr/[\p{L}\p{M}\p{N}_\x{FFFD}]+/;
my $word = qr/$letters(?:[.'’-]$letters)*/;

while (my $line = <STDIN>) {
  # A byte that isn't valid UTF-8 becomes a replacement character instead of stopping the script
  $_ = decode('UTF-8', $line);
  next unless /error|Error|ITMS-|FAILED/;

  # What has a known shape goes first: our secrets, email addresses and certificate names
  for my $var (qw(APPLE_TEAM_ID ASC_KEY_ID ASC_ISSUER_ID)) { s/\Q$ENV{$var}\E/[redacted]/gi }
  s/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/[redacted]/g;
  s/\b((?:Apple|iPhone|iOS|Mac) (?:Distribution|Development|Developer)|Developer ID \w+):.*/$1: [redacted]/;

  # The bundle ID is public, so it is kept whole
  s/(\Q$bundle\E)|($word)/defined $1 || $apple{$2} || $2 =~ $safe ? $& : '[redacted]'/ge;
  print;
}
