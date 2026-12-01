import { formatUah } from "./shop";
import { readShopCart, saveShopCart, subscribeToShopCart } from "./shop-cart";

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getPriceUpdates(value: unknown): Record<string, number> | null {
	if (!isRecord(value) || !isRecord(value.currentPrices)) return null;
	const prices: Record<string, number> = {};
	for (const [slug, price] of Object.entries(value.currentPrices)) {
		if (typeof price === "number" && Number.isSafeInteger(price) && price > 0) {
			prices[slug] = price;
		}
	}
	return prices;
}

function makeButton(label: string, action: string, slug: string, disabled = false) {
	const button = document.createElement("button");
	button.type = "button";
	button.textContent = label;
	button.dataset.cartAction = action;
	button.dataset.productSlug = slug;
	button.disabled = disabled;
	return button;
}

export function mountShopCartPage(): void {
	const root = document.querySelector<HTMLElement>("[data-shop-cart]");
	if (!root) return;

	const orderUrl = root.dataset.orderApiUrl;
	const cartContent = root.querySelector<HTMLElement>("[data-cart-content]");
	const emptyState = root.querySelector<HTMLElement>("[data-cart-empty]");
	const linesElement = root.querySelector<HTMLUListElement>("[data-cart-lines]");
	const totalElement = root.querySelector<HTMLElement>("[data-cart-total]");
	const form = root.querySelector<HTMLFormElement>("[data-cart-form]");
	const statusElement = root.querySelector<HTMLElement>("[data-cart-status]");
	const submitButton = root.querySelector<HTMLButtonElement>("[data-cart-submit]");

	function formatMinorUnits(amount: number): string {
		return formatUah(amount / 100);
	}

	function renderCart(): void {
		if (!cartContent || !emptyState || !linesElement || !totalElement) return;
		const cart = readShopCart();
		emptyState.hidden = cart.length > 0;
		cartContent.hidden = cart.length === 0;
		linesElement.replaceChildren();

		let totalMinor = 0;
		for (const item of cart) {
			totalMinor += item.priceMinor * item.quantity;
			const row = document.createElement("li");
			row.className = "shop-cart__line";

			const description = document.createElement("div");
			const title = document.createElement("a");
			title.href = `/shop/${encodeURIComponent(item.productSlug)}`;
			title.className = "shop-cart__title";
			title.textContent = item.title;
			const price = document.createElement("p");
			price.className = "shop-cart__unit-price";
			price.textContent = `${formatMinorUnits(item.priceMinor)} each`;
			description.append(title, price);

			const quantity = document.createElement("div");
			quantity.className = "shop-cart__quantity";
			quantity.append(makeButton("−", "decrease", item.productSlug, item.quantity <= 1));
			const quantityValue = document.createElement("span");
			quantityValue.textContent = String(item.quantity);
			quantity.append(
				quantityValue,
				makeButton("+", "increase", item.productSlug, item.quantity >= 10),
			);

			const lineTotal = document.createElement("strong");
			lineTotal.className = "shop-cart__line-total";
			lineTotal.textContent = formatMinorUnits(item.priceMinor * item.quantity);
			const remove = makeButton("Remove", "remove", item.productSlug);
			remove.className = "shop-cart__remove";
			row.append(description, quantity, lineTotal, remove);
			linesElement.append(row);
		}
		totalElement.textContent = formatMinorUnits(totalMinor);
	}

	root.addEventListener("click", (event) => {
		if (!(event.target instanceof Element)) return;
		const button = event.target.closest<HTMLButtonElement>("[data-cart-action]");
		if (!button) return;
		const slug = button.dataset.productSlug;
		if (!slug) return;

		const cart = readShopCart();
		const index = cart.findIndex((item) => item.productSlug === slug);
		if (index < 0) return;
		const action = button.dataset.cartAction;
		if (action === "remove") {
			cart.splice(index, 1);
		} else if (action === "increase") {
			cart[index].quantity = Math.min(10, cart[index].quantity + 1);
		} else if (action === "decrease") {
			cart[index].quantity = Math.max(1, cart[index].quantity - 1);
		} else {
			return;
		}
		saveShopCart(cart);
		renderCart();
	});

	form?.addEventListener("submit", async (event) => {
		event.preventDefault();
		if (!form || !statusElement || !submitButton) return;
		const cart = readShopCart();
		if (cart.length === 0) return;
		if (!orderUrl) {
			statusElement.textContent = "The order service is not configured. Please contact the site owner.";
			return;
		}

		statusElement.textContent = "";
		submitButton.disabled = true;
		try {
			const formData = new FormData(form);
			const response = await fetch(orderUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: formData.get("name"),
					email: formData.get("email"),
					phone: formData.get("phone"),
					website: formData.get("website"),
					items: cart.map((item) => ({
						slug: item.productSlug,
						quantity: item.quantity,
						unitPriceMinor: item.priceMinor,
					})),
				}),
			});
			const result: unknown = await response.json();
			if (!response.ok) {
				const currentPrices = getPriceUpdates(result);
				if (
					response.status === 409 &&
					isRecord(result) &&
					result.code === "PRICE_CHANGED" &&
					currentPrices
				) {
					const updated = cart.map((item) => {
						const price = currentPrices[item.productSlug];
						return price ? { ...item, priceMinor: price } : item;
					});
					saveShopCart(updated);
					renderCart();
					statusElement.textContent =
						"Product prices changed. Review the updated total and submit again.";
					return;
				}
				const message =
					isRecord(result) && typeof result.message === "string"
						? result.message
						: "The order could not be submitted. Please try again.";
				throw new Error(message);
			}

			saveShopCart([]);
			form.reset();
			renderCart();
			const orderCode =
				isRecord(result) && typeof result.orderCode === "string"
					? ` Your reference is ${result.orderCode}.`
					: "";
			statusElement.textContent = `Order request saved.${orderCode} The shop will follow up manually.`;
		} catch (error) {
			statusElement.textContent =
				error instanceof Error ? error.message : "The order could not be submitted.";
		} finally {
			submitButton.disabled = false;
		}
	});

	const unsubscribe = subscribeToShopCart(renderCart);
	renderCart();
	document.addEventListener("astro:before-swap", unsubscribe, { once: true });
}
