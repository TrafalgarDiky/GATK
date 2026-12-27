import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'core/services/fcm_service.dart';
import 'app.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Data locale id_ID untuk DateFormat (tanpa ini DateFormat melempar
  // LocaleDataException dan formatter jatuh ke string ISO mentah).
  await initializeDateFormatting('id_ID');

  // Firebase init (butuh google-services.json di android/app/)
  await Firebase.initializeApp();

  // Local notification channel (Android 8+)
  await FcmService.initLocalNotifications();

  // Background / terminated message handler
  FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);

  // Lock to portrait
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
    ),
  );

  runApp(const GatkApp());
}
