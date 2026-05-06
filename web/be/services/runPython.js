const { exec } = require('child_process');

function run(command, cwd, callback) {
  exec(command, { cwd }, (err, stdout, stderr) => {
    callback(err, stdout, stderr);
  });
}

module.exports = { run };
