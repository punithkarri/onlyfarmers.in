import React from 'react';
import { useParams } from 'react-router-dom';

const AuctionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Auction Details</h1>
        <p className="text-gray-600">Auction ID: {id}</p>
      </div>
      <div className="bg-white p-8 rounded-xl shadow-lg text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Auction Details Coming Soon</h2>
        <p className="text-gray-600">The auction detail page is being developed.</p>
      </div>
    </div>
  );
};

export default AuctionDetailPage;
