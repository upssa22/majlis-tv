package sa.majlis.tv;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** ينسخ الصورة أو الصوت المختار إلى مساحة التطبيق، فيبقى بعد نزع ذاكرة USB. */
final class Files {
    private Files() {
    }

    private static File fresh(Context c, String prefix, String ext) throws IOException {
        File dir = new File(c.getFilesDir(), "user");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("dir");
        return new File(dir, prefix + System.currentTimeMillis() + ext);
    }

    /** يحذف الملفات الأقدم من النوع نفسه بعد نجاح الجديد. */
    private static File keep(File f, String prefix) {
        File[] all = f.getParentFile().listFiles();
        if (all != null) for (File o : all) if (o.getName().startsWith(prefix) && !o.equals(f)) o.delete();
        return f;
    }

    private static InputStream in(Context c, Uri u) throws IOException {
        InputStream i = c.getContentResolver().openInputStream(u);
        if (i == null) throw new IOException("open");
        return i;
    }

    static File audio(Context c, Uri uri) throws IOException {
        File f = fresh(c, "audio", "");
        try (InputStream i = in(c, uri); OutputStream o = new FileOutputStream(f)) {
            Net.copy(i, o, 60L << 20);
        } catch (IOException e) {
            f.delete();
            throw e;
        }
        return keep(f, "audio");
    }

    static File photo(Context c, Uri uri) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream i = in(c, uri)) {
            BitmapFactory.decodeStream(i, null, o);
        }
        if (o.outWidth <= 0) throw new IOException("image");
        o.inJustDecodeBounds = false;
        o.inSampleSize = 1;
        while (Math.max(o.outWidth, o.outHeight) / (o.inSampleSize * 2) >= 1920) o.inSampleSize *= 2;
        int turn = 0;
        try (InputStream i = in(c, uri)) {
            int e = new ExifInterface(i).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
            turn = e == 6 ? 90 : e == 3 ? 180 : e == 8 ? 270 : 0;
        } catch (IOException ignored) {
            // صورة بلا بيانات اتجاه
        }
        Bitmap b;
        try (InputStream i = in(c, uri)) {
            b = BitmapFactory.decodeStream(i, null, o);
        }
        if (b == null) throw new IOException("image");
        float k = Math.min(1f, 1920f / Math.max(b.getWidth(), b.getHeight()));
        Matrix m = new Matrix();
        m.postScale(k, k);
        m.postRotate(turn);
        b = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
        File f = fresh(c, "photo", ".jpg");
        try (OutputStream s = new FileOutputStream(f)) {
            b.compress(Bitmap.CompressFormat.JPEG, 88, s);
        }
        return keep(f, "photo");
    }
}
