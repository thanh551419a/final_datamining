const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const { exec } = require('child_process');

const app = express();
app.use(cors());
app.use("/data", express.static(path.join(__dirname, '..', '..', 'data')));
// also ensure visuals folder served
app.use("/data/visuals", express.static(path.join(__dirname, '..', '..', 'data', 'visuals')));
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const upload = multer({ dest: UPLOAD_DIR });
// PYTHON executable path
const PYTHON_PATH = path.resolve(__dirname, '..', '..', 'cuda_env', 'Scripts', 'python.exe');

app.post('/retrain', upload.single('file'), (req, res) => {
  console.log('[API] /retrain called');
  if (!req.file) return res.status(400).json({ success: false, message: 'No file' });
  const filePath = path.resolve(req.file.path);
  // Run cleaning then retrain
  const cmd1 = `${PYTHON_PATH} ../../model_system/train/clean_data_for_train.py "${filePath}"`;
  console.log('[PYTHON] running:', cmd1);
  exec(cmd1, { cwd: __dirname }, (err1, stdout1, stderr1) => {
    if (err1) console.error('[ERROR]', err1);
    console.log('[PYTHON OUTPUT]:', stdout1 ? stdout1.toString() : '');
    // proceed to retrain regardless, capture stdout
    const cmd2 = `${PYTHON_PATH} ../../model_system/train/retrain_kmeans.py`;
    console.log('[PYTHON] running:', cmd2);
    exec(cmd2, { cwd: __dirname }, (err2, stdout2, stderr2) => {
      if (err2) console.error('[ERROR]', err2);
      console.log('[PYTHON OUTPUT]:', stdout2 ? stdout2.toString() : '');
      const out = `${stdout1}\n${stdout2}`;
      if (out.includes('STATUS:SUCCESS')) {
        console.log('[DONE] retrain finished');
        return res.json({ success: true, message: 'Retrain completed' });
      } else {
        console.error('[ERROR] retrain failed');
        return res.status(500).json({ success: false, message: 'Retrain failed' });
      }
    });
  });
});

app.post('/test', upload.single('file'), (req, res) => {
  console.log('[API] /test called');

  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file' });
  }

  const filePath = path.resolve(req.file.path);

  // =========================
  // STEP 1: CLEAN DATA
  // =========================
  const cmd1 = `${PYTHON_PATH} ../../model_system/test/clean_data_for_test.py "${filePath}"`;
  console.log('[PYTHON] running:', cmd1);

  exec(cmd1, { cwd: __dirname }, (err1, stdout1, stderr1) => {
    if (err1) console.error('[ERROR]', err1);
    console.log('[PYTHON OUTPUT]:', stdout1 ? stdout1.toString() : '');

    // =========================
    // STEP 2: KMEANS TEST
    // =========================
    const cmd2 = `${PYTHON_PATH} ../../model_system/test/test_kmeans.py`;
    console.log('[PYTHON] running:', cmd2);

    exec(cmd2, { cwd: __dirname }, (err2, stdout2, stderr2) => {
      if (err2) console.error('[ERROR]', err2);
      console.log('[PYTHON OUTPUT]:', stdout2 ? stdout2.toString() : '');

      const resultPath = path.join(__dirname, '..', '..', 'data', 'result.csv');
      const rfmPath = path.join(__dirname, '..', '..', 'data', 'rfm_features_for_check.csv');

      const success =
        stdout1 && stdout1.toString().includes('STATUS:SUCCESS') &&
        stdout2 && stdout2.toString().includes('STATUS:SUCCESS');

      if (success) {
        console.log('[DONE] test finished');

        const fs = require('fs');
        const csv = require('csv-parser');

        const rfmMap = {};
        const resultMap = {};

        // =========================
        // READ RFM (BUSINESS DATA)
        // =========================
        fs.createReadStream(rfmPath)
          .pipe(csv())
          .on('data', (row) => {
            rfmMap[row.CustomerID] = {
              recency_days: Number(row.Recency),
              frequency: Number(row.Frequency),
              monetary: Number(row.Monetary),
            };
          })
          .on('end', () => {

            // =========================
            // READ RESULT (CLUSTER DATA)
            // =========================
            fs.createReadStream(resultPath)
              .pipe(csv())
              .on('data', (row) => {
                resultMap[row.CustomerID] = row;
              })
              .on('end', () => {

                const processed = [];

                Object.keys(rfmMap).forEach((cid) => {
                  const rfm = rfmMap[cid];
                  const clusterRow = resultMap[cid] || {};

                  const segment = clusterRow.cluster_label || clusterRow.cluster || '';

                  const segment_name_map = {
                    I: 'Low / Occasional',
                    II: 'VIP',
                    III: 'Churn / Lost',
                    IV: 'Loyal',
                  };

                  processed.push({
                    customer_id: cid,
                    recency_days: rfm.recency_days,
                    frequency: rfm.frequency,
                    monetary: rfm.monetary,
                    cluster: clusterRow.cluster || '',
                    cluster_label: segment,
                    segment_name: segment_name_map[segment] || '',
                  });
                });

                return res.json({
                  success: true,
                  data: processed
                });

              })
              .on('error', (err) => {
                console.error('[ERROR] reading result.csv', err);
                return res.status(500).json({ success: false, message: 'Failed reading result.csv' });
              });

          })
          .on('error', (err) => {
            console.error('[ERROR] reading rfm file', err);
            return res.status(500).json({ success: false, message: 'Failed reading rfm file' });
          });

        return; // quan trọng
      }

      return res.status(500).json({
        success: false,
        message: 'Test failed'
      });
    });
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on ${PORT}`));
