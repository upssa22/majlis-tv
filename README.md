# شاشة المجلس لـ Android TV

ساعة ومواقيت الصلاة في الرياض وأذكار ولوحة جدارية، بخلفية متحركة. تعمل دون إنترنت.

## البناء

- **GitHub:** كل رفع على فرع `main` يبني الملف وينشره في Releases باسم `majlis.apk`.
- **Android Studio:** افتح المجلد، ثم Build > Build APK(s).

رابط أحدث نسخة (ضع اسم حسابك ومستودعك، ويجب أن يكون المستودع عامًّا):

`https://github.com/USER/REPO/releases/latest/download/majlis.apk`

## مفتاح التوقيع

النسخة التجريبية تُوقَّع بمفتاح مؤقت يتغير مع كل بناء، فيلزم حذف التطبيق قبل تثبيت نسخة أحدث. لتعمل التحديثات فوق النسخة القديمة، أنشئ مفتاحًا ثابتًا مرة واحدة:

    keytool -genkeypair -keystore majlis.jks -alias majlis -keyalg RSA -keysize 2048 -validity 10000

ثم أضف في Settings > Secrets and variables > Actions:

- `KEYSTORE_B64`: ناتج `base64 -w0 majlis.jks`
- `KEYSTORE_PASSWORD`: كلمة مرور المفتاح

احتفظ بنسخة من المفتاح، ولا ترفعه إلى المستودع.

## الملفات

- `app/src/main/assets/index.html`: التصميم والمواقيت والأذكار والخلفية
- `app/src/main/java/sa/majlis/tv/MainActivity.java`: الريموت وتعديل الرسالة

الأذكار والمواقيت: راجعها قبل نشر التطبيق للناس. حساب المواقيت بمكتبة adhan (MIT)، والخطوط برخصة OFL.
