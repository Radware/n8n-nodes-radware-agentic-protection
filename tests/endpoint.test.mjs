import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';

// Runs against the build output (npm test builds first), so it checks what ships.
const require = createRequire(import.meta.url);
const { RadwareChatModel } = require('../dist/nodes/RadwareChatModel/RadwareChatModel.node.js');
const { RadwareInPathApi } = require('../dist/credentials/RadwareInPathApi.credentials.js');

const EU_HOST = 'https://api-agentic-eu.radwarecloud.com';
const US_HOST = 'https://api-agentic-us.radwarecloud.com';
const RETIRED_HOST = 'api.agentic.radwarecto.com';

function fakeSupplyDataContext(credentials) {
	return {
		async getCredentials(name) {
			assert.equal(name, 'radwareInPathApi');
			return credentials;
		},
		getNodeParameter(name, _itemIndex, fallback) {
			if (name === 'model') {
				return 'gpt-4o';
			}
			if (name === 'options') {
				return {};
			}
			return fallback;
		},
	};
}

async function suppliedModel(credentials) {
	const node = new RadwareChatModel();
	const { response } = await node.supplyData.call(fakeSupplyDataContext(credentials), 0);
	return response;
}

// The credential Test button's base URL is an n8n expression. Evaluate its JavaScript the way n8n
// does for a plain expression, with $credentials bound to the credential values.
function credentialTestBaseUrl(credentials) {
	const expression = new RadwareInPathApi().test.request.baseURL;
	const match = /^=\{\{([\s\S]*)\}\}$/.exec(expression);
	assert.ok(match, 'the Test base URL is an n8n expression');
	const evaluate = new Function('$credentials', `return (${match[1]});`);
	return evaluate(credentials);
}

test('node defaults to the EU in-path endpoint', async () => {
	const model = await suppliedModel({ apiKey: 'sk-rdwr-test', provider: 'openai', baseUrl: '' });
	assert.equal(model.clientConfig.baseURL, `${EU_HOST}/v1/openai`);
	// In-path: the Radware key is the model API key, sent as the Bearer token.
	assert.equal(model.clientConfig.apiKey, 'sk-rdwr-test');
});

test('node keeps the provider segment on the EU default', async () => {
	const cases = [
		[{ provider: 'anthropic' }, `${EU_HOST}/v1/anthropic`],
		[{ provider: 'google' }, `${EU_HOST}/v1/google`],
		[{ provider: 'custom', customProviderSegment: ' /My-Provider/ ' }, `${EU_HOST}/v1/my-provider`],
		[{}, `${EU_HOST}/v1/openai`],
	];
	for (const [fields, expected] of cases) {
		const model = await suppliedModel({ apiKey: 'sk-rdwr-test', baseUrl: '', ...fields });
		assert.equal(model.clientConfig.baseURL, expected, JSON.stringify(fields));
	}
});

test('Resolved Base URL still overrides the default endpoint', async () => {
	const model = await suppliedModel({
		apiKey: 'sk-rdwr-test',
		provider: 'openai',
		baseUrl: ' https://agentic.example.test/v1/openai/ ',
	});
	assert.equal(model.clientConfig.baseURL, 'https://agentic.example.test/v1/openai');
});

test('a US account sets the US address in Resolved Base URL', async () => {
	const baseUrl = `${US_HOST}/v1/openai`;
	const model = await suppliedModel({ apiKey: 'sk-rdwr-test', provider: 'openai', baseUrl });
	assert.equal(model.clientConfig.baseURL, baseUrl);
	assert.equal(credentialTestBaseUrl({ provider: 'openai', baseUrl }), baseUrl);
});

test('the credential field and the customer docs name the US address', async () => {
	const field = new RadwareInPathApi().properties.find((property) => property.name === 'baseUrl');
	assert.match(field.description, /api-agentic-us\.radwarecloud\.com/);
	for (const path of ['../README.md', '../docs/customer-guide.md', '../docs/in-path.md']) {
		assert.match(await readFile(new URL(path, import.meta.url), 'utf8'), /api-agentic-us\.radwarecloud\.com/, path);
	}
});

test('credential Test button uses the EU default endpoint', () => {
	assert.equal(credentialTestBaseUrl({ provider: 'openai', baseUrl: '' }), `${EU_HOST}/v1/openai`);
	assert.equal(credentialTestBaseUrl({ provider: 'anthropic', baseUrl: '' }), `${EU_HOST}/v1/anthropic`);
	assert.equal(
		credentialTestBaseUrl({ provider: 'custom', customProviderSegment: 'acme', baseUrl: '' }),
		`${EU_HOST}/v1/acme`,
	);
	assert.equal(credentialTestBaseUrl({ baseUrl: '' }), `${EU_HOST}/v1/openai`);
	assert.equal(new RadwareInPathApi().test.request.url, '/models');
});

test('credential Test button honours Resolved Base URL', () => {
	assert.equal(
		credentialTestBaseUrl({ provider: 'openai', baseUrl: 'https://agentic.example.test/v1/openai' }),
		'https://agentic.example.test/v1/openai',
	);
});

test('shipped files no longer point at the retired host', async () => {
	const shipped = [
		'../dist/nodes/RadwareChatModel/RadwareChatModel.node.js',
		'../dist/credentials/RadwareInPathApi.credentials.js',
		'../README.md',
	];
	for (const dir of ['docs', 'examples']) {
		for (const name of await readdir(new URL(`../${dir}/`, import.meta.url))) {
			shipped.push(`../${dir}/${name}`);
		}
	}
	for (const path of shipped) {
		const text = await readFile(new URL(path, import.meta.url), 'utf8');
		assert.doesNotMatch(text, new RegExp(RETIRED_HOST.replace(/\./g, '\\.')), path);
	}
});
