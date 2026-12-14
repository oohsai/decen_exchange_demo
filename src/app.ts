import express, { ErrorRequestHandler } from "express";
import path from "node:path";
import { Pool, PoolError } from "./pool";

export function createApp(pool = new Pool()) {
    const app = express();
    app.disable("x-powered-by");
    app.use((_req, res, next) => {
        res.set({
            "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'",
            "X-Content-Type-Options": "nosniff",
        });
        next();
    });
    app.use(express.static(path.join(__dirname, "..", "public")));
    app.use(express.json({ limit: "1kb" }));

    app.get("/health", (_req, res) => {
        res.json({ status: "ok" });
    });

    app.get("/pool", (_req, res) => {
        res.json(pool.reserves());
    });

    app.post("/add-liquidity", (req, res) => {
        const quantity = req.body?.quantity;
        const usdcAmount = pool.addLiquidity(quantity);
        res.json({
            message: `You added ${quantity} ETH and ${usdcAmount} USDC`,
            usdcAmount,
        });
    });

    app.post("/buy-asset", (req, res) => {
        const quantity = req.body?.quantity;
        const usdcAmount = pool.trade("buy", quantity);
        res.json({ message: `You paid ${usdcAmount} USDC for ${quantity} ETH`, usdcAmount });
    });

    app.post("/sell-asset", (req, res) => {
        const quantity = req.body?.quantity;
        const usdcAmount = pool.trade("sell", quantity);
        res.json({ message: `You got ${usdcAmount} USDC for ${quantity} ETH`, usdcAmount });
    });

    app.post("/quote", (req, res) => {
        const { side, quantity } = req.body ?? {};
        if (side !== "buy" && side !== "sell") {
            throw new PoolError('side must be "buy" or "sell"');
        }
        res.json({ side, quantity, usdcAmount: pool.quote(side, quantity) });
    });

    app.use((_req, res) => {
        res.status(404).json({ error: "not found" });
    });

    const onError: ErrorRequestHandler = (err, _req, res, _next) => {
        // body-parser errors carry their own 4xx status
        const status = err instanceof PoolError ? 400 : err.status ?? 500;
        if (status >= 500) console.error(err);
        res.status(status).json({ error: status >= 500 ? "internal error" : err.message });
    };
    app.use(onError);

    return app;
}
