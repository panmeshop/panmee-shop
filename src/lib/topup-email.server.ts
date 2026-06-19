// Backward-compatible wrapper — routes wallet top-up receipts through the
// unified Panme Shop transactional email sender.

export async function sendTopupReceiptEmail(opts: {
  toEmail: string;
  amount: number;
  balance?: number;
  orderId: string;
  paidAt?: Date;
}) {
  const { sendTxEmail } = await import("@/lib/tx-email.server");
  await sendTxEmail({
    toEmail: opts.toEmail,
    kind: "credit",
    amount: opts.amount,
    balance: opts.balance,
    reference: opts.orderId,
    note: "Wallet top-up (AutoUPI)",
    occurredAt: opts.paidAt,
  });
}

export async function sendTopupReceiptForUserId(opts: {
  userId: string;
  amount: number;
  balance?: number;
  orderId: string;
  paidAt?: Date;
}) {
  const { sendTxEmailForUserId } = await import("@/lib/tx-email.server");
  await sendTxEmailForUserId({
    userId: opts.userId,
    kind: "credit",
    amount: opts.amount,
    balance: opts.balance,
    reference: opts.orderId,
    note: "Wallet top-up (AutoUPI)",
    occurredAt: opts.paidAt,
  });
}
