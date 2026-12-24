# إبقاء الدوال التي يستدعيها JavaScript بالاسم عبر الجسر
-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
