package sa.majlis.tv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.text.InputType;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;

import org.json.JSONObject;

import java.io.File;
import java.util.concurrent.ExecutorService;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.Executors;

/** يعرض الواجهة من ملفات التطبيق نفسه، ويوفّر لها ما لا تستطيعه الصفحة: الريموت والتطبيقات والصوت والأخبار والملفات. */
public class MainActivity extends Activity {
    private static final int PICK_PHOTO = 1, PICK_AUDIO = 2;
    private final ExecutorService io = Executors.newFixedThreadPool(3);
    private WebView web;
    private Sound sound;
    private TextToSpeech tts;
    private boolean ttsReady;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (!genuineSignature()) {
            showTamperNotice();
            return;
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        sound = new Sound(this, io, st -> js("onAudio", st));
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS && tts != null) {
                int r = tts.setLanguage(new Locale("ar"));
                ttsReady = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
            }
        });
        web = new WebView(this);
        web.setBackgroundColor(0xFF21162C);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        s.setAllowFileAccess(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true; // الصفحة الوحيدة هي واجهة التطبيق
            }

            @Override
            @android.annotation.TargetApi(26)
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                recreate();
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    /** يستدعي دالة في الواجهة بقيم نصية آمنة. */
    private void js(String fn, String... args) {
        StringBuilder b = new StringBuilder("window.").append(fn).append("&&").append(fn).append('(');
        for (int i = 0; i < args.length; i++) {
            if (i > 0) b.append(',');
            b.append(args[i] == null ? "null"
                    : JSONObject.quote(args[i]).replace("\u2028", " ").replace("\u2029", " "));
        }
        final String code = b.append(')').toString();
        runOnUiThread(() -> {
            if (!isDestroyed()) web.evaluateJavascript(code, null);
        });
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        final String key = name(e.getKeyCode());
        if (key == null) return super.dispatchKeyEvent(e);
        if (e.getAction() == KeyEvent.ACTION_DOWN && (key.startsWith("Arrow") || e.getRepeatCount() == 0)) {
            web.evaluateJavascript("window.tvKey?tvKey('" + key + "'):false", used -> {
                if (key.equals("Escape") && !"true".equals(used)) finish();
            });
        }
        return true;
    }

    /** روابط نطق عربية للنص، مقسّمًا إلى مقاطع ≤170 حرفًا. */
    static java.util.ArrayList<String> ttsUrls(String text) {
        java.util.ArrayList<String> chunks = new java.util.ArrayList<>();
        StringBuilder cur = new StringBuilder();
        for (String w : text.trim().split("\\s+")) {
            if (cur.length() > 0 && cur.length() + w.length() + 1 > 170) {
                chunks.add(cur.toString());
                cur.setLength(0);
            }
            if (cur.length() > 0) cur.append(' ');
            cur.append(w);
        }
        if (cur.length() > 0) chunks.add(cur.toString());
        java.util.ArrayList<String> urls = new java.util.ArrayList<>();
        for (String c : chunks) {
            try {
                urls.add("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&q="
                        + java.net.URLEncoder.encode(c, "UTF-8"));
            } catch (Exception ignored) {
            }
        }
        return urls;
    }

    private static String name(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_DPAD_UP: return "ArrowUp";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "ArrowDown";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "ArrowLeft";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "ArrowRight";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER: return "Enter";
            case KeyEvent.KEYCODE_BACK: return "Escape";
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_SETTINGS: return "Menu";
            default: return null;
        }
    }

    private class Bridge {
        @JavascriptInterface
        public String version() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void editText(final String title, final String value, final String kind) {
            runOnUiThread(() -> {
                final EditText input = new EditText(MainActivity.this);
                input.setInputType("url".equals(kind)
                        ? InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI
                        : InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
                input.setSingleLine(true);
                input.setFilters(new android.text.InputFilter[]{
                        new android.text.InputFilter.LengthFilter("url".equals(kind) ? 1000 : 90)});
                input.setText(value);
                input.setSelection(input.length());
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle(title)
                        .setView(input)
                        .setPositiveButton(R.string.save, (d, w) -> js("textDone", input.getText().toString()))
                        .setNegativeButton(R.string.cancel, null)
                        .show();
            });
        }

        @JavascriptInterface
        public void listApps() {
            io.execute(() -> js("onApps", Apps.list(MainActivity.this)));
        }

        @JavascriptInterface
        public void launch(final String pkg) {
            final Intent i = Apps.intent(getPackageManager(), pkg);
            runOnUiThread(() -> {
                try {
                    if (i == null) throw new ActivityNotFoundException();
                    startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (RuntimeException e) {
                    js("toast", getString(R.string.no_open));
                }
            });
        }

        @JavascriptInterface
        public void fetchFeed(final String id, final String url) {
            io.execute(() -> {
                try {
                    js("onFeed", id, Net.text(url), null);
                } catch (Exception e) {
                    js("onFeed", id, null, "net");
                }
            });
        }

        @JavascriptInterface
        public void playAudio(String src, int volume) {
            sound.play(src, volume);
        }

        @JavascriptInterface
        public void stopAudio() {
            sound.stop();
        }

        @JavascriptInterface
        public void speak(final String text) {
            runOnUiThread(() -> {
                if (ttsReady && tts != null) {
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "dhikr");
                } else {
                    sound.speakOnline(ttsUrls(text), () -> js("onSpeak", "no"));
                }
            });
        }

        @JavascriptInterface
        public void stopSpeak() {
            runOnUiThread(() -> {
                if (tts != null) tts.stop();
                sound.stopSpeech();
            });
        }

        @JavascriptInterface
        public void fetchWeather(final double lat, final double lon) {
            io.execute(() -> {
                try {
                    String u = String.format(Locale.US,
                            "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f&current=temperature_2m,weather_code&timezone=auto",
                            lat, lon);
                    js("onWeather", Net.text(u), null);
                } catch (Exception e) {
                    js("onWeather", null, "net");
                }
            });
        }

        @JavascriptInterface
        public void setHome() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_HOME_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (RuntimeException e) {
                    try {
                        startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    } catch (RuntimeException e2) {
                        js("toast", getString(R.string.home_hint));
                    }
                }
            });
        }

        @JavascriptInterface
        public void pickFile(final String kind) {
            final boolean photo = "photo".equals(kind);
            runOnUiThread(() -> {
                String type = photo ? "image/*" : "audio/*";
                int code = photo ? PICK_PHOTO : PICK_AUDIO;
                for (String action : new String[]{Intent.ACTION_OPEN_DOCUMENT, Intent.ACTION_GET_CONTENT}) {
                    try {
                        startActivityForResult(new Intent(action).addCategory(Intent.CATEGORY_OPENABLE).setType(type), code);
                        return;
                    } catch (RuntimeException ignored) {
                        // نجرّب الطريقة التالية
                    }
                }
                js("onFile", kind, null, getString(R.string.no_picker));
            });
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        final String kind = request == PICK_PHOTO ? "photo" : "audio";
        final Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri == null) {
            js("onFile", kind, null, null);
            return;
        }
        io.execute(() -> {
            try {
                File f = request == PICK_PHOTO ? Files.photo(this, uri) : Files.audio(this, uri);
                js("onFile", kind, Uri.fromFile(f).toString(), title(uri));
            } catch (Exception | OutOfMemoryError e) {
                js("onFile", kind, null, getString(R.string.bad_file));
            }
        });
    }

    private String title(Uri uri) {
        try (Cursor c = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (RuntimeException ignored) {
            // الاسم غير ضروري
        }
        return "";
    }

    private static final String CERT_SHA256 =
            "E1AD743FC8361B7FC7D86FCD6B3DF7E266D4817CC6362B139995CEC4ACCE4062";

    /** يرفض العمل إذا أُعيد توقيع التطبيق بمفتاح غير مفتاحنا. */
    private boolean genuineSignature() {
        try {
            PackageManager pm = getPackageManager();
            Signature[] sigs;
            if (Build.VERSION.SDK_INT >= 28) {
                SigningInfo si = pm.getPackageInfo(getPackageName(),
                        PackageManager.GET_SIGNING_CERTIFICATES).signingInfo;
                sigs = si.getApkContentsSigners();
            } else {
                sigs = pm.getPackageInfo(getPackageName(),
                        PackageManager.GET_SIGNATURES).signatures;
            }
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            for (Signature s : sigs) {
                StringBuilder h = new StringBuilder();
                for (byte b : md.digest(s.toByteArray())) h.append(String.format("%02X", b));
                if (CERT_SHA256.contentEquals(h)) return true;
            }
            return false;
        } catch (Exception e) {
            return true; // عند تعذّر الفحص لا نُعطّل التطبيق على أجهزة غير متوقّعة
        }
    }

    private void showTamperNotice() {
        android.widget.TextView t = new android.widget.TextView(this);
        t.setText("نسخة غير موثوقة من التطبيق");
        t.setTextColor(0xFFFBF3E7);
        t.setBackgroundColor(0xFF21162C);
        t.setGravity(android.view.Gravity.CENTER);
        t.setTextSize(22);
        setContentView(t);
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onStop() {
        sound.stop();
        sound.stopSpeech();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        sound.stop();
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        io.shutdownNow();
        web.destroy();
        super.onDestroy();
    }
}
