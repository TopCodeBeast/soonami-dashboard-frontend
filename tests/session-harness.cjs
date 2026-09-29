const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const axios = require('axios');

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function loadSource(relativePath, modules = {}) {
  const filename = path.resolve(__dirname, '..', relativePath);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const mod = new Module(filename, module);
  mod.filename = filename;
  mod.paths = module.paths;
  mod.require = name => Object.hasOwn(modules, name) ? modules[name] : require(name);
  mod._compile(compiled, filename);
  return mod.exports;
}

function harness(handler) {
  const cookies = new Map([['accessToken', 'old-access'], ['refreshToken', 'old-refresh']]);
  const jar = { get: key => cookies.get(key), set: (key, value) => cookies.set(key, value), remove: key => cookies.delete(key) };
  const adapter = async config => {
    const { status = 200, data = {} } = await handler(config);
    const response = { status, data, statusText: String(status), headers: {}, config };
    if (status >= 400) throw new axios.AxiosError('HTTP ' + status, 'ERR_BAD_RESPONSE', config, undefined, response);
    return response;
  };
  const transport = axios.create({ adapter });
  const facade = { ...axios, create: config => axios.create({ ...config, adapter }), post: transport.post.bind(transport) };
  const exports = loadSource('lib/api.ts', { axios: facade, 'js-cookie': jar });
  return { ...exports, moduleExports: exports, cookies, jar,
    login: exports.setSessionTokens, clear: exports.clearSessionTokens };
}

module.exports = { deferred, harness, loadSource };
