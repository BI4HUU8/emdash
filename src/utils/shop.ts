export const SHOP_CURRENCY = "UAH";

const currencyFormatter = new Intl.NumberFormat("uk-UA", {
	style: "currency",
	currency: SHOP_CURRENCY,
	maximumFractionDigits: 2,
});

export function formatUah(amount: number): string {
	return currencyFormatter.format(amount);
}

export function isEnabled(value: boolean | number | null | undefined): boolean {
	return value === true || value === 1;
}

export function toMinorUnits(amount: number): number | null {
	if (!Number.isFinite(amount) || amount <= 0) return null;
	const minorUnits = Math.round(amount * 100);
	return Number.isSafeInteger(minorUnits) && Math.abs(amount * 100 - minorUnits) < 0.000001
		? minorUnits
		: null;
}
