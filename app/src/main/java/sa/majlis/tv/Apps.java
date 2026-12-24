package sa.majlis.tv;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.Map;
import java.util.TreeMap;

/** التطبيقات المثبتة التي يمكن فتحها. */
final class Apps {
    private Apps() {
    }

    static Intent intent(PackageManager pm, String pkg) {
        Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
        return i != null ? i : pm.getLaunchIntentForPackage(pkg);
    }

    static String list(Context c) {
        PackageManager pm = c.getPackageManager();
        Map<String, JSONObject> out = new TreeMap<>();
        for (String cat : new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER}) {
            for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(cat), 0)) {
                String p = r.activityInfo.packageName;
                if (p.equals(c.getPackageName())) continue;
                try {
                    String n = r.activityInfo.applicationInfo.loadLabel(pm).toString();
                    String key = n.toLowerCase() + "\u0000" + p;
                    if (out.containsKey(key)) continue;
                    out.put(key, new JSONObject().put("p", p).put("n", n)
                            .put("i", png(r.activityInfo.applicationInfo.loadIcon(pm))));
                } catch (Exception ignored) {
                    // نتجاوز التطبيق الذي لا تُقرأ بياناته
                }
            }
        }
        return new JSONArray(out.values()).toString();
    }

    private static String png(Drawable d) {
        Bitmap b = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);
        d.setBounds(0, 0, 96, 96);
        d.draw(new Canvas(b));
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 100, o);
        b.recycle();
        return "data:image/png;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }
}
