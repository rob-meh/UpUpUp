// CI runs in UTC, where a date read or written as UTC looks right. Tests run west of it.
module.exports = () => {
  process.env.TZ = 'America/New_York';
};
