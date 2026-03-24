<h1 align="center">Ts App</h1>

<p align="center">t invest example app</p>

<p align="center">
	<a href="https://github.com//ts-app/blob/main/.github/CODE_OF_CONDUCT.md" target="_blank"><img alt="🤝 Code of Conduct: Kept" src="https://img.shields.io/badge/%F0%9F%A4%9D_code_of_conduct-kept-21bb42" /></a>
	<a href="https://github.com//ts-app/blob/main/LICENSE.md" target="_blank"><img alt="📝 License: MIT" src="https://img.shields.io/badge/%F0%9F%93%9D_license-MIT-21bb42.svg" /></a>
	<img alt="💪 TypeScript: Strict" src="https://img.shields.io/badge/%F0%9F%92%AA_typescript-strict-21bb42.svg" />
</p>

## Usage

```shell
npm run build
node ./lib/index.js
```

```ts
const token = process.env["T_INVEST_TOKEN"] as string;
const client = new NodeApiClient({
	token,
	metadata: { "x-app-name": "ti-ts-myapp" },
});

async function allInstruments() {
	const shares = await client.instruments.shares({});
	const bonds = await client.instruments.bonds({});
	const etfs = await client.instruments.etfs({});
	return { shares, bonds, etfs };
}
```
