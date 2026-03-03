import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import socketService from '../services/socketService';
import { useAuth } from './AuthContext';

interface SocketContextType {
  isConnected: boolean;
  socketId: string | null;
  reconnect: () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      console.log('🔌 Connexion WebSocket pour:', user.email);
      socketService.connect(user.id, user.role, user.email);

      return () => {
        console.log('🔌 Déconnexion WebSocket');
        socketService.disconnect();
      };
    }
  }, [user]);

  const value = {
    isConnected: socketService.isConnected(),
    socketId: socketService.getSocketId(),
    reconnect: () => {
      if (user) {
        socketService.reconnect(user.id, user.role, user.email);
      }
    }
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};