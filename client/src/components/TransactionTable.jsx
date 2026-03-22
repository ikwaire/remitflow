const STATUS_COLORS = { completed:'#22c55e', pending:'#f59e0b', awaiting_agent:'#f59e0b', failed:'#ef4444', rejected:'#ef4444', reversed:'#8b5cf6' };
const TYPE_META = {
  send:            { label:'Sent',           icon:'↗', color:'#ef4444' },
  receive:         { label:'Received',       icon:'↙', color:'#22c55e' },
  card_deposit:    { label:'Card Deposit',   icon:'💳', color:'#22c55e' },
  agent_deposit:   { label:'Agent Deposit',  icon:'🏪', color:'#22c55e' },
  agent_withdrawal:{ label:'Cash Withdraw',  icon:'🏧', color:'#f59e0b' },
};

export default function TransactionTable({ transactions = [], loading }) {
  const fmt = (n, cur) => {
    const s = cur === 'NGN' ? '₦' : 'CFA';
    return `${s}${Number(n).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
  };
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-NG', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });

  if (loading) return <div className="table-loading">Loading transactions…</div>;
  if (!transactions.length) return <div className="table-empty"><span style={{fontSize:48}}>📭</span><p>No transactions yet</p></div>;

  return (
    <div className="tx-table-wrap">
      <table className="tx-table">
        <thead><tr><th>Type</th><th>Date</th><th>Amount</th><th>Converted</th><th>Fee</th><th>Counterparty</th><th>Agent</th><th>Status</th><th>Ref</th></tr></thead>
        <tbody>
          {transactions.map(tx => {
            const m = TYPE_META[tx.type] || { label: tx.type, icon: '•', color: '#8a8f9e' };
            const counterparty = tx.type === 'send' ? tx.receiverId?.name
              : tx.type === 'receive' ? tx.senderId?.name
              : tx.type?.includes('agent') ? tx.senderId?.name
              : '—';
            return (
              <tr key={tx._id}>
                <td><span className="tx-type-badge" style={{ background:`${m.color}20`, color:m.color }}>{m.icon} {m.label}</span></td>
                <td className="tx-date">{fmtDate(tx.timestamp)}</td>
                <td style={{ color:m.color, fontWeight:600 }}>{['send','agent_withdrawal'].includes(tx.type)?'−':'+'}{fmt(tx.amount, tx.currencyFrom)}</td>
                <td className="tx-converted">{tx.currencyFrom !== tx.currencyTo ? fmt(tx.convertedAmount, tx.currencyTo) : '—'}</td>
                <td className="tx-converted">{tx.fee > 0 ? fmt(tx.fee, tx.currencyFrom) : tx.agentCommission > 0 ? `${fmt(tx.agentCommission, tx.currencyFrom)} (agent)` : '—'}</td>
                <td className="tx-counterparty">{counterparty || '—'}</td>
                <td className="tx-converted">{tx.agentId?.agentCode || '—'}</td>
                <td><span className="status-dot" style={{ color:STATUS_COLORS[tx.status] }}>● {tx.status}</span></td>
                <td className="tx-ref">{tx.reference}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
