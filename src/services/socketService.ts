import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;
  private eventHandlers: Map<string, Function[]> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(token: string, userId: string, role: string) {
    if (this.socket?.connected) {
      console.log('⚠️ WebSocket déjà connecté');
      return this.socket;
    }

    console.log('🔄 Connexion au WebSocket...');
    
    this.socket = io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      timeout: 10000
    });

    this.socket.on('connect', () => {
      console.log('✅ Connecté au serveur WebSocket');
      this.reconnectAttempts = 0;
      this.socket?.emit('join', { userId, role });
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Erreur de connexion WebSocket:', error);
      this.reconnectAttempts++;
    });

    this.socket.on('disconnect', (reason) => {
      console.log(`🔴 Déconnecté du WebSocket: ${reason}`);
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log(`🔄 Reconnecté après ${attemptNumber} tentative(s)`);
      // Ré-émettre join après reconnexion
      if (userId && role) {
        this.socket?.emit('join', { userId, role });
      }
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.eventHandlers.clear();
      console.log('🔌 WebSocket déconnecté');
    }
  }

  // Méthode générique pour ajouter un écouteur
  private on(event: string, callback: Function) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)?.push(callback);
    this.socket?.on(event, callback as any);
  }

  onFileUploaded(callback: (data: any) => void) {
    this.on('file:uploaded', callback);
  }

  onFileDeleted(callback: (data: any) => void) {
    this.on('file:deleted', callback);
  }

  onRowAdded(callback: (data: any) => void) {
    this.on('row:added', callback);
  }

  onRowUpdated(callback: (data: any) => void) {
    this.on('row:updated', callback);
  }

  onRowDeleted(callback: (data: any) => void) {
    this.on('row:deleted', callback);
  }

  offAll() {
    if (this.socket) {
      this.eventHandlers.forEach((handlers, event) => {
        handlers.forEach(handler => {
          this.socket?.off(event, handler as any);
        });
      });
      this.eventHandlers.clear();
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export default new SocketService();