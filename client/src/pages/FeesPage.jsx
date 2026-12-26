import { CheckCircle2, Clock, Trash2, Wallet } from 'lucide-react';
import { formatDate, money } from '../lib/format.js';
import { Action, Badge, Header, Stat, Table } from '../components/BloomUI.jsx';

export function FeesPage({ d, open, confirmDelete }) {
  const isAdmin = d.user.role === 'ADMIN';
  const due = d.fees.reduce((s, r) => s + r.dueAmount, 0);
  const paid = d.fees.reduce((s, r) => s + r.paidAmount, 0);

  return (
    <>
      <Header
        title="Fees & receipts"
        subtitle="Track fee heads, balances, and simulated receipt references (no real payments)."
      >
        {isAdmin && (
          <Action
            onClick={() =>
              open({
                title: 'Create fee record',
                endpoint: '/fees',
                initial: { paidAmount: '0' },
                fields: [
                  {
                    name: 'studentId',
                    label: 'Student',
                    type: 'select',
                    options: d.students.map((s) => ({
                      value: s.id,
                      label: `${s.name} (${s.regNo})`,
                    })),
                  },
                  { name: 'head', label: 'Fee head', placeholder: 'e.g. Lab fee' },
                  { name: 'dueAmount', label: 'Amount due (₹)', type: 'number', min: 0.01 },
                  { name: 'paidAmount', label: 'Initial payment (₹)', type: 'number', min: 0 },
                  {
                    name: 'receipt',
                    label: 'Receipt reference',
                    optional: true,
                    show: (v) => Number(v.paidAmount) > 0,
                  },
                  { name: 'dueDate', label: 'Due date', type: 'date' },
                ],
              })
            }
          >
            Add fee
          </Action>
        )}
      </Header>

      <div className="stats-grid three">
        <Stat label="Total fees" value={money(due)} detail="All visible fee records" icon={Wallet} color="lavender" />
        <Stat label="Collected" value={money(paid)} detail="Simulated payments" icon={CheckCircle2} color="mint" />
        <Stat label="Outstanding" value={money(due - paid)} detail="Remaining balance" icon={Clock} color="peach" />
      </div>

      <Table
        rows={d.fees}
        exportName="fees"
        exportRows={(list) =>
          list.map((r) => ({
            Student: r.studentName,
            RegNo: r.regNo,
            Head: r.head,
            Due: r.dueAmount,
            Paid: r.paidAmount,
            DueDate: r.dueDate,
            Receipt: r.receipt || '—',
          }))
        }
        columns={[
          ['Student', 'studentName'],
          ['Fee head', 'head'],
          ['Due', (r) => money(r.dueAmount)],
          ['Paid', (r) => money(r.paidAmount)],
          ['Due date', (r) => formatDate(r.dueDate)],
          [
            'Status',
            (r) => (
              <Badge
                value={r.paidAmount >= r.dueAmount ? 'Paid' : r.paidAmount > 0 ? 'Partial' : 'Pending'}
              />
            ),
          ],
          ['Receipt', (r) => r.receipt || '—'],
          ...(isAdmin
            ? [
                [
                  'Action',
                  (r) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {r.paidAmount < r.dueAmount ? (
                        <button
                          type="button"
                          className="text-button"
                          onClick={() =>
                            open({
                              title: 'Record simulated payment',
                              description: 'No real funds are collected.',
                              endpoint: '/payments',
                              fixed: { feeId: r.id },
                              fields: [
                                {
                                  name: 'amount',
                                  label: 'Payment amount (₹)',
                                  type: 'number',
                                  min: 0.01,
                                  max: Math.round((r.dueAmount - r.paidAmount) * 100) / 100,
                                },
                                { name: 'receipt', label: 'Receipt reference', placeholder: 'e.g. DEMO-201' },
                              ],
                            })
                          }
                        >
                          Record payment
                        </button>
                      ) : (
                        <span className="muted tiny">Settled</span>
                      )}
                      <button
                        type="button"
                        className="icon-button del"
                        aria-label={`Delete fee for ${r.studentName}`}
                        onClick={() =>
                          confirmDelete({
                            title: 'Delete fee record?',
                            message: `Remove "${r.head}" for ${r.studentName}?`,
                            endpoint: `/fees/${r.id}`,
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ),
                ],
              ]
            : []),
        ]}
      />
    </>
  );
}
