const $ = (id) => document.getElementById(id);
const format = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 6 });
const paths = { buy: "/buy-asset", sell: "/sell-asset", add: "/add-liquidity" };
let pool;
let latest = 0;

async function api(path, body) {
    const res = await fetch(path, body && {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
}

async function preview() {
    const request = ++latest;
    const side = $("action").value;
    const quantity = Number($("quantity").value);
    let text = "";
    if (pool && quantity > 0) {
        try {
            if (side === "add") {
                text = `Needs about ${format(quantity * pool.usdc / pool.eth)} USDC at the current price.`;
            } else {
                const { usdcAmount } = await api("/quote", { side, quantity });
                const impact = Math.abs(usdcAmount / quantity / (pool.usdc / pool.eth) - 1) * 100;
                text = `${side === "buy" ? "You pay" : "You get"} ${format(usdcAmount)} USDC. Price impact ${impact.toFixed(2)}%.`;
            }
        } catch (error) {
            text = error.message;
        }
    }
    // A slow response must not replace the preview for newer input.
    if (request === latest) $("preview").textContent = text;
}

async function refresh() {
    pool = await api("/pool");
    $("eth").textContent = format(pool.eth);
    $("usdc").textContent = format(pool.usdc);
    $("price").textContent = format(pool.usdc / pool.eth);
    await preview();
}

$("trade").addEventListener("input", preview);
$("trade").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
        const { message } = await api(paths[$("action").value], { quantity: Number($("quantity").value) });
        $("result").textContent = message;
        await refresh();
    } catch (error) {
        $("result").textContent = error.message;
    }
});

refresh().catch((error) => { $("result").textContent = error.message; });
