import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'config.dart';

class ApiException implements Exception {
  final String message;
  final int? status;
  final String? code;
  final Map? data;
  ApiException(this.message, [this.status, this.code, this.data]);
  @override
  String toString() => message;
}

/// Single Dio client with token handling and readable error messages.
class Api {
  Api._();
  static final Api instance = Api._();
  static const _tokenKey = 'bsa_token';

  String? token;
  void Function()? onUnauthorized;

  late final Dio dio = Dio(BaseOptions(
    baseUrl: Config.apiUrl,
    connectTimeout: const Duration(seconds: 20),
    receiveTimeout: const Duration(seconds: 30),
  ))
    ..interceptors.add(InterceptorsWrapper(onRequest: (o, h) {
      if (token != null) o.headers['Authorization'] = 'Bearer $token';
      h.next(o);
    }));

  Future<void> loadToken() async {
    final p = await SharedPreferences.getInstance();
    token = p.getString(_tokenKey);
  }

  Future<void> saveToken(String? t) async {
    token = t;
    final p = await SharedPreferences.getInstance();
    if (t == null) {
      await p.remove(_tokenKey);
    } else {
      await p.setString(_tokenKey, t);
    }
  }

  Future<Map<String, dynamic>> _run(Future<Response> Function() fn) async {
    try {
      final r = await fn();
      return Map<String, dynamic>.from(r.data as Map);
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      final data = e.response?.data;
      final msg = data is Map && data['message'] != null
          ? data['message'].toString()
          : e.type == DioExceptionType.connectionTimeout || e.type == DioExceptionType.receiveTimeout
              ? 'Connection timed out'
              : 'Network error, please check your internet';
      if (status == 401 && token != null) {
        await saveToken(null);
        onUnauthorized?.call();
      }
      throw ApiException(msg, status, data is Map ? data['code']?.toString() : null, data is Map ? data : null);
    }
  }

  Future<Map<String, dynamic>> get(String path, [Map<String, dynamic>? q]) => _run(() => dio.get(path, queryParameters: q));
  Future<Map<String, dynamic>> post(String path, [Object? body]) => _run(() => dio.post(path, data: body));
  Future<Map<String, dynamic>> put(String path, [Object? body]) => _run(() => dio.put(path, data: body));
  Future<Map<String, dynamic>> patch(String path, [Object? body]) => _run(() => dio.patch(path, data: body));
  Future<Map<String, dynamic>> delete(String path) => _run(() => dio.delete(path));

  Future<List<String>> upload(List<String> filePaths) async {
    final form = FormData();
    for (final p in filePaths) {
      form.files.add(MapEntry('images', await MultipartFile.fromFile(p, filename: p.split('/').last)));
    }
    final d = await _run(() => dio.post('/uploads', data: form));
    return List<String>.from(d['urls'] as List);
  }
}

final api = Api.instance;
