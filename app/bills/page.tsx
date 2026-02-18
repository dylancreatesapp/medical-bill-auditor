'use client';

import { useState, useEffect } from 'react';

interface Bill {
  id: string;
  filename: string;
  fileType: string;
  createdAt: string;
  lineItems: any[];
  findings: any[];
}

export default function BillsListPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchBills = async () => {
      try {
        const response = await fetch('/api/bills');
        if (!response.ok) throw new Error('Failed to fetch bills');
        const data = await response.json();
        setBills(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load bills');
      } finally {
        setLoading(false);
      }
    };

    fetchBills();
  }, []);

  if (loading) {
    return <div className="text-center py-12">Loading bills...</div>;
  }

  if (bills.length === 0) {
    return (
      <div className="card text-center py-12">
        <h2 className="text-2xl font-bold mb-4">No bills yet</h2>
        <p className="text-gray-600 mb-6">
          Start by uploading a bill to get began.
        </p>
        <a href="/" className="button-primary inline-block">
          Upload Your First Bill
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">My Bills</h1>
        <a href="/" className="button-primary">
          + Upload New Bill
        </a>
      </div>

      {error && (
        <div className="error bg-red-50 p-4 rounded mb-6">{error}</div>
      )}

      <div className="space-y-4">
        {bills.map((bill) => {
          const totalCharge = bill.lineItems.reduce(
            (sum: number, item: any) => sum + Number(item.chargeCents),
            0
          );
          const highSeverityFindings = bill.findings.filter(
            (f: any) => f.severity === 'high'
          ).length;

          return (
            <div key={bill.id} className="card hover:shadow-lg transition">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <a
                    href={`/bills/${bill.id}`}
                    className="text-xl font-bold hover:text-primary mb-2 inline-block"
                  >
                    {bill.filename}
                  </a>
                  <p className="text-gray-600 text-sm mb-3">
                    {new Date(bill.createdAt).toLocaleDateString()} •{' '}
                    {bill.lineItems.length} items • ${(totalCharge / 100).toFixed(2)}
                  </p>
                  <div className="flex gap-4 text-sm">
                    <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded">
                      {bill.lineItems.length} items
                    </span>
                    <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded">
                      {bill.findings.length} findings
                    </span>
                    {highSeverityFindings > 0 && (
                      <span className="bg-red-100 text-red-800 px-3 py-1 rounded">
                        {highSeverityFindings} high-severity issues
                      </span>
                    )}
                  </div>
                </div>
                <a href={`/bills/${bill.id}`} className="button-primary">
                  View Bill
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
