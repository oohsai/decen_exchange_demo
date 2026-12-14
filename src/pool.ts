// Amounts are integers in millionths, so floating point cannot drift the reserves.
const SCALE = 1_000_000n;
const MAX_AMOUNT = 1_000_000_000;

export type Side = "buy" | "sell";

export class PoolError extends Error {}

const toUnits = (quantity: unknown): bigint => {
    if (typeof quantity !== "number" || !(quantity > 0) || quantity > MAX_AMOUNT) {
        throw new PoolError(`quantity must be a number above 0 and at most ${MAX_AMOUNT}`);
    }
    const units = Math.round(quantity * Number(SCALE));
    if (units / Number(SCALE) !== quantity) {
        throw new PoolError("quantity must have at most 6 decimal places");
    }
    return BigInt(units);
};

const fromUnits = (units: bigint): number => Number(units) / Number(SCALE);

// Rounds up so that rounding always favors the pool.
const divUp = (a: bigint, b: bigint): bigint => (a + b - 1n) / b;

export class Pool {
    private eth: bigint;
    private usdc: bigint;

    constructor(eth = 200, usdc = 790000) {
        this.eth = toUnits(eth);
        this.usdc = toUnits(usdc);
    }

    reserves() {
        return { eth: fromUnits(this.eth), usdc: fromUnits(this.usdc) };
    }

    quote(side: Side, quantity: unknown) {
        return fromUnits(this.price(side, quantity).usdcAmount);
    }

    trade(side: Side, quantity: unknown) {
        const { eth, usdc, usdcAmount } = this.price(side, quantity);
        this.eth = eth;
        this.usdc = usdc;
        return fromUnits(usdcAmount);
    }

    // Takes USDC at the current ratio, so the price does not move.
    addLiquidity(quantity: unknown) {
        const eth = toUnits(quantity);
        const usdc = divUp(this.usdc * eth, this.eth);
        this.assertWithinLimit(this.eth + eth, this.usdc + usdc);
        this.eth += eth;
        this.usdc += usdc;
        return fromUnits(usdc);
    }

    private price(side: Side, quantity: unknown) {
        const amount = toUnits(quantity);
        if (side === "buy" && amount >= this.eth) {
            throw new PoolError("quantity must be less than the ETH reserve");
        }
        const eth = side === "buy" ? this.eth - amount : this.eth + amount;
        const usdc = divUp(this.eth * this.usdc, eth);
        this.assertWithinLimit(eth, usdc);
        const usdcAmount = side === "buy" ? usdc - this.usdc : this.usdc - usdc;
        if (usdcAmount === 0n) {
            throw new PoolError("quantity is too small to trade");
        }
        return { eth, usdc, usdcAmount };
    }

    private assertWithinLimit(eth: bigint, usdc: bigint) {
        const max = BigInt(MAX_AMOUNT) * SCALE;
        if (eth > max || usdc > max) {
            throw new PoolError("trade exceeds the pool limit");
        }
    }
}
