/// Backend address. Override at build time:
/// flutter build apk --dart-define=API_URL=https://buyselladda.com
class Config {
  static const String baseUrl = String.fromEnvironment('API_URL', defaultValue: 'https://buyselladda.com');
  static String get apiUrl => '$baseUrl/api';
}
