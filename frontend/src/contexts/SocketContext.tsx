import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  joinAuction: (auctionId: number) => void;
  leaveAuction: (auctionId: number) => void;
  placeBid: (data: BidData) => void;
  updateAuctionStatus: (data: AuctionStatusData) => void;
}

interface BidData {
  auctionId: number;
  amount: number;
  quantity: number;
  notes?: string;
}

interface AuctionStatusData {
  auctionId: number;
  status: string;
  stage?: string;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

interface SocketProviderProps {
  children: ReactNode;
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      const newSocket = io(process.env.REACT_APP_WS_URL || 'ws://localhost:5000', {
        auth: {
          token: localStorage.getItem('token'),
          userId: user.id,
        },
        transports: ['websocket', 'polling'],
      });

      newSocket.on('connect', () => {
        console.log('Connected to server');
        setIsConnected(true);
      });

      newSocket.on('disconnect', () => {
        console.log('Disconnected from server');
        setIsConnected(false);
      });

      newSocket.on('connect_error', (error) => {
        console.error('Connection error:', error);
        setIsConnected(false);
      });

      // Auction events
      newSocket.on('auction-started', (data) => {
        toast.success(`Auction "${data.auction.title}" has started!`);
      });

      newSocket.on('auction-ended', (data) => {
        if (data.winningBid && data.winningBid.bidderId === user.id) {
          toast.success(`Congratulations! You won the auction "${data.auction.title}"`);
        } else {
          toast.info(`Auction "${data.auction.title}" has ended`);
        }
      });

      newSocket.on('new-bid', (data) => {
        // This will be handled by individual auction components
        console.log('New bid received:', data);
      });

      newSocket.on('bid-update', (data) => {
        // This will be handled by individual auction components
        console.log('Bid update received:', data);
      });

      newSocket.on('bid-cancelled', (data) => {
        console.log('Bid cancelled:', data);
      });

      newSocket.on('status-update', (data) => {
        console.log('Auction status update:', data);
      });

      newSocket.on('payment-stage-update', (data) => {
        toast.info(`Payment stage updated to: ${data.stage.replace('_', ' ')}`);
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
        setSocket(null);
        setIsConnected(false);
      };
    } else {
      if (socket) {
        socket.close();
        setSocket(null);
        setIsConnected(false);
      }
    }
  }, [isAuthenticated, user]);

  const joinAuction = (auctionId: number) => {
    if (socket) {
      socket.emit('join-auction', auctionId);
    }
  };

  const leaveAuction = (auctionId: number) => {
    if (socket) {
      socket.emit('leave-auction', auctionId);
    }
  };

  const placeBid = (data: BidData) => {
    if (socket) {
      socket.emit('new-bid', data);
    }
  };

  const updateAuctionStatus = (data: AuctionStatusData) => {
    if (socket) {
      socket.emit('auction-status-update', data);
    }
  };

  const value: SocketContextType = {
    socket,
    isConnected,
    joinAuction,
    leaveAuction,
    placeBid,
    updateAuctionStatus,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
