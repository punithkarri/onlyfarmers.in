import React from 'react';

const MyBidsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Bids</h1>
        <p className="text-gray-600">Track your bidding activity and auction participation</p>
      </div>
      <div className="bg-white p-8 rounded-xl shadow-lg text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">My Bids Coming Soon</h2>
        <p className="text-gray-600">The bid management interface is being developed.</p>
      </div>
    </div>
  );
};

export default MyBidsPage;
