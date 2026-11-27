import 'dart:async';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'api.dart';
import 'config.dart';

/// Realtime chat events. Screens listen to [events].
class SocketService {
  SocketService._();
  static final SocketService instance = SocketService._();

  io.Socket? _socket;
  final _ctrl = StreamController<MapEntry<String, dynamic>>.broadcast();
  Stream<MapEntry<String, dynamic>> get events => _ctrl.stream;

  void connect() {
    if (api.token == null || _socket != null) return;
    final s = io.io(
      Config.baseUrl,
      io.OptionBuilder().setTransports(['websocket']).setAuth({'token': api.token}).enableReconnection().build(),
    );
    for (final ev in ['message:new', 'message:read', 'typing', 'notification', 'banned']) {
      s.on(ev, (data) => _ctrl.add(MapEntry(ev, data)));
    }
    _socket = s;
  }

  void emit(String ev, Map<String, dynamic> data) => _socket?.emit(ev, data);

  void disconnect() {
    _socket?.dispose();
    _socket = null;
  }
}

final socket = SocketService.instance;
