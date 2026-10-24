// The unique providerEventId index and transaction ensure retries cannot apply a payment twice.
export async function handlePaymentWebhook({ PaymentEvent, Order, event, connection }) {
  const session = await connection.startSession();
  try {
    let duplicate = false;
    await session.withTransaction(async () => {
      try { await PaymentEvent.create([{ providerEventId: event.id, state: 'processing' }], { session }); }
      catch (error) { if (error?.code === 11000) { duplicate = true; return; } throw error; }
      const order = await Order.findOneAndUpdate({ _id: event.orderId, status: 'pending' }, { $set: { status: 'paid', paymentReference: event.paymentId } }, { new: true, session });
      if (!order) throw Object.assign(new Error('Order is missing or no longer payable'), { status: 409 });
      await PaymentEvent.updateOne({ providerEventId: event.id }, { $set: { state: 'completed' } }, { session });
    });
    return { duplicate };
  } finally { await session.endSession(); }
}
