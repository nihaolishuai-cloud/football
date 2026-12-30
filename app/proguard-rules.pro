# Keep JavascriptInterface bridge methods intact
-keepclassmembers class com.pitchpulse.u25scout.MainActivity$AndroidScoutBridge {
    @android.webkit.JavascriptInterface <methods>;
}
