import { useEffect, useState } from 'react';
import api from '../services/api';
import TransactionTable from '../components/TransactionTable';

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page:1, pages:1, total:0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchTx = async (page = 1) => {
    setLoading(true);
    try {
      const r = await api.get(`/transfer/transactions?page=${page}&limit=15`);
      setTransactions(r.data.data.transactions);
      setPagination(r.data.data.pagination);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchTx(1); }, []);

  const filtered = filter === 'all' ? transactions : transactions.filter(t => t.type === filter);

  return (
    <div className="page">
      <div className="page-header">
        <div><h1 className="page-title">Transactions</h1><p className="page-sub">{pagination.total} total records</p></div>
      </div>
      <div className="filter-tabs">
        {['all','send','receive','card_deposit','agent_deposit','agent_withdrawal'].map(t => (
          <button key={t} className={`filter-tab ${filter===t?'active':''}`} onClick={() => setFilter(t)}>
            {t === 'all' ? 'All' : t === 'card_deposit' ? 'Card' : t === 'agent_deposit' ? 'Agent In' : t === 'agent_withdrawal' ? 'Cash Out' : t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>
      <TransactionTable transactions={filtered} loading={loading} />
      {pagination.pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={pagination.page <= 1} onClick={() => fetchTx(pagination.page-1)}>← Prev</button>
          <span className="page-info">Page {pagination.page} of {pagination.pages}</span>
          <button className="page-btn" disabled={pagination.page >= pagination.pages} onClick={() => fetchTx(pagination.page+1)}>Next →</button>
        </div>
      )}
    </div>
  );
}
