const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

/**
 * Double-entry ledger: debit sender, credit receiver atomically
 */
const processTransfer = async (session, {
  senderWallet, receiverWallet,
  senderId, receiverId,
  amount, convertedAmount, exchangeRate, fee,
  currencyFrom, currencyTo, note,
}) => {
  senderWallet.balance = parseFloat((senderWallet.balance - amount).toFixed(2));
  await senderWallet.save({ session });

  receiverWallet.balance = parseFloat((receiverWallet.balance + convertedAmount).toFixed(2));
  await receiverWallet.save({ session });

  const base = { senderId, receiverId, amount, currencyFrom, currencyTo, exchangeRate, convertedAmount, fee, status: 'completed', note };

  const sendTx = await new Transaction({ ...base, type: 'send' }).save({ session });
  const receiveTx = await new Transaction({ ...base, type: 'receive' }).save({ session });

  return { sendTx, receiveTx };
};

module.exports = { processTransfer };
