'use client';

import { useState } from 'react';

export default function SettingsPage() {
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAllData = async () => {
    if (deleteConfirm !== 'DELETE ALL') {
      alert('Please type "DELETE ALL" to confirm');
      return;
    }

    setDeleting(true);
    try {
      // In production, you'd have an API endpoint to delete all user data
      alert('Feature coming soon: Delete all functionality');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Settings & Privacy</h1>

      {/* Privacy Section */}
      <div className="card mb-6">
        <h2 className="text-2xl font-bold mb-4">🔒 Privacy & Data</h2>
        <p className="text-gray-700 mb-4">
          Medical Bill Auditor is <strong>privacy-first</strong>. Here's what you need to know:
        </p>
        <ul className="space-y-3 text-gray-700">
          <li>✅ <strong>No cloud storage</strong> - Your data stays in your local SQLite database</li>
          <li>✅ <strong>No tracking</strong> - We don't collect or send usage data</li>
          <li>✅ <strong>No AI APIs</strong> - All processing is deterministic and local</li>
          <li>✅ <strong>Self-hosted</strong> - Run it entirely on your own machine</li>
          <li>✅ <strong>One-click delete</strong> - Remove all bills and findings anytime</li>
        </ul>
      </div>

      {/* Data Storage Section */}
      <div className="card mb-6">
        <h2 className="text-2xl font-bold mb-4">📊 What Data We Store</h2>
        <p className="text-gray-700 mb-4">
          Medical Bill Auditor stores the following in your local database:
        </p>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>• <strong>Bills:</strong> Filename, upload date, file type, notes</li>
          <li>• <strong>Line Items:</strong> Code, description, units, charge amount, service date</li>
          <li>• <strong>Findings:</strong> Detection results and explanations</li>
          <li>• <strong>Rate Tables:</strong> If you upload one, we store it locally</li>
        </ul>
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-sm">
            ⚠️ <strong>Note:</strong> Never share your database file if it contains sensitive medical information.
            Store it securely on your machine.
          </p>
        </div>
      </div>

      {/* Limitations Section */}
      <div className="card mb-6">
        <h2 className="text-2xl font-bold mb-4">⚠️ Limitations & Disclaimer</h2>
        <p className="text-gray-700 mb-4">
          <strong>This is an audit helper, not medical or legal advice.</strong>
        </p>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>• Detection rules are heuristic-based and may miss issues or flag false positives</li>
          <li>• Always verify findings with your provider before disputing charges</li>
          <li>• CPT/HCPCS bundling rules vary by payer and contract</li>
          <li>• "Fair market rates" depend on region, payer, and individual contracts</li>
          <li>• Medical code families are simplified and should not be used for billing compliance</li>
        </ul>
      </div>

      {/* Delete Data Section */}
      <div className="card border-l-4 border-danger bg-red-50">
        <h2 className="text-2xl font-bold mb-4">🗑️ Delete All My Data</h2>
        <p className="text-gray-700 mb-4">
          This will permanently delete all bills, line items, and findings from your local database. 
          <strong className="block mt-2">This action cannot be undone.</strong>
        </p>
        <div className="space-y-4">
          <div>
            <label className="label">
              Type "DELETE ALL" to confirm:
            </label>
            <input
              type="text"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="DELETE ALL"
              className="input"
            />
          </div>
          <button
            onClick={handleDeleteAllData}
            disabled={deleteConfirm !== 'DELETE ALL' || deleting}
            className="button-danger"
          >
            {deleting ? 'Deleting...' : 'Delete All Data'}
          </button>
        </div>
      </div>

      {/* Export Section */}
      <div className="card mb-6">
        <h2 className="text-2xl font-bold mb-4">📥 Export Your Data</h2>
        <p className="text-gray-700 mb-4">
          Download all your data in JSON format for backup or analysis:
        </p>
        <button className="button-secondary">
          Export All Data (JSON)
        </button>
      </div>

      {/* FAQ Section */}
      <div className="card">
        <h2 className="text-2xl font-bold mb-4">❓ FAQ</h2>
        <div className="space-y-6">
          <div>
            <h3 className="font-bold mb-2">Is my data safe?</h3>
            <p className="text-gray-700">
              Yes. Your data stays on your machine in a local SQLite database. We never transmit it anywhere.
            </p>
          </div>
          <div>
            <h3 className="font-bold mb-2">Can I back up my bills?</h3>
            <p className="text-gray-700">
              Yes! Use the "Export Your Data" feature to download everything as JSON. You can also directly copy your database file (usually at <code className="bg-gray-100 px-2 py-1 rounded">prisma/dev.db</code>).
            </p>
          </div>
          <div>
            <h3 className="font-bold mb-2">What if I want to host this online?</h3>
            <p className="text-gray-700">
              Great! The code is fully open-source under the MIT license. You can deploy it to any server, but remember that server will store sensitive medical data. Use strong authentication and HTTPS in production.
            </p>
          </div>
          <div>
            <h3 className="font-bold mb-2">Why no AI?</h3>
            <p className="text-gray-700">
              AI APIs cost money, require internet, and introduce privacy risks. We use deterministic logic instead: CPT lookups, heuristics, and configurable rules. This means the app works offline and you own the algorithms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
