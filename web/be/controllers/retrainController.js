const { exec } = require('child_process');
const path = require('path');

// PYTHON executable path
const PYTHON_PATH = path.resolve(__dirname, '..', '..', 'cuda_env', 'Scripts', 'python.exe');

function retrain(filePath, callback) {
  const cmd1 = `${PYTHON_PATH} ../../model_system/train/clean_data_for_train.py "${filePath}"`;
  exec(cmd1, { cwd: __dirname }, (err1, stdout1, stderr1) => {
    const cmd2 = `${PYTHON_PATH} ../../model_system/train/retrain_kmeans.py`;
    exec(cmd2, { cwd: __dirname }, (err2, stdout2, stderr2) => {
      const out = `${stdout1}\n${stdout2}`;
      callback(null, out);
    });
  });
}

module.exports = { retrain, PYTHON_PATH };
