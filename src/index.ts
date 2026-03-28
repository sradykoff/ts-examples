import {
	SubscriptionInterval,
	MarketDataResponse,
	SubscribeCandlesResponse,
	MarketDataRequest,
	OrderBook,
} from "@ttech-pub/grpc-node-client/compiled/marketdata.js";
import { NodeApiClient, SubscriptionAction } from "@ttech-pub/grpc-node-client";
import Blessed from "blessed";
import BlessedContrib from "blessed-contrib";

const token = process.env["T_INVEST_TOKEN"] as string;
const client = new NodeApiClient({
	token,
	metadata: { "x-app-name": "node-ts-myapp" },
});

let screen = Blessed.screen();
let grid = new BlessedContrib.grid({ rows: 12, cols: 12, screen: screen });
let logWidget = grid.set(0, 8, 6, 4, BlessedContrib.log, {
	fg: "green",
	selectedFg: "green",
	label: "Log",
});
let priceLine = grid.set(0, 0, 6, 8, BlessedContrib.line, {
	showNthLabel: 5,
	label: "Price",
	numYLabels: 6,
	numXLables: 3,
	wholeNumbersOnly: false,
	showLegend: true,
	legend: { width: 10 },
}) as BlessedContrib.Widgets.LineElement;
let priceData = {
	title: "T-Bank",
	style: { line: "red" },
	x: [new Date().toISOString()],
	y: [] as number[],
};
let lastCandleDate: Date | undefined;

let sellBar = grid.set(6, 0, 6, 6, BlessedContrib.bar, {
	label: "Sell",
	barWidth: 4,
	barSpacing: 6,
	xOffset: 2,
	maxHeight: 9,
});

let buyBar = grid.set(6, 6, 6, 6, BlessedContrib.bar, {
	label: "Buy",
	barWidth: 4,
	barSpacing: 6,
	xOffset: 2,
	maxHeight: 9,
});

function UpdateBars(orderBookData: OrderBook | undefined) {
	if (!orderBookData) {
		return;
	}
	const sellPriceData = orderBookData.bids.map(
		(bid) => "" + (bid.price?.units || 0 + (bid.price?.nano || 0 / 1000000000)),
	);
	const sellVolData = orderBookData.bids.map((bid) => bid.quantity);
	const buyPriceData = orderBookData.asks.map(
		(ask) => "" + (ask.price?.units || 0 + (ask.price?.nano || 0 / 1000000000)),
	);
	const buyVolData = orderBookData.asks.map((ask) => ask.quantity);

	sellBar.setData({
		titles: sellPriceData,
		data: sellVolData,
	});

	buyBar.setData({
		titles: buyPriceData,
		data: buyVolData,
	});

	screen.render();
}

function onPriceChange(price: number, timestamp: Date) {
	if (priceData.y.length > 5) {
		priceData.y.shift();
	}
	priceData.y.push(price);
	lastCandleDate = timestamp;
	priceData.x.shift();
	priceData.x.push(timestamp.toISOString());
	let minPrice = Math.min(...priceData.y);
	let maxPrice = Math.max(...priceData.y);
	priceLine.options.minY = price - 3;
	priceLine.options.maxY = price + 3;
	priceLine.setData([priceData]);
	log("price add " + price + " min " + minPrice);
	screen.render();
}

function log(message: string) {
	logWidget.log(message);
	screen.render();
}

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
	} as MarketDataRequest;
	yield {
		subscribeOrderBookRequest: {
			subscriptionAction: SubscriptionAction.SUBSCRIPTION_ACTION_SUBSCRIBE,
			instruments: [
				{ instrumentId: "87db07bc-0e02-4e29-90bb-05e8ef791d7b", depth: 10 },
			],
		},
	} as MarketDataRequest;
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
			log("-->" + MarketDataResponse.toJSON(message));
			if (!!message.subscribeCandlesResponse) {
				// console.log('SUBSRIBE', SubscribeCandlesResponse.toJSON(message.subscribeCandlesResponse));
			}
			if (!!message.candle) {
				let closePrice = message.candle.close?.units || 0;
				let ts = message.candle.time || new Date();
				onPriceChange(closePrice, ts);
			}
			if (!!message.orderbook) {
				UpdateBars(message.orderbook);
			}
		}
		log("-->" + "market data stream completed");
	} catch (error) {
		console.error(error);
	}
}

process.on("SIGINT", () => {
	console.log("Caught interrupt signal (Ctrl+C). Performing cleanup...");
	completeSignal.complete();
});

screen.key(["escape", "q", "C-c"], function (ch, key) {
	return process.exit(0);
});

// fixes https://github.com/yaronn/blessed-contrib/issues/10
screen.on("resize", function () {
	priceLine.emit("attach");
});

screen.render();

allInstruments().then(({ shares, bonds, etfs }) => {
	var sharesCache = shares.instruments.find((share) => share.ticker === "T");
	//console.log(sharesCache)
});

marketCapture().then(console.log);
