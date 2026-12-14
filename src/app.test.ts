import assert from "node:assert/strict";
import { AddressInfo } from "node:net";
import { test, TestContext } from "node:test";
import { createApp } from "./app";
import { Pool } from "./pool";

async function start(t: TestContext) {
    const server = createApp(new Pool()).listen(0);
    t.after(() => server.close());
    await new Promise((resolve) => server.once("listening", resolve));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    return async (path: string, body?: unknown) => {
        const res = await fetch(url + path, body === undefined ? undefined : {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: typeof body === "string" ? body : JSON.stringify(body),
        });
        return { status: res.status, body: await res.json() as any };
    };
}

const k = ({ eth, usdc }: { eth: number; usdc: number }) => eth * usdc;

test("buy and sell keep the constant product", async (t) => {
    const call = await start(t);
    const before = k((await call("/pool")).body);

    const buy = await call("/buy-asset", { quantity: 40 });
    assert.equal(buy.body.usdcAmount, 197500);
    assert.equal(buy.body.message, "You paid 197500 USDC for 40 ETH");

    const sell = await call("/sell-asset", { quantity: 40 });
    assert.equal(sell.body.usdcAmount, 197500);
    assert.equal(k((await call("/pool")).body), before);
});

test("rounding never favors the trader", async (t) => {
    const call = await start(t);
    const buy = await call("/buy-asset", { quantity: 0.000001 });
    const sell = await call("/sell-asset", { quantity: 0.000001 });
    assert.ok(sell.body.usdcAmount <= buy.body.usdcAmount);
});

test("quote matches the trade and does not move the pool", async (t) => {
    const call = await start(t);
    const quote = await call("/quote", { side: "buy", quantity: 3 });
    assert.deepEqual((await call("/pool")).body, { eth: 200, usdc: 790000 });
    const buy = await call("/buy-asset", { quantity: 3 });
    assert.equal(buy.body.usdcAmount, quote.body.usdcAmount);
});

test("add-liquidity keeps the price", async (t) => {
    const call = await start(t);
    const res = await call("/add-liquidity", { quantity: 20 });
    assert.equal(res.body.usdcAmount, 79000);
    assert.deepEqual((await call("/pool")).body, { eth: 220, usdc: 869000 });
});

test("invalid input returns 400 and does not move the pool", async (t) => {
    const call = await start(t);
    for (const quantity of [undefined, "1", -1, 0, 1e-7, 1e12, null]) {
        for (const path of ["/buy-asset", "/sell-asset", "/add-liquidity"]) {
            assert.equal((await call(path, { quantity })).status, 400, `${path} ${quantity}`);
        }
    }
    assert.equal((await call("/buy-asset", { quantity: 200 })).status, 400);
    assert.equal((await call("/quote", { side: "hold", quantity: 1 })).status, 400);
    assert.equal((await call("/buy-asset", "{bad")).status, 400);
    assert.deepEqual((await call("/pool")).body, { eth: 200, usdc: 790000 });
});

test("serves the web page", async (t) => {
    const server = createApp().listen(0);
    t.after(() => server.close());
    await new Promise((resolve) => server.once("listening", resolve));
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /<title>dex/);
});

test("unknown routes return 404", async (t) => {
    const call = await start(t);
    assert.equal((await call("/nope")).status, 404);
});
