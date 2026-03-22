/**
 * Exchange Rate Service
 * NGN = Nigerian Naira | XOF = West African CFA Franc (Benin & Niger)
 */
const EXCHANGE_RATES = {
  NGN: { NGN: 1, XOF: 0.75 },
  XOF: { XOF: 1, NGN: 1.333 },
};

const PLATFORM_FEE_PERCENT = 0.015;  // 1.5% platform fee on cross-border transfers
const AGENT_COMMISSION_PERCENT = 0.005; // 0.5% agent commission on agent operations

const convertCurrency = (amount, fromCurrency, toCurrency) => {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (!EXCHANGE_RATES[from]?.[to] && EXCHANGE_RATES[from]?.[to] !== 0) {
    throw new Error(`Unsupported currency pair: ${from} → ${to}`);
  }
  const rate = EXCHANGE_RATES[from][to];
  const fee = from === to ? 0 : parseFloat((amount * PLATFORM_FEE_PERCENT).toFixed(2));
  const convertedAmount = parseFloat(((amount - fee) * rate).toFixed(2));
  return { convertedAmount, exchangeRate: rate, fee };
};

// Convert without fee (for display/preview)
const previewConversion = (amount, fromCurrency, toCurrency) => {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (!EXCHANGE_RATES[from]?.[to] && EXCHANGE_RATES[from]?.[to] !== 0) {
    throw new Error(`Unsupported currency pair: ${from} → ${to}`);
  }
  const rate = EXCHANGE_RATES[from][to];
  const fee = from === to ? 0 : parseFloat((amount * PLATFORM_FEE_PERCENT).toFixed(2));
  const agentCommission = parseFloat((amount * AGENT_COMMISSION_PERCENT).toFixed(2));
  const convertedAmount = parseFloat(((amount - fee) * rate).toFixed(2));
  const convertedAmountFull = parseFloat((amount * rate).toFixed(2));
  return { convertedAmount, convertedAmountFull, exchangeRate: rate, fee, agentCommission, rate };
};

const getCurrencyByCountry = (country) => {
  return { Nigeria: 'NGN', Benin: 'XOF', Niger: 'XOF' }[country] || 'NGN';
};

const getAllRates = () => EXCHANGE_RATES;

module.exports = {
  convertCurrency,
  previewConversion,
  getCurrencyByCountry,
  getAllRates,
  PLATFORM_FEE_PERCENT,
  AGENT_COMMISSION_PERCENT,
};
