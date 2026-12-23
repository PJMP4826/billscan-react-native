const pkg = require('./package.json');

module.exports = ({ config }) => ({
  ...config,
  version: pkg.version,
});
