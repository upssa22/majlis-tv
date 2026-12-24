package sa.majlis.tv;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** تنزيل الأخبار والملفات الصوتية. */
final class Net {
    private static final Pattern CHARSET = Pattern.compile("(?:charset|encoding)\\s*=\\s*[\"']?([\\w-]+)", Pattern.CASE_INSENSITIVE);

    private Net() {
    }

    private static HttpURLConnection open(String address) throws IOException {
        URL url = new URL(address);
        for (int i = 0; i < 6; i++) {
            if (!url.getProtocol().equals("https") && !url.getProtocol().equals("http")) throw new IOException("protocol");
            HttpURLConnection c = (HttpURLConnection) url.openConnection();
            c.setConnectTimeout(12000);
            c.setReadTimeout(20000);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android TV) MajlisTV/2.0");
            c.setRequestProperty("Accept", "application/rss+xml, application/atom+xml, application/xml, text/xml, */*");
            int code = c.getResponseCode();
            if (code >= 300 && code < 400 && c.getHeaderField("Location") != null) {
                url = new URL(url, c.getHeaderField("Location"));
                c.disconnect();
                continue;
            }
            if (code != 200) {
                c.disconnect();
                throw new IOException("http " + code);
            }
            return c;
        }
        throw new IOException("redirects");
    }

    static void copy(InputStream in, OutputStream out, long max) throws IOException {
        byte[] buf = new byte[16384];
        long total = 0;
        for (int n; (n = in.read(buf)) > 0; ) {
            if ((total += n) > max) throw new IOException("too large");
            out.write(buf, 0, n);
        }
    }

    static String text(String address) throws IOException {
        HttpURLConnection c = open(address);
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            copy(in, o, 4L << 20);
            byte[] b = o.toByteArray();
            String head = c.getContentType() + " " + new String(b, 0, Math.min(b.length, 200), StandardCharsets.ISO_8859_1);
            Charset cs = StandardCharsets.UTF_8;
            Matcher m = CHARSET.matcher(head);
            if (m.find()) {
                try {
                    cs = Charset.forName(m.group(1));
                } catch (IllegalArgumentException ignored) {
                    // نبقى على UTF-8
                }
            }
            String s = new String(b, cs);
            return s.startsWith("\uFEFF") ? s.substring(1) : s;
        } finally {
            c.disconnect();
        }
    }

    static void file(String address, File to) throws IOException {
        HttpURLConnection c = open(address);
        File tmp = new File(to.getPath() + "." + System.nanoTime() + ".part");
        try {
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
                copy(in, out, 40L << 20);
            }
            long size = c.getContentLength();
            if (size > 0 && tmp.length() != size) throw new IOException("incomplete");
            if (!tmp.renameTo(to)) throw new IOException("rename");
        } finally {
            c.disconnect();
            tmp.delete();
        }
    }
}
