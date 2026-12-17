const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const AI_ENGINE_DIR = path.resolve(__dirname, '../../../ai-engine');
const CLI_SCRIPT = path.join(AI_ENGINE_DIR, 'cli_predict.py');
const PYTHON_BIN = process.env.PYTHON_BIN || 'python';
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001';

async function callMicroservice(endpoint, method = 'GET', body = null) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${AI_SERVICE_URL}${endpoint}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`AI microservice returned HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function runCliAction(action, payloadObj = {}) {
  const { stdout, stderr } = await execFileAsync(
    PYTHON_BIN,
    [CLI_SCRIPT, '--action', action, '--payload', JSON.stringify(payloadObj)],
    { cwd: AI_ENGINE_DIR, maxBuffer: 4 * 1024 * 1024 }
  );
  if (!stdout || !stdout.trim()) {
    throw new Error(stderr || 'Empty output from Python AI engine');
  }
  return JSON.parse(stdout.trim());
}

async function callWithFallback(endpoint, method, cliAction, payload) {
  try {
    return await callMicroservice(endpoint, method, payload);
  } catch {
    return await runCliAction(cliAction, payload || {});
  }
}

module.exports = {
  assessMaterial: (payload) => callWithFallback('/assess', 'POST', 'assess', payload),
  assessBatch: (items) => callWithFallback('/assess_batch', 'POST', 'assess_batch', items),
  getModelMetrics: () => callWithFallback('/metrics', 'GET', 'metrics'),
  retrainModel: () => callWithFallback('/retrain', 'POST', 'retrain'),
};
