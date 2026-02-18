'use client';

import { FormEvent, ChangeEvent, useState } from 'react';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/bills/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        // Read the actual error from server response
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.error || `Upload failed (${response.status})`;
        throw new Error(errorMsg);
      }

      const data = await response.json();
      setSuccess(`Bill uploaded! Redirecting to bill ${data.id}...`);
      setFile(null);
      // Redirect to bill detail page
      setTimeout(() => {
        window.location.href = `/bills/${data.id}`;
      }, 1000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      console.error('Upload error details:', msg);
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Section */}
      <section className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Medical Bill Auditor</h1>
        <p className="text-xl text-gray-600 mb-8">
          Deterministic analysis. Privacy-first. No AI APIs.
        </p>
        <div className="inline-block bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm">
          ⚠️ <strong>Disclaimer:</strong> This is an informational audit helper, not medical or legal advice. Always verify findings with your provider before disputing charges.
        </div>
      </section>

      {/* Main Upload Card */}
      <div className="card mb-12">
        <h2 className="text-2xl font-bold mb-6">Step 1: Upload Your Bill</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-blue-50 transition">
            <label className="cursor-pointer">
              <div className="text-4xl mb-2">📄</div>
              <div className="text-lg font-medium mb-2">
                {file ? file.name : 'Choose or drag a file'}
              </div>
              <div className="text-gray-600 text-sm mb-4">
                Supported: CSV, PDF (for images, convert to PDF first)
              </div>
              <input
                type="file"
                onChange={handleFileChange}
                accept=".csv,.pdf"
                className="hidden"
              />
            </label>
          </div>

          {error && <div className="error bg-red-50 p-4 rounded">{error}</div>}
          {success && <div className="success bg-green-50 p-4 rounded">{success}</div>}

          <button
            type="submit"
            disabled={uploading}
            className="button-primary w-full"
          >
            {uploading ? 'Uploading...' : 'Upload & Analyze'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <a href="/bills/manual" className="text-primary hover:underline">
            ➕ Or manually enter line items
          </a>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-12">
        <div className="card">
          <h3 className="text-lg font-bold mb-2">🔍 Duplicate Detection</h3>
          <p className="text-gray-600 text-sm">Identify charges billed multiple times with identical attributes (date, code, amount).</p>
        </div>
        <div className="card">
          <h3 className="text-lg font-bold mb-2">📦 Unbundling Alerts</h3>
          <p className="text-gray-600 text-sm">Flag services that should be packaged together but are billed separately.</p>
        </div>
        <div className="card">
          <h3 className="text-lg font-bold mb-2">💲 Price Outliers</h3>
          <p className="text-gray-600 text-sm">Compare your charges against fair market rates and identify suspicious pricing.</p>
        </div>
      </div>

      {/* Steps Section */}
      <div className="card">
        <h3 className="text-2xl font-bold mb-6">How It Works</h3>
        <ol className="space-y-4">
          <li className="flex gap-4">
            <span className="text-2xl font-bold text-primary">1</span>
            <div>
              <strong>Upload</strong> a CSV or PDF bill, or enter items manually
            </div>
          </li>
          <li className="flex gap-4">
            <span className="text-2xl font-bold text-primary">2</span>
            <div>
              <strong>Review & Edit</strong> extracted line items to ensure accuracy
            </div>
          </li>
          <li className="flex gap-4">
            <span className="text-2xl font-bold text-primary">3</span>
            <div>
              <strong>Run Audit</strong> with configurable detection rules and optional rate tables
            </div>
          </li>
          <li className="flex gap-4">
            <span className="text-2xl font-bold text-primary">4</span>
            <div>
              <strong>View Findings</strong> with explanations and estimated savings
            </div>
          </li>
          <li className="flex gap-4">
            <span className="text-2xl font-bold text-primary">5</span>
            <div>
              <strong>Export & Dispute</strong> with templated "Magic Words" scripts
            </div>
          </li>
        </ol>
      </div>
    </div>
  );
}
