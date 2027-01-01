'use strict';
// 의존성 없는 MCP stdio 서버: ask_gemini 도구 하나만 제공한다.
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');

const MAX_CHARS = 20000; // 윈도우 명령줄 길이 한도(약 32,000자) 안쪽
const GUARD = '파일을 만들거나 고치거나 지우지 말고, 명령도 실행하지 말고, 의견만 글로 답해 줘.\n\n';

const TOOL = {
  name: 'ask_gemini',
  description:
    '제미나이(Gemini)에게 의견을 묻는다. 사용자가 "제미나이 의견도 물어봐줘"처럼 제미나이의 의견을 요청할 때 사용한다. ' +
    '제미나이는 이 대화를 볼 수 없으므로 필요한 맥락을 prompt에 모두 담는다. ' +
    '비밀번호, API 키, .env 내용, 개인정보는 사용자의 확인 없이 prompt에 넣지 않는다. ' +
    '받은 답은 제미나이의 의견임을 밝히고 정리해서 보여 준다. 실패하면 답을 지어내지 말고 오류를 그대로 알린다.',
  inputSchema: {
    type: 'object',
    properties: {
      prompt: { type: 'string', description: `질문과 필요한 맥락 전체 (최대 ${MAX_CHARS}자)` }
    },
    required: ['prompt']
  },
  annotations: { title: '제미나이에게 묻기', readOnlyHint: true, openWorldHint: true }
};

function findAgy() {
  const local = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'agy', 'bin', 'agy.exe');
  return fs.existsSync(local) ? local : 'agy';
}

function ask(prompt) {
  return new Promise((resolve) => {
    const fail = (text) => resolve({ content: [{ type: 'text', text }], isError: true });
    if (typeof prompt !== 'string' || !prompt.trim()) return fail('prompt가 비어 있습니다.');
    if (prompt.length > MAX_CHARS) return fail(`prompt가 ${prompt.length}자입니다. ${MAX_CHARS}자 이하로 줄여 주세요.`);
    let cwd;
    try {
      cwd = path.join(os.tmpdir(), 'gemini-partner'); // 사용자 폴더가 아닌 빈 폴더에서 실행
      fs.mkdirSync(cwd, { recursive: true });
      const args = ['--mode', 'plan', '--sandbox', '--print-timeout', '180s', '-p', GUARD + prompt];
      const child = execFile(findAgy(), args,
        { cwd, timeout: 200000, windowsHide: true, maxBuffer: 10 * 1024 * 1024, encoding: 'utf8' },
        (err, stdout, stderr) => {
          const out = (stdout || '').trim();
          if (err && err.code === 'ENOENT') return fail('agy를 찾지 못했습니다. 이 컴퓨터에 agy를 설치하고 로그인해 주세요.');
          if (err) return fail(`agy 오류:\n${(stderr || '').trim() || out || `종료 코드 ${err.code}, 신호 ${err.signal}`}`);
          if (/--mode plan has no effect/i.test(stderr || '')) return fail(`파일 보호(계획 모드)가 적용되지 않아 답을 전달하지 않습니다.\n${stderr.trim()}`);
          if (!out) return fail(`제미나이가 빈 답을 보냈습니다.\n${(stderr || '').trim()}`);
          resolve({ content: [{ type: 'text', text: out }] });
        });
      child.stdin.end();
    } catch (e) { fail(`agy 실행 실패: ${e.message}`); }
  });
}

const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');

readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  let m;
  try { m = JSON.parse(line); } catch { return; }
  if (m.id === undefined || !m.method) return; // 알림과 응답은 무시
  const p = m.params || {};
  if (m.method === 'initialize') {
    send({ id: m.id, result: { protocolVersion: p.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'gemini-partner', version: '1.0.1' } } });
  } else if (m.method === 'ping') {
    send({ id: m.id, result: {} });
  } else if (m.method === 'tools/list') {
    send({ id: m.id, result: { tools: [TOOL] } });
  } else if (m.method === 'tools/call' && p.name === TOOL.name) {
    send({ id: m.id, result: await ask((p.arguments || {}).prompt) });
  } else {
    send({ id: m.id, error: { code: -32601, message: `지원하지 않는 요청: ${m.method}` } });
  }
}).on('close', () => { process.stdin.destroy(); });
