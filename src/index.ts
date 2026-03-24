import {
	SubscriptionInterval,
	MarketDataResponse,
	SubscribeCandlesResponse,
} from "@ttech-pub/grpc-node-client/compiled/marketdata.js";
import { NodeApiClient, SubscriptionAction } from "@ttech-pub/grpc-node-client";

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

async function* requests(complete: Promise<void>) {
	yield {
		subscribeCandlesRequest: {
			subscriptionAction: SubscriptionAction.SUBSCRIPTION_ACTION_SUBSCRIBE,
			instruments: [
				{
					interval: SubscriptionInterval.SUBSCRIPTION_INTERVAL_ONE_MINUTE,
					instrumentId: "87db07bc-0e02-4e29-90bb-05e8ef791d7b",
				},
			],
		},
	};
	await complete;
}

function completeStreamPromise() {
	var callback: () => void = () => {};
	var p: Promise<void> = new Promise((resolve) => (callback = resolve));
	return {
		promise: p,
		complete: callback,
	};
}
const completeSignal = completeStreamPromise();
async function marketCapture() {
	try {
		var responses = client.marketdataStream.marketDataStream(
			requests(completeSignal.promise),
		);
		for await (const message of responses) {
			console.log("-->", MarketDataResponse.toJSON(message));
			if (!!message.subscribeCandlesResponse) {
				console.log(
					"SUBSRIBE",
					SubscribeCandlesResponse.toJSON(message.subscribeCandlesResponse),
				);
			}
		}
		console.log("market data stream completed");
	} catch (error) {
		console.error(error);
	}
}

process.on("SIGINT", () => {
	console.log("Caught interrupt signal (Ctrl+C). Performing cleanup...");
	completeSignal.complete();
});

allInstruments().then(({ shares, bonds, etfs }) => {
	var sharesCache = shares.instruments.find((share) => share.ticker === "T");
	console.log(sharesCache);
});

marketCapture().then(console.log);
