import { io } from "socket.io-client";
import { API_URL } from "../configs/client";

const SOCKET_URL = API_URL;

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.messageQueue = [];
    this.isAuthenticated = false;
  }

  connect(userId) {
    if (this.socket && this.socket.connected) {
      if (this.socket.userId === userId) {
        // Since we are already connected and authenticated, any queued msgs can be sent
        this._flushQueue();
        return;
      }
      this.disconnect();
    }

    this.socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
    });

    this.socket.userId = userId;

    this.socket.on("connect", () => {
      this.socket.emit("authenticate", { userId });
    });

    this.socket.on("authenticated", (data) => {
      this.isAuthenticated = true;
      this._flushQueue();
    });

    this.socket.on("disconnect", (reason) => {
      this.isAuthenticated = false;
    });

    // Register all re-usable listeners
    this.listeners.forEach((callback, event) => {
      this.socket.on(event, callback);
    });
  }

  _flushQueue() {
    while (this.messageQueue.length > 0) {
      const { event, dataMsg } = this.messageQueue.shift();
      this.socket.emit(event, dataMsg);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isAuthenticated = false;
    this.messageQueue = [];
  }

  on(event, callback) {
    this.listeners.set(event, callback);
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event) {
    this.listeners.delete(event);
    if (this.socket) {
      this.socket.off(event);
    }
  }

  emit(event, data) {
    if (this.socket && this.socket.connected && this.isAuthenticated) {
      this.socket.emit(event, data);
    } else {
      this.messageQueue.push({ event, dataMsg: data });
    }
  }
}

const socketService = new SocketService();
export default socketService;
