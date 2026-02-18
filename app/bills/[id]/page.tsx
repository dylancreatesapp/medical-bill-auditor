'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

interface LineItem {
  id: string;
  serviceDate?: string;
  code: string;
  codeType: string;
  modifier?: string;
  description?: string;
  units: number;
  chargeCents: number;
}

interface Finding {
  id: string;
  lineItemId?: string;
  type: string;
  severity: string;
  score: number;
  title: string;
  explanation: string;
  suggestedScript?: string;
  estimatedSavingsMinCents?: number;
  estimatedSavingsMaxCents?: number;
}

interface Bill {
  id: string;
  filename: string;
  fileType: string;
  createdAt: string;
  lineItems: LineItem[];
  findings: Finding[];
}

export default function BillDetailPage() {
  const params = useParams();
  const billId = params?.id as string;

  const [bill, setBill] = useState<Bill | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [auditing, setAuditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'items' | 'findings'>('items');

  useEffect(() => {
    const fetchBill = async () => {
      try {
        const response = await fetch(`/api/bills?id=${billId}`);
        if (!response.ok) throw new Error('Failed to fetch bill');
        const data = await response.json();
        setBill(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load bill');
      } finally {
        setLoading(false);
      }
    };

    if (billId) {
      fetchBill();
    }
  }, [billId]);

  const handleRunAudit = async () => {
    setAuditing(true);
    try {
      const response = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ billId }),
      });

      if (!response.ok) throw new Error('Audit failed');
      const result = await response.json();

      // Refresh bill data
      const billResponse = await fetch(`/api/bills?id=${billId}`);
      const updatedBill = await billResponse.json();
      setBill(updatedBill);
      setActiveTab('findings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audit failed');
    } finally {
      setAuditing(false);
    }
  };

  const handleDeleteBill = async () => {
    if (!confirm('Are you sure? This will permanently delete this bill and all associated data.')) {
      return;
    }

    try {
      const response = await fetch(`/api/bills?id=${billId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Delete failed');
      window.location.href = '/bills';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  if (loading) return <div className="text-center py-12">Loading bill...</div>;
  if (!bill) return <div className="error">Bill not found</div>;

  const totalCharge = bill.lineItems.reduce((sum, item) => sum + item.chargeCents, 0);
  const highSeverityFindings = bill.findings.filter(f => f.severity === 'high').length;

  return (
    <div className="max-w-6xl">
      {/* Header */}
      <div className="card mb-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">{bill.filename}</h1>
            <p className="text-gray-600">
              Uploaded {new Date(bill.createdAt).toLocaleDateString()} • {bill.lineItems.length} items • ${(totalCharge / 100).toFixed(2)}
            </p>
          </div>
          <div className="space-y-2">
            <button
              onClick={handleRunAudit}
              disabled={auditing}
              className="button-primary block"
            >
              {auditing ? 'Running Audit...' : 'Run Audit'}
            </button>
            <button
              onClick={handleDeleteBill}
              className="button-danger block w-full"
            >
              Delete
            </button>
          </div>
        </div>

        {error && <div className="error bg-red-50 p-3 rounded mt-4">{error}</div>}

        {/* Summary Cards */}
        {bill.findings.length > 0 && (
          <div className="grid md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
            <div className="bg-blue-50 p-4 rounded">
              <div className="text-sm text-gray-600">Total Items</div>
              <div className="text-2xl font-bold">{bill.lineItems.length}</div>
            </div>
            <div className="bg-red-50 p-4 rounded">
              <div className="text-sm text-gray-600">Issues Found</div>
              <div className="text-2xl font-bold">{bill.findings.length}</div>
            </div>
            <div className="bg-orange-50 p-4 rounded">
              <div className="text-sm text-gray-600">High Severity</div>
              <div className="text-2xl font-bold text-danger">{highSeverityFindings}</div>
            </div>
            <div className="bg-green-50 p-4 rounded">
              <div className="text-sm text-gray-600">Est. Savings</div>
              <div className="text-2xl font-bold text-success">
                ${(bill.findings.reduce((sum, f) => sum + (f.estimatedSavingsMinCents || 0), 0) / 100).toFixed(2)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('items')}
          className={`px-4 py-3 font-medium border-b-2 transition ${
            activeTab === 'items'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Line Items ({bill.lineItems.length})
        </button>
        <button
          onClick={() => setActiveTab('findings')}
          className={`px-4 py-3 font-medium border-b-2 transition ${
            activeTab === 'findings'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Findings ({bill.findings.length})
        </button>
      </div>

      {/* Line Items Tab */}
      {activeTab === 'items' && (
        <div className="card">
          <table className="w-full">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="text-left p-3 font-semibold">Code</th>
                <th className="text-left p-3 font-semibold">Description</th>
                <th className="text-left p-3 font-semibold">Date</th>
                <th className="text-right p-3 font-semibold">Units</th>
                <th className="text-right p-3 font-semibold">Charge</th>
              </tr>
            </thead>
            <tbody>
              {bill.lineItems.map((item) => (
                <tr key={item.id} className="border-b hover:bg-gray-50">
                  <td className="p-3 font-mono font-bold">{item.code}</td>
                  <td className="p-3">{item.description || 'N/A'}</td>
                  <td className="p-3 text-sm">
                    {item.serviceDate
                      ? new Date(item.serviceDate).toLocaleDateString()
                      : 'N/A'}
                  </td>
                  <td className="p-3 text-right">{item.units}</td>
                  <td className="p-3 text-right font-semibold">
                    ${(item.chargeCents / 100).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 pt-4 border-t text-right">
            <strong>Total: ${(totalCharge / 100).toFixed(2)}</strong>
          </div>
        </div>
      )}

      {/* Findings Tab */}
      {activeTab === 'findings' && (
        <div className="space-y-4">
          {bill.findings.length === 0 ? (
            <div className="card text-center py-8 text-gray-600">
              No audit findings yet. Run the audit to get started!
            </div>
          ) : (
            bill.findings.map((finding) => (
              <div
                key={finding.id}
                className={`card border-l-4 ${
                  finding.severity === 'high'
                    ? 'border-danger bg-red-50'
                    : finding.severity === 'medium'
                    ? 'border-warning bg-yellow-50'
                    : 'border-success bg-green-50'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-lg mb-1">{finding.title}</h3>
                    <span
                      className={`badge ${
                        finding.severity === 'high'
                          ? 'badge-danger'
                          : finding.severity === 'medium'
                          ? 'badge-warning'
                          : 'badge-success'
                      }`}
                    >
                      {finding.severity.toUpperCase()}
                    </span>
                    <span className="ml-2 text-sm text-gray-600">
                      Confidence: {finding.score}%
                    </span>
                  </div>
                  <div className="text-right">
                    {finding.estimatedSavingsMinCents && (
                      <div className="text-success font-bold">
                        Est. Save: ${(finding.estimatedSavingsMinCents / 100).toFixed(2)}
                        {finding.estimatedSavingsMaxCents &&
                          finding.estimatedSavingsMaxCents !== finding.estimatedSavingsMinCents &&
                          ` - $${(finding.estimatedSavingsMaxCents / 100).toFixed(2)}`}
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-gray-700 mb-4">{finding.explanation}</p>

                {finding.suggestedScript && (
                  <div className="bg-white p-3 rounded border border-gray-300 mb-4">
                    <p className="text-sm font-semibold text-gray-600 mb-2">💬 Suggested Phone Script:</p>
                    <p className="text-sm italic">"{finding.suggestedScript}"</p>
                  </div>
                )}

                <button className="button-secondary text-sm">
                  Copy Script
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
