export interface ShopCartLine {
	productSlug: string;
	title: string;
	priceMinor: number;
	quantity: number;
}

const CART_KEY = "emdash-shop-cart-v1";
const CART_UPDATED_EVENT = "emdash-shop-cart-updated";

function isCartLine(value: unknown): value is ShopCartLine {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
	const line = value as Record<string, unknown>;
	return (
		typeof line.productSlug === "string" &&
		line.productSlug.length > 0 &&
		typeof line.title === "string" &&
		Number.isSafeInteger(line.priceMinor) &&
		(line.priceMinor as number) > 0 &&
		Number.isInteger(line.quantity) &&
		(line.quantity as number) > 0 &&
		(line.quantity as number) <= 10
	);
}

export function readShopCart(): ShopCartLine[] {
	const stored = localStorage.getItem(CART_KEY);
	if (!stored) return [];

	let parsed: unknown;
	try {
		parsed = JSON.parse(stored);
	} catch (error) {
		console.warn("Discarding invalid saved shop cart data.", error);
		localStorage.removeItem(CART_KEY);
		return [];
	}

	if (!Array.isArray(parsed)) {
		console.warn("Discarding saved shop cart data with an invalid shape.");
		localStorage.removeItem(CART_KEY);
		return [];
	}

	const lines = parsed.filter(isCartLine);
	if (lines.length !== parsed.length) {
		console.warn("Discarding invalid item data from the saved shop cart.");
		localStorage.setItem(CART_KEY, JSON.stringify(lines));
	}
	return lines;
}

export function saveShopCart(lines: ShopCartLine[]): void {
	localStorage.setItem(CART_KEY, JSON.stringify(lines));
	window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export function addShopCartLine(line: Omit<ShopCartLine, "quantity">): void {
	const cart = readShopCart();
	const existing = cart.find((item) => item.productSlug === line.productSlug);
	if (existing) {
		existing.title = line.title;
		existing.priceMinor = line.priceMinor;
		existing.quantity = Math.min(10, existing.quantity + 1);
	} else {
		cart.push({ ...line, quantity: 1 });
	}
	saveShopCart(cart);
}

export function subscribeToShopCart(listener: () => void): () => void {
	window.addEventListener(CART_UPDATED_EVENT, listener);
	window.addEventListener("storage", listener);
	return () => {
		window.removeEventListener(CART_UPDATED_EVENT, listener);
		window.removeEventListener("storage", listener);
	};
}
