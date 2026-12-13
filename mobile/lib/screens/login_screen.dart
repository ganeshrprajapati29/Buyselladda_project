import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/common.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  static Future<void> open(BuildContext context) =>
      Navigator.push(context, MaterialPageRoute(fullscreenDialog: true, builder: (_) => const LoginScreen()));

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

enum _Mode { home, phone, otp, email, register, forgot, reset }

class _LoginScreenState extends State<LoginScreen> {
  _Mode mode = _Mode.home;
  bool busy = false;
  final phone = TextEditingController();
  final otp = TextEditingController();
  final name = TextEditingController();
  final email = TextEditingController();
  final password = TextEditingController();
  final fpId = TextEditingController();
  final fpOtp = TextEditingController();
  final fpPass = TextEditingController();
  int wait = 0;
  Timer? _timer;

  void _startTimer() {
    _timer?.cancel();
    setState(() => wait = 30);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => wait = wait > 0 ? wait - 1 : 0);
      if (wait == 0) t.cancel();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    for (final c in [phone, otp, name, email, password, fpId, fpOtp, fpPass]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _run(Future<void> Function() fn) async {
    setState(() => busy = true);
    try {
      await fn();
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> _done(Map d) async {
    await context.read<AuthProvider>().setSession(d['token'], d['user']);
    if (mounted) {
      toast(context, 'Welcome, ${d['user']['name']}');
      Navigator.pop(context);
    }
  }

  void _sendOtp() => _run(() async {
        final d = await api.post('/auth/otp/send', {'phone': phone.text, 'purpose': 'login'});
        setState(() => mode = _Mode.otp);
        _startTimer();
        if (d['devOtp'] != null) {
          otp.text = d['devOtp'].toString();
          if (mounted) toast(context, 'Test mode OTP: ${d['devOtp']}');
        }
      });

  void _forgot() => _run(() async {
        final d = await api.post('/auth/password/forgot', {'identifier': fpId.text.trim()});
        setState(() => mode = _Mode.reset);
        _startTimer();
        if (d['devOtp'] != null) {
          fpOtp.text = d['devOtp'].toString();
          if (mounted) toast(context, 'Test mode OTP: ${d['devOtp']}');
        } else if (mounted) {
          toast(context, d['message'] ?? 'Code sent');
        }
      });

  void _reset() => _run(() async => _done(await api.post('/auth/password/reset', {'identifier': fpId.text.trim(), 'otp': fpOtp.text, 'newPassword': fpPass.text})));

  Widget _resend(VoidCallback onTap) => TextButton(onPressed: busy || wait > 0 ? null : onTap, child: Text(wait > 0 ? 'Resend code in ${wait}s' : 'Resend code'));

  void _verify() => _run(() async => _done(await api.post('/auth/otp/verify', {'phone': phone.text, 'otp': otp.text})));
  void _emailLogin() => _run(() async => _done(await api.post('/auth/login', {'identifier': email.text.trim(), 'password': password.text})));
  void _register() => _run(() async => _done(await api.post('/auth/register', {'name': name.text.trim(), 'email': email.text.trim(), 'password': password.text})));

  Widget _btn(String label, VoidCallback? onTap) => ElevatedButton(
        onPressed: busy ? null : onTap,
        child: busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : Text(label),
      );

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: mode == _Mode.home,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) setState(() => mode = const {_Mode.otp: _Mode.phone, _Mode.register: _Mode.email, _Mode.forgot: _Mode.email, _Mode.reset: _Mode.forgot}[mode] ?? _Mode.home);
      },
      child: Scaffold(
        backgroundColor: Colors.white,
        appBar: AppBar(leading: IconButton(icon: Icon(mode == _Mode.home ? Icons.close : Icons.arrow_back), onPressed: () => Navigator.maybePop(context))),
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: switch (mode) {
              _Mode.home => Column(children: [
                  const SizedBox(height: 30),
                  const FullLogo(height: 130),
                  const SizedBox(height: 16),
                  const Text('Help us become one of the safest places to buy and sell', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted)),
                  const SizedBox(height: 40),
                  OutlinedButton.icon(onPressed: () => setState(() => mode = _Mode.phone), icon: const Icon(Icons.phone_android), label: const Text('Continue with Phone')),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(onPressed: () => setState(() => mode = _Mode.email), icon: const Icon(Icons.mail_outline), label: const Text('Continue with Email')),
                  const SizedBox(height: 30),
                  const Text('All your personal details are safe with us. By continuing you accept our Terms and Privacy policy.', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: AppColors.muted)),
                ]),
              _Mode.phone => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const Text('Enter your phone number', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 6),
                  const Text('We will send a 6 digit verification code', style: TextStyle(color: AppColors.muted)),
                  const SizedBox(height: 20),
                  TextField(
                    controller: phone,
                    autofocus: true,
                    keyboardType: TextInputType.phone,
                    maxLength: 10,
                    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                    onChanged: (_) => setState(() {}),
                    decoration: const InputDecoration(prefixText: '+91  ', hintText: 'Phone number', counterText: ''),
                  ),
                  const SizedBox(height: 20),
                  _btn('Next', phone.text.length == 10 ? _sendOtp : null),
                ]),
              _Mode.otp => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const Text('Enter verification code', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 6),
                  Text('Sent to +91 ${phone.text}', style: const TextStyle(color: AppColors.muted)),
                  const SizedBox(height: 20),
                  TextField(
                    controller: otp,
                    autofocus: true,
                    keyboardType: TextInputType.number,
                    maxLength: 6,
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 26, letterSpacing: 12, fontWeight: FontWeight.w700),
                    inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                    onChanged: (_) => setState(() {}),
                    decoration: const InputDecoration(counterText: ''),
                  ),
                  const SizedBox(height: 20),
                  _btn('Verify & Login', otp.text.length == 6 ? _verify : null),
                  _resend(_sendOtp),
                ]),
              _Mode.email => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const Text('Login with email', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 20),
                  TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email or phone')),
                  const SizedBox(height: 12),
                  TextField(controller: password, obscureText: true, decoration: const InputDecoration(labelText: 'Password')),
                  Align(alignment: Alignment.centerRight, child: TextButton(onPressed: () => setState(() { fpId.text = email.text.trim(); mode = _Mode.forgot; }), child: const Text('Forgot password?'))),
                  _btn('Login', _emailLogin),
                  const SizedBox(height: 10),
                  TextButton(onPressed: () => setState(() => mode = _Mode.register), child: const Text('New here? Create an account')),
                ]),
              _Mode.forgot => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const Icon(Icons.key_outlined, size: 44, color: AppColors.brand),
                  const SizedBox(height: 10),
                  const Text('Forgot password?', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 6),
                  const Text('Enter your registered mobile number or email. We will send a code to reset your password.', style: TextStyle(color: AppColors.muted)),
                  const SizedBox(height: 20),
                  TextField(controller: fpId, autofocus: true, decoration: const InputDecoration(labelText: 'Mobile number or email')),
                  const SizedBox(height: 20),
                  _btn('Send code', _forgot),
                ]),
              _Mode.reset => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const Text('Set a new password', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 6),
                  Text('Enter the code sent to ${fpId.text}', style: const TextStyle(color: AppColors.muted)),
                  const SizedBox(height: 20),
                  TextField(controller: fpOtp, keyboardType: TextInputType.number, maxLength: 6, textAlign: TextAlign.center, style: const TextStyle(fontSize: 24, letterSpacing: 10, fontWeight: FontWeight.w700), inputFormatters: [FilteringTextInputFormatter.digitsOnly], decoration: const InputDecoration(counterText: '', hintText: '------')),
                  const SizedBox(height: 12),
                  TextField(controller: fpPass, obscureText: true, decoration: const InputDecoration(labelText: 'New password (min 6)')),
                  const SizedBox(height: 20),
                  _btn('Reset password & login', _reset),
                  _resend(_forgot),
                ]),
              _Mode.register => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const Text('Create your account', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 20),
                  TextField(controller: name, textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'Full name')),
                  const SizedBox(height: 12),
                  TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email')),
                  const SizedBox(height: 12),
                  TextField(controller: password, obscureText: true, decoration: const InputDecoration(labelText: 'Password (min 6 characters)')),
                  const SizedBox(height: 20),
                  _btn('Create account', _register),
                ]),
            },
          ),
        ),
      ),
    );
  }
}
