package sa.majlis.tv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.text.InputFilter;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;

import org.json.JSONObject;

/** يعرض الشاشة من ملفات التطبيق نفسه، ويمرّر أزرار الريموت إليها. لا يحتاج إلى إنترنت. */
public class MainActivity extends Activity {
    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xFF21162C);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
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

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        final String key = name(e.getKeyCode());
        if (key == null) return super.dispatchKeyEvent(e);
        boolean arrow = key.startsWith("Arrow");
        if (e.getAction() == KeyEvent.ACTION_DOWN && (arrow || e.getRepeatCount() == 0)) {
            web.evaluateJavascript("window.tvKey?tvKey('" + key + "'):false", used -> {
                if (key.equals("Escape") && !"true".equals(used)) finish();
            });
        }
        return true;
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
            default: return null;
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void editMessage(final String current) {
            runOnUiThread(() -> {
                final EditText input = new EditText(MainActivity.this);
                input.setSingleLine(true);
                input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(90)});
                input.setText(current);
                input.setSelection(input.length());
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle(R.string.edit_title)
                        .setView(input)
                        .setPositiveButton(R.string.save, (d, w) -> web.evaluateJavascript(
                                "setMsg(" + JSONObject.quote(input.getText().toString()) + ")", null))
                        .setNegativeButton(R.string.cancel, null)
                        .show();
            });
        }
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
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
