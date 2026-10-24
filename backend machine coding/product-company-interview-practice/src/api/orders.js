export const allowedTransitions = Object.freeze({ pending: ['paid', 'cancelled'], paid: ['shipped', 'refunded'], shipped: ['delivered'], delivered: [], cancelled: [], refunded: [] });

export function transitionOrder(order, nextStatus) {
  if (!allowedTransitions[order.status]?.includes(nextStatus)) {
    const error = new Error(`Cannot transition order from ${order.status} to ${nextStatus}`);
    error.status = 409; throw error;
  }
  return { ...order, status: nextStatus, updatedAt: new Date() };
}

export function calculateCart(lines) {
  return lines.reduce((cart, line) => {
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1 || !Number.isFinite(line.unitPrice) || line.unitPrice < 0)
      throw new TypeError('Each cart line needs a positive integer quantity and non-negative unit price');
    const lineTotal = Math.round(line.unitPrice * 100) * line.quantity;
    cart.lines.push({ ...line, lineTotalCents: lineTotal }); cart.subtotalCents += lineTotal;
    return cart;
  }, { lines: [], subtotalCents: 0 });
}

// Atomic conditional decrement; run multi-product reservations in a MongoDB transaction.
export async function reserveInventory(Product, session, lines) {
  const reserved = [];
  for (const line of lines) {
    const product = await Product.findOneAndUpdate(
      { _id: line.productId, stock: { $gte: line.quantity } },
      { $inc: { stock: -line.quantity } }, { new: true, session },
    );
    if (!product) throw Object.assign(new Error('Product missing or insufficient stock'), { status: 409 });
    reserved.push({ productId: product._id, quantity: line.quantity, unitPriceCents: Math.round(product.price * 100) });
  }
  return reserved;
}
