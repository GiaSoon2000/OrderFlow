import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:9002', 'http://localhost:3000'],
    credentials: true,
  },
})
export class OrdersGateway {
  @WebSocketServer()
  server: Server;

  // A client (kitchen board or customer page) joins its restaurant's room
  @SubscribeMessage('join')
  handleJoin(@MessageBody() restaurantId: string, @ConnectedSocket() client: Socket) {
    if (restaurantId) client.join(restaurantId);
  }

  @SubscribeMessage('leave')
  handleLeave(@MessageBody() restaurantId: string, @ConnectedSocket() client: Socket) {
    if (restaurantId) client.leave(restaurantId);
  }

  // Called by OrdersService whenever orders for a restaurant change.
  // Emits a lightweight signal; clients refetch their filtered view via REST.
  notifyOrdersChanged(restaurantId: string) {
    if (this.server) {
      this.server.to(restaurantId).emit('orders:changed', { restaurantId });
    }
  }
}
