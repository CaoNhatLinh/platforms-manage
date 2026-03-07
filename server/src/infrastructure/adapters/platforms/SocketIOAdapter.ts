import { Server as HttpServer } from 'http';

import { ILogger } from '@domain/ports/ILogger';
import { ISocketPort } from '@domain/ports/ISocketPort';
import { Server as SocketServer } from 'socket.io';

export class SocketIOAdapter implements ISocketPort {
  private io: SocketServer | null = null;
  private readonly userSockets: Map<string, string[]> = new Map();

  constructor(private readonly logger: ILogger) {}

  public initialize(server: HttpServer, allowedOrigins: string[]): void {
    this.io = new SocketServer(server, {
      cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: true,
      },
    });

    this.io.on('connection', (socket) => {
      const userId = socket.handshake.query.userId as string;

      if (userId) {
        socket.join(`user:${userId}`);

        const sockets = this.userSockets.get(userId) || [];
        sockets.push(socket.id);
        this.userSockets.set(userId, sockets);

        this.logger.info('Socket client connected', {
          metadata: { userId, socketId: socket.id },
        });

        socket.on('disconnect', () => {
          const currentSockets = this.userSockets.get(userId) || [];
          const updatedSockets = currentSockets.filter((id) => id !== socket.id);
          if (updatedSockets.length === 0) {
            this.userSockets.delete(userId);
          } else {
            this.userSockets.set(userId, updatedSockets);
          }
          this.logger.info('Socket client disconnected', {
            metadata: { userId, socketId: socket.id },
          });
        });
      }
      socket.on('join_task', (taskId: string) => {
        socket.join(`task:${taskId}`);
        this.logger.info('Socket joined task room', {
          metadata: { socketId: socket.id, taskId },
        });
      });

      socket.on('leave_task', (taskId: string) => {
        socket.leave(`task:${taskId}`);
      });
    });
  }

  public emitToUser(userId: string, event: string, data: any): void {
    if (!this.io) {
      return;
    }
    this.io.to(`user:${userId}`).emit(event, data);
  }

  public emitToRoom(roomId: string, event: string, data: any): void {
    if (!this.io) {
      return;
    }
    this.io.to(`task:${roomId}`).emit(event, data);
  }

  public broadcast(event: string, data: any): void {
    if (!this.io) {
      return;
    }
    this.io.emit(event, data);
  }
}
