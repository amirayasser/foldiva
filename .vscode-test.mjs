import { defineConfig } from '@vscode/test-cli';

export default defineConfig({
	files: 'test/integration/**/*.test.js',
	mocha: {
		timeout: 15000,
	},
});
