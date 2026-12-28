#!/usr/bin/env perl
# Reads xcodebuild's log and prints its error lines with identities removed, for a public log.
# Quoted text can be anything, the account holder's name included, so it is all removed unless it
# is known to be harmless, and then removed wherever else it appears without quotes.
# upload.sh checks APPLE_TEAM_ID, ASC_KEY_ID and ASC_ISSUER_ID before running this.
use strict;
use warnings;
use utf8;
use Encode qw(decode);
binmode STDOUT, ':encoding(UTF-8)';

my $bundle = 'com.partydadindustries.upupup';
my %harmless = map { $_ => 1 } 'iOS Distribution', 'Apple Distribution', 'iOS App Store', $bundle;

sub harmless {
  my ($text) = @_;
  return $harmless{$text} || $text =~ /^(?:iOS Team (?:Store )?Provisioning Profile: |XC )\Q$bundle\E$/;
}

# In this order: a quote inside another is found before the outer one takes it away. A single
# quote counts only away from letters, so that apostrophes don't open or close anything
my @quotes = (
  [qr/\\+"/, qr/\\+"/],
  [qr/“/, qr/”/],
  [qr/(?<!\w)‘/, qr/’(?!\w)/],
  [qr/(?<!\w)'/, qr/'(?!\w)/],
  [qr/"/, qr/"/],
);

# Words Apple writes with a capital. None of them is part of anyone's name
my %apple = map { $_ => 1 } qw(API Access Account Accounts Agreement App Apple Certificate
  Certificates Cloud Connect Developer Development Distribution ID Identifiers License Please
  Profile Profiles Program Provisioning Store Team TestFlight Xcode);

# Apple's own message, as in `Code=0 "Cloud signing permission error"`, which the plain `error:`
# line repeats and must keep. One with a capital this list can't explain may hold a name
sub apple_message {
  my ($before, $text) = @_;
  return 0 unless $before =~ /\bCode=-?\d+ $/;
  my (undef, @rest) = split ' ', $text;
  return !grep { /^\W*(\p{Lu}\w*)/ && !$apple{$1} } @rest;
}

# A key in JSON, such as "title": in a reply from Apple's servers. The word is no name
sub json_key {
  my ($before, $after) = @_;
  return $before =~ /(?:^|[{,\[])\s*$/ && $after =~ /^\s*:/;
}

# A byte that isn't valid UTF-8 becomes a replacement character instead of stopping the script
my @lines = map { decode('UTF-8', $_) } <STDIN>;
my %names;

# Learns what to remove from the whole log, before printing any of it
for my $line (@lines) {
  for my $quote (@quotes) {
    my ($open, $close) = @$quote;
    while ($line =~ /$open(.*?)$close/g) {
      my $text = $1;
      my ($before, $after) = (substr($line, 0, $-[0]), substr($line, $+[0]));
      next if apple_message($before, $text) || json_key($before, $after);
      # A long sentence is removed where it is quoted, but is not a name to look for elsewhere:
      # xcodebuild repeats its error messages unquoted, and those are what explain a failure
      $names{$text} = 1 if !harmless($text) && length $text <= 80 && split(' ', $text) <= 8;
    }
  }
  $names{$1} = 1 while $line =~ /(?:Distribution|Development|Developer): ([^(":]+?) \([A-Z0-9]{10}\)/g;
  $names{$1} = 1 while $line =~ /\b(?:team|provider) ?name\s*[=:]\s*([^",;{}\n]+)/gi;
}
my @names = sort { length $b <=> length $a } grep { length > 2 && !harmless($_) } keys %names;

for my $line (@lines) {
  next unless $line =~ /error|Error|ITMS-|FAILED/;
  $_ = $line;
  for my $var (qw(APPLE_TEAM_ID ASC_KEY_ID ASC_ISSUER_ID)) { s/\Q$ENV{$var}\E/[redacted]/gi }
  for my $quote (@quotes) {
    my ($open, $close) = @$quote;
    s/($open)(.*?)($close)/harmless($2) ? "$1$2$3" : "$1\[redacted]$3"/ge;
  }
  # An opening quote that is never closed takes the rest of its line
  s/([“‘])(?![^”’\n]*[”’])(?!\[redacted\]).+/$1\[redacted]/;
  s/\b((?:Apple|iPhone|iOS|Mac) (?:Distribution|Development|Developer)|Developer ID \w+):.*/$1: [redacted]/;
  for my $name (@names) { s/(?<!\w)\Q$name\E(?!\w)/[redacted]/gi }
  s/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/[redacted]/g;
  # "Name (TEAMID)", also when the ID has just been removed
  s/[^"\x27:=]*\((?:Individual|[A-Z0-9]{10}|\[redacted\])\)/ [redacted]/g;
  print;
}
