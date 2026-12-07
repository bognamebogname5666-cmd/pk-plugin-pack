import { campaign, getItem, isCampaignActive, offers, type Offer } from './data';

export type Line = { sku: string; quantity: number };
type Receipt = { id: string; date: string; lines: Line[]; coupon: string; subtotal: number; discount: number };
type State = { lines: Line[]; coupon: string; saved: string[]; orders: Receipt[] };
const key = 'packaudio-v1-sandbox';

export const findOffer = (sku: string) => offers.find(offer => offer.sku === sku);
export const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
export const offerTotal = (offer: Offer) => money(offer.cents) + (offer.cadence === 'annual' ? ' / year' : offer.cadence === 'monthly' ? ' / month' : '');

function cleanLines(value: unknown): Line[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((line) => {
    if (typeof line?.sku !== 'string') return [];
    const offer = findOffer(line.sku);
    if (!offer) return [];
    return [{ sku: offer.sku, quantity: offer.physical && Number.isInteger(line.quantity) ? Math.min(9, Math.max(1, line.quantity)) : 1 }];
  });
}

function read(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
    return {
      lines: cleanLines(saved.lines),
      coupon: typeof saved.coupon === 'string' ? saved.coupon : '',
      saved: Array.isArray(saved.saved) ? saved.saved.filter((id: unknown) => typeof id === 'string' && getItem(id)) : [],
      orders: Array.isArray(saved.orders) ? saved.orders.flatMap((order: Receipt) => {
        if (!order || typeof order.id !== 'string' || !Number.isFinite(Date.parse(order.date)) ||
            !Number.isSafeInteger(order.subtotal) || !Number.isSafeInteger(order.discount)) return [];
        return [{ ...order, lines: cleanLines(order.lines) }];
      }) : [],
    };
  } catch {
    return { lines: [], coupon: '', saved: [], orders: [] };
  }
}

export let state = read();
export const reloadState = () => { state = read(); };
export function update(next: Partial<State>) {
  const value = { ...state, ...next };
  localStorage.setItem(key, JSON.stringify(value));
  state = value;
}

export function add(sku: string) {
  const offer = findOffer(sku);
  if (!offer) return 'This offer is unavailable.';
  const existing = state.lines.find(line => line.sku === sku);
  if (existing && !offer.physical) return 'This offer is already in your cart.';
  if (existing && existing.quantity === 9) return 'You can add up to nine units of this variant.';
  // A single plan per order. Switching cadence or tier replaces the previous test plan.
  const lines = state.lines.filter(line => !offer.cadence || !findOffer(line.sku)?.cadence);
  if (existing) {
    update({ lines: lines.map(line => line.sku === sku ? { ...line, quantity: line.quantity + 1 } : line) });
  } else {
    update({ lines: [...lines, { sku, quantity: 1 }] });
  }
  return (getItem(offer.ref)?.name ?? 'Item') + ' added to your demo cart.';
}

export function summary() {
  let subtotal = 0;
  let eligible = 0;
  for (const line of state.lines) {
    const offer = findOffer(line.sku);
    if (!offer) continue;
    subtotal += offer.cents * line.quantity;
    if (campaign.offerSkus.includes(offer.sku)) eligible += offer.cents * line.quantity;
  }
  const discount = isCampaignActive() && state.coupon === campaign.coupon ? Math.round(eligible * campaign.percent / 100) : 0;
  return { subtotal, discount, eligible, total: subtotal - discount };
}

export function submitOrder() {
  if (!state.lines.length) return;
  const { subtotal, discount } = summary();
  const receipt = { id: crypto.randomUUID().slice(0, 8).toUpperCase(), date: new Date().toISOString(), lines: state.lines, coupon: state.coupon, subtotal, discount };
  update({ lines: [], coupon: '', orders: [receipt, ...state.orders] });
  return receipt;
}
