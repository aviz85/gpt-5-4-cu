/**
 * Test 03 — Form Interaction
 * Task: Fill out a simple HTML form and verify the model can type into fields
 * and read back the submission result.
 *
 * Serves the form locally via a tiny HTTP server so the model doesn't need
 * to navigate — it just sees the form already on screen.
 */

import 'dotenv/config';
import http from 'http';
import { ComputerUseHarness } from '../src/harness.js';

const FORM_HTML = `<!DOCTYPE html>
<html>
<head><title>Test Form</title></head>
<body style="font-family:sans-serif;padding:40px;max-width:500px">
  <h1>Test Form</h1>
  <label style="display:block;margin-bottom:12px">
    Name:<br>
    <input id="name" type="text" placeholder="Enter name" style="width:100%;padding:8px;font-size:16px"/>
  </label>
  <label style="display:block;margin-bottom:12px">
    Email:<br>
    <input id="email" type="email" placeholder="Enter email" style="width:100%;padding:8px;font-size:16px"/>
  </label>
  <button id="submit" style="padding:10px 20px;font-size:16px;cursor:pointer"
    onclick="
      var n = document.getElementById('name').value;
      var e = document.getElementById('email').value;
      document.getElementById('result').textContent = 'Submitted: ' + n + ' / ' + e;
      return false;
    ">Submit</button>
  <p id="result" style="margin-top:20px;font-weight:bold;color:green"></p>
</body>
</html>`;

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(FORM_HTML);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve(server);
    });
  });
}

export async function run() {
  const server = await startServer();
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}`;

  try {
    const harness = new ComputerUseHarness({ headless: true, maxSteps: 20 });

    const { result, steps, finalUrl, usage, durationMs } = await harness.run(
      'Fill in the "Name" field with "Test User" and the "Email" field with "test@example.com", ' +
      'then click the Submit button. Tell me what the result text shows after you submit.',
      { startUrl: url },
    );

    // Pass if model described the submission result
    const passed =
      result.toLowerCase().includes('test user') ||
      result.toLowerCase().includes('test@example.com') ||
      result.toLowerCase().includes('submitted');

    return {
      name: 'test-03-form',
      passed,
      steps,
      finalUrl,
      result,
      usage,
      durationMs,
    };
  } finally {
    server.close();
  }
}

// Run standalone
if (process.argv[1].endsWith('test-03-form.js')) {
  run().then(r => {
    console.log(r.passed ? '✅ PASS' : '❌ FAIL', r.name);
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.passed ? 0 : 1);
  }).catch(err => {
    console.error('❌ ERROR', err.message);
    process.exit(1);
  });
}
