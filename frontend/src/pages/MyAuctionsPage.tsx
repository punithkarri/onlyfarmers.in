import React from 'react';

const MyAuctionsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Auctions</h1>
        <p className="text-gray-600">Manage your active and completed auctions</p>
      </div>
      <div className="bg-white p-8 rounded-xl shadow-lg text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">My Auctions Coming Soon</h2>
        <p className="text-gray-600">The auction management interface is being developed.</p>
      </div>
    </div>
  );
};

export default MyAuctionsPage;
