import React from 'react';

const AuctionsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Live Auctions</h1>
        <p className="text-gray-600">Browse and participate in live auctions</p>
      </div>
      <div className="bg-white p-8 rounded-xl shadow-lg text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Auctions Coming Soon</h2>
        <p className="text-gray-600">The auction browsing functionality is being developed.</p>
      </div>
    </div>
  );
};

export default AuctionsPage;
