/**
 * Domain types for a central limit order book of one symbol. A price is an integer number of ticks, such as cents.
 * A quantity is an integer number of lots. Real exchanges do the same, so `0.1 + 0.2 !== 0.3` never corrupts a balance.
 */

/** A buyer submits a `buy`, which is a bid. A seller submits a `sell`, which is an ask. */
export type Side = "buy" | "sell";

/**
 * A `limit` order trades at its price or better, and its remainder rests on the book.
 * A `market` order trades now at any price, and its remainder is dropped.
 */
export type OrderType = "limit" | "market";

export interface LimitOrderRequest {
	type: "limit";
	side: Side;
	price: number;
	quantity: number;
}

export interface MarketOrderRequest {
	type: "market";
	side: Side;
	quantity: number;
}

/** What a client asks the book to do. */
export type OrderRequest = LimitOrderRequest | MarketOrderRequest;

/** A limit order waiting on the book for someone to trade against it. */
export interface RestingOrder {
	id: number;
	side: Side;
	price: number;
	/** The quantity the order was submitted with. */
	quantity: number;
	/** The quantity still waiting to be filled. */
	remaining: number;
}

/**
 * A match between two orders. The `maker` is the order that was resting on the book.
 * The `taker` is the incoming order that crossed it.
 */
export interface Trade {
	id: number;
	price: number;
	quantity: number;
	takerSide: Side;
	makerOrderId: number;
	takerOrderId: number;
}

/**
 * `filled`: all traded. `partially_filled`: some traded, and a limit rest rests while a market rest is dropped.
 * `resting`: nothing traded, and the whole order rests. `cancelled`: nothing traded and nothing rests, as for a market order on an empty side.
 */
export type OrderStatus =
	| "filled"
	| "partially_filled"
	| "resting"
	| "cancelled";

/** The outcome of submitting one order. The three quantities always sum to the submitted quantity. */
export interface OrderResult {
	orderId: number;
	status: OrderStatus;
	filledQuantity: number;
	restingQuantity: number;
	cancelledQuantity: number;
	trades: Trade[];
}

/** All orders at one price, aggregated: what a trading screen shows per row. */
export interface LevelSnapshot {
	price: number;
	quantity: number;
	orders: number;
}

export interface BookSnapshot {
	/** The best bid, which is the highest, first. */
	bids: LevelSnapshot[];
	/** The best ask, which is the lowest, first. */
	asks: LevelSnapshot[];
	/** `bestAsk - bestBid`, or `null` while either side is empty. */
	spread: number | null;
}
